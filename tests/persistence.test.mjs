import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { WebSocket } from 'ws';
import { createRoomServer } from '../server/index.mjs';
import { openStateFile } from '../server/state.mjs';
async function listen(app){
  app.server.listen(0,'127.0.0.1'); await once(app.server,'listening');
  return 'http://127.0.0.1:'+app.server.address().port;
}
function next(ws, type){
  return new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>{ws.off('message',read);reject(new Error('missing '+type));},3000);
    function read(x){const m=JSON.parse(x);if(m.type!==type)return;clearTimeout(timeout);ws.off('message',read);resolve(m);}
    ws.on('message',read);
  });
}
function socket(url, room, token){return new WebSocket(url.replace(/^http/,'ws')+'/ws?room='+room+'&token='+token);}
test('restart restores invite, host, queue, position and chat without fast-forwarding downtime',async()=>{
  const tmp=await mkdtemp(join(tmpdir(),'wwatcher-restart-'));const file=join(tmp,'rooms.json');
  let time=100000,a,b;
  try{
    a=createRoomServer({storage:await openStateFile(file),now:()=>time});
    const url=await listen(a);
    const room=await (await fetch(url+'/api/rooms',{method:'POST'})).json();
    let ws=socket(url,room.roomId,room.memberToken);
    const first=await next(ws,'welcome');
    const action=(m,type)=>{const p=next(ws,type);ws.send(JSON.stringify(m));return p;};
    const {state}=await action({type:'set-source',source:{type:'direct',url:'https://example.com/x.mp4'}},'state');
    await action({type:'play',position:12,sourceVersion:state.sourceVersion},'state');
    const queued=await action({type:'queue-add',source:{type:'direct',url:'https://example.com/next.mp4'}},'state');
    await action({type:'room-controls',hostOnly:true},'state');
    await action({type:'chat',text:'привет'},'chat');
    time+=3500;
    await a.close();a=null;
    assert.equal((await stat(file)).mode&0o777,0o600);
    time+=10000;
    b=createRoomServer({storage:await openStateFile(file),now:()=>time});
    ws=socket(await listen(b),room.roomId,room.memberToken);
    const after=await next(ws,'welcome');
    assert.equal(after.clientId, first.clientId);
    assert.equal(after.hostId,first.clientId);
    assert.equal(after.state.hostOnly,true);
    assert.deepEqual(after.state.queue,queued.state.queue);
    assert.equal(after.state.source.url,'https://example.com/x.mp4');
    assert.equal(after.state.position,15.5);
    assert.equal(after.state.playing,false);
    assert.equal(after.chat[0].text,'привет');
    assert.equal(b.rooms.get(room.roomId).driveTickets.size,0);
  }finally{
    if(a)await a.close(); if(b)await b.close();
    await rm(tmp,{recursive:true,force:true});
  }
});
