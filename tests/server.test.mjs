import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { createRoomServer, validateSource } from '../server/index.mjs';

async function setup(t, options = {}) {
  const app = createRoomServer(options);
  await new Promise(r => app.server.listen(0, '127.0.0.1', r));
  t.after(() => app.close());
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const response = await fetch(base + '/api/rooms', { method: 'POST' });
  const room = await response.json();
  async function connect(token) {
    const ws = new WebSocket(base.replace('http:', 'ws:') + '/ws?room=' + room.roomId + (token ? '&token=' + token : ''));
    const queue = [], waiters = [];
    ws.on('message', raw => { const data = JSON.parse(raw); const idx = waiters.findIndex(w => w.type === data.type); if (idx >= 0) { const [w] = waiters.splice(idx, 1); clearTimeout(w.timer); w.resolve(data); } else queue.push(data); });
    const next = type => { const idx = queue.findIndex(m => m.type === type); if (idx >= 0) return Promise.resolve(queue.splice(idx, 1)[0]); return new Promise((resolve, reject) => { const waiter = { type, resolve, timer: setTimeout(() => reject(new Error(`missing ${type}`)), 2000) }; waiters.push(waiter); }); };
    const welcome = await next('welcome');
    return { ws, welcome, next, send: msg => ws.send(JSON.stringify(msg)) };
  }
  return { app, base, room, connect };
}

test('room created with random invite; health and missing endpoints', async t => {
  const { base, room } = await setup(t);
  assert.match(room.roomId, /^[\w-]{24}$/);
  assert.equal(room.roomUrl, `/r/${room.roomId}`);
  assert.deepEqual(await (await fetch(base + '/api/health')).json(), { ok: true });
  assert.equal((await fetch(base + '/api/nope')).status, 404);
});

test('authoritative source/play/pause/seek and reconnect retains identity/state', async t => {
  let clock = 100000;
  const { connect, room } = await setup(t, { now: () => clock });
  const a = await connect(room.memberToken), b = await connect();
  a.send({ type: 'set-source', source: { type: 'youtube', url: 'https://youtu.be/abcdefghijk', id: 'abcdefghijk' } });
  const first = await b.next('state');
  assert.equal(first.state.sourceVersion, 1); assert.equal(first.state.playing, false);
  await a.next('state'); clock += 500;
  a.send({ type: 'play', position: 12.5, sourceVersion: 1 });
  const playing = await b.next('state'); await a.next('state');
  assert.equal(playing.state.position, 12.5); assert.equal(playing.state.updatedAt, clock); assert.equal(playing.state.playing, true);
  clock += 3000;
  const late = await connect();
  assert.equal(late.welcome.state.position, 12.5); assert.equal(late.welcome.state.updatedAt, 100500);
  b.send({ type: 'pause', position: 15.5, sourceVersion: 1 });
  assert.equal((await a.next('state')).state.playing, false); await b.next('state'); await late.next('state');
  a.send({ type: 'seek', position: 123, sourceVersion: 1 });
  assert.equal((await b.next('state')).state.position, 123); await a.next('state');
  const rejoined = await connect(a.welcome.memberToken);
  assert.equal(rejoined.welcome.clientId, a.welcome.clientId); assert.equal(rejoined.welcome.state.position, 123);
});

test('stale controls cannot mutate a replacement video and bad inputs are rejected', async t => {
  const { connect } = await setup(t); const a = await connect();
  a.send({ type: 'set-source', source: { type: 'direct', url: 'https://example.com/test.mp4' } }); await a.next('state');
  a.send({ type: 'set-source', source: { type: 'direct', url: 'https://example.com/next.mp4' } }); await a.next('state');
  a.send({ type: 'play', position: 99, sourceVersion: 1 });
  const stale = await a.next('state'); assert.equal(stale.reason, 'stale-source'); assert.equal(stale.state.playing, false); assert.equal(stale.state.position, 0);
  a.send({ type: 'seek', position: -1, sourceVersion: 2 }); assert.equal((await a.next('error')).code, 'bad_position');
  a.ws.send('not json'); assert.equal((await a.next('error')).code, 'bad_message');
  a.send({ type: 'set-source', source: { type: 'youtube', url: 'javascript:alert(1)' } }); assert.equal((await a.next('error')).code, 'bad_source');
});

