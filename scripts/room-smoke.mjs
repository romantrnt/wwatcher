import assert from 'node:assert/strict';
import { WebSocket } from 'ws';

const sockets = new Set();
let stage = 'URL';
try {
  const input = new URL(process.argv[2]);
  const local = input.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(input.hostname);
  assert(local || input.protocol === 'https:');
  assert(!input.username && !input.password && input.pathname === '/' && !input.search && !input.hash);
  const origin = input.origin;
  const wsBase = origin.replace(/^http/, 'ws');
  const request = (path, options) => fetch(origin + path, {
    ...options, redirect: 'error', signal: AbortSignal.timeout(8000)
  });

  stage = 'health';
  const health = await request('/api/health');
  assert.equal(health.status, 200);
  assert.equal((await health.json()).ok, true);

  stage = 'create and open invite';
  const created = await request('/api/rooms', {method: 'POST', headers: {Origin: origin}});
  assert.equal(created.status, 201);
  const room = await created.json();
  assert.match(room.roomId, /^[\w-]{24}$/);
  assert.equal(room.roomUrl, '/r/' + room.roomId);
  assert.equal((await request(room.roomUrl)).status, 200);

  async function connect(token) {
    const url = new URL('/ws', wsBase);
    url.searchParams.set('room', room.roomId);
    if (token) url.searchParams.set('token', token);
    const ws = new WebSocket(url, {origin, handshakeTimeout: 8000});
    sockets.add(ws);
    const queue = [];
    let listener, failed;
    ws.on('message', raw => {
      try { queue.push(JSON.parse(raw)); listener?.(); }
      catch { failed = true; listener?.(); }
    });
    ws.on('error', () => { failed = true; listener?.(); });
    ws.on('close', () => { failed = true; listener?.(); });
    function next(type) {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => { listener = undefined; reject(new Error('No ' + type)); }, 8000);
        listener = () => {
          const i = queue.findIndex(m => m.type === type);
          if (i < 0 && !failed) return;
          clearTimeout(timer);
          listener = undefined;
          if (i < 0) return reject(new Error('Socket closed'));
          resolve(queue.splice(i, 1)[0]);
        };
        listener();
      });
    }
    const welcome = await next('welcome');
    return {ws, welcome, next, send: data => ws.send(JSON.stringify(data))};
  }

  stage = 'two WebSocket clients';
  const host = await connect(room.memberToken);
  const guest = await connect();
  assert.notEqual(host.welcome.clientId, guest.welcome.clientId);
  stage = 'shared play, pause and seek';
  host.send({type:'set-source', source:{type:'direct', url:'https://example.com/smoke.mp4'}});
  const {sourceVersion} = (await guest.next('state')).state;
  await host.next('state');
  host.send({type:'play', position:1, sourceVersion});
  assert.equal((await guest.next('state')).state.playing, true);
  await host.next('state');
  guest.send({type:'pause', position:2, sourceVersion});
  assert.equal((await host.next('state')).state.playing, false);
  await guest.next('state');
  host.send({type:'seek', position:12, sourceVersion});
  assert.equal((await guest.next('state')).state.position, 12);

  stage = 'reconnect and resume state';
  guest.ws.terminate();
  const rejoined = await connect(guest.welcome.memberToken);
  assert.equal(rejoined.welcome.clientId, guest.welcome.clientId);
  assert.equal(rejoined.welcome.state.position, 12);
  assert.equal(rejoined.welcome.state.playing, false);
  console.log('PASS: health, invite, two sockets, shared controls and reconnect. Media, voice and different networks are separate checks.');
} catch {
  // Do not echo invite IDs or tokens from failed requests.
  console.error('FAIL: ' + stage + '. Usage: node scripts/room-smoke.mjs https://watch.example.org');
  process.exitCode = 1;
} finally {
  for (const ws of sockets) ws.terminate();
}