test('chat and identity are shared and included for late joiners', async t => {
  const { connect } = await setup(t); const a = await connect();
  a.send({ type: 'rename', name: 'рома' });
  const b = await connect();
  assert.ok(b.welcome.participants.some(p => p.name === 'рома'));
  a.send({ type: 'chat', text: 'готов?' });
  const message = await b.next('chat'); assert.equal(message.name, 'рома'); assert.equal(message.text, 'готов?');
  const c = await connect(); assert.equal(c.welcome.chat[0].text, 'готов?');
});

test('cross-origin room creation/WS rejected and room creation is rate limited', async t => {
  const { base } = await setup(t);
  assert.equal((await fetch(base + '/api/rooms', { method: 'POST', headers: { Origin: 'https://evil.example' } })).status, 403);
  for (let i = 0; i < 19; i++) assert.equal((await fetch(base + '/api/rooms', { method: 'POST' })).status, 201);
  assert.equal((await fetch(base + '/api/rooms', { method: 'POST' })).status, 429);
});

test('source whitelist prevents source confusion and credential urls', () => {
  assert.throws(() => validateSource({ type: 'vk', url: 'https://evil.example/video' }));
  assert.throws(() => validateSource({ type: 'direct', url: 'https://user:secret@example.com/video.mp4' }));
  assert.throws(() => validateSource({ type: 'direct', url: 'file:///etc/passwd' }));
  assert.equal(validateSource({ type: 'rutube', url: 'https://rutube.ru/video/abc/' }).type, 'rutube');
});

test('RTC relays only to the target in the same room, not other participants', async t => {
  const { base, connect } = await setup(t);
  const a = await connect(), b = await connect(), c = await connect();
  a.send({ type: 'rtc', targetId: b.welcome.clientId, data: { description: { type: 'offer', sdp: 'v=0\r\n' } } });
  const offer = await b.next('rtc'); assert.equal(offer.fromId, a.welcome.clientId); assert.equal(offer.data.description.type, 'offer');
  a.send({ type: 'rtc', targetId: c.welcome.clientId, data: { candidate: { candidate: 'candidate:1', sdpMid: '0', sdpMLineIndex: 0 } } });
  assert.equal((await c.next('rtc')).data.candidate.candidate, 'candidate:1');
  a.send({ type: 'rtc', targetId: b.welcome.clientId, data: { candidate: null } });
  assert.equal((await b.next('rtc')).data.candidate, null);
  const other = await (await fetch(base + '/api/rooms', { method: 'POST' })).json();
  a.send({ type: 'rtc', targetId: other.memberToken, data: { description: { type: 'offer', sdp: 'v=0' } } });
  assert.equal((await a.next('error')).code, 'bad_rtc');
  a.send({ type: 'rtc', targetId: b.welcome.clientId, data: { description: { type: 'script', sdp: 'bad' } } });
  assert.equal((await a.next('error')).code, 'bad_rtc');
});

test('private and unusual canonical IP spellings are rejected', () => {
  for (const host of ['localhost', 'server.local', '127.0.0.1', '127.1', '2130706433', '10.0.0.1', '172.16.0.1', '192.168.1.2', '169.254.169.254', '100.64.0.1', '[::1]', '[fd00::1]', '[::ffff:127.0.0.1]']) {
    assert.throws(() => validateSource({ type: 'direct', url: `http://${host}/test.mp4` }), host);
  }
  assert.equal(validateSource({ type: 'hls', url: 'https://example.org/film.m3u8' }).type, 'hls');
});

test('uninvited room, invalid reconnect token and cross-origin sockets cannot connect', async t => {
  const { base, room } = await setup(t);
  async function status(path, headers) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(base.replace('http:', 'ws:') + path, { headers });
      ws.on('unexpected-response', (req, res) => { const code = res.statusCode; res.resume(); req.destroy(); resolve(code); });
      ws.on('error', () => {});
      ws.on('open', () => { ws.terminate(); reject(new Error('Unexpected connection accepted')); });
    });
  }
  assert.equal(await status('/ws?room=does-not-exist'), 404);
  assert.equal(await status(`/ws?room=${room.roomId}&token=bad`), 403);
  assert.equal(await status(`/ws?room=${room.roomId}`, { Origin: 'https://evil.example' }), 403);
});

test('shared queue, host permissions and one-time advance over stale controls', async t => {
  const { connect, room } = await setup(t);
  const host = await connect(room.memberToken), guest = await connect();
  const direct = name => ({type:'direct',url:'https://video.example/'+name+'.mp4',title:name});
  const bothState = async () => (await Promise.all([host.next('state'), guest.next('state')]))[1].state;
  assert.equal(host.welcome.clientId,guest.welcome.hostId);
  host.send({type:'set-source',source:direct('first')});
  const first=await bothState();
  guest.send({type:'queue-add',source:direct('second')});
  const queued=await bothState();
  assert.equal(queued.sourceVersion,first.sourceVersion);
  assert.equal(queued.queue[0].source.title,'second');
  const queuedId=queued.queue[0].id;
  guest.send({type:'room-controls',hostOnly:true});
  assert.equal((await guest.next('error')).code,'host_only');
  host.send({type:'room-controls',hostOnly:true});
  assert.equal((await bothState()).hostOnly,true);
  guest.send({type:'pause',sourceVersion:first.sourceVersion,position:0});
  assert.equal((await guest.next('error')).code,'host_only');
  guest.send({type:'queue-remove',id:queuedId});
  assert.equal((await guest.next('error')).code,'host_only');
  host.send({type:'queue-add',source:direct('third')});
  await bothState();
  host.send({type:'queue-next',sourceVersion:first.sourceVersion});
  const next=await bothState();
  assert.equal(next.source.title,'second');
  assert.equal(next.playing,true);
  assert.equal(next.queue[0].source.title,'third');
  host.send({type:'queue-next',sourceVersion:first.sourceVersion});
  assert.equal((await host.next('state')).reason,'stale-source');
  host.send({type:'source-ended',sourceVersion:next.sourceVersion,position:0.1});
  assert.equal((await bothState()).source.title,'third');
  const rejoin=await connect(guest.welcome.memberToken);
  assert.equal(rejoin.welcome.state.queue.length,0);
  assert.equal(rejoin.welcome.state.hostOnly,true);
});

test('host can stop autoplay without losing the next queued item', async t => {
  const {connect,room}=await setup(t);
  const host=await connect(room.memberToken), guest=await connect();
  const direct=name=>({type:'direct',url:'https://video.example/'+name+'.mp4'});
  const both=async()=> (await Promise.all([host.next('state'),guest.next('state')]))[0].state;
  guest.send({type:'room-controls',autoplay:false});
  assert.equal((await guest.next('error')).code,'host_only');
  host.send({type:'room-controls',hostOnly:true,autoplay:'no'});
  assert.equal((await host.next('error')).code,'bad_mode');
  host.send({type:'room-controls',autoplay:false});
  assert.equal((await both()).autoplay,false);
  host.send({type:'set-source',source:direct('first')});
  const first=await both();
  assert.equal(first.hostOnly,false);
  host.send({type:'queue-add',source:direct('second')});await both();
  host.send({type:'play',sourceVersion:first.sourceVersion,position:0});await both();
  host.send({type:'source-ended',sourceVersion:first.sourceVersion,position:.1});
  const ended=await both();
  assert.equal(ended.playing,false);
  assert.equal(ended.sourceVersion,first.sourceVersion);
  assert.equal(ended.queue.length,1);
  host.send({type:'queue-next',sourceVersion:first.sourceVersion});
  const next=await both();
  assert.equal(next.source.url,'https://video.example/second.mp4');
  assert.equal(next.playing,true);
  assert.equal(next.autoplay,false);
});
test('an overdue ended report after a disconnected interval advances the queue once',async t=>{
  let now=100000;const {connect,room}=await setup(t,{now:()=>now});
  const host=await connect(room.memberToken);
  const direct=name=>({type:'direct',url:`https://media.example/${name}.mp4`});
  host.send({type:'set-source',source:direct('first')});const first=(await host.next('state')).state;
  host.send({type:'queue-add',source:direct('second')});await host.next('state');
  host.send({type:'play',sourceVersion:first.sourceVersion,position:0});await host.next('state');
  now+=60000;
  host.send({type:'source-ended',sourceVersion:first.sourceVersion,position:18});
  const next=(await host.next('state')).state;
  assert.equal(next.source.url,direct('second').url);assert.equal(next.sourceVersion,first.sourceVersion+1);assert.equal(next.playing,true);assert.equal(next.queue.length,0);
  host.send({type:'source-ended',sourceVersion:first.sourceVersion,position:18});
  host.send({type:'request-state'});
  assert.equal((await host.next('state')).state.sourceVersion,next.sourceVersion);
});
