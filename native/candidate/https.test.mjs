import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,chmod,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import https from 'node:https';
import {execFileSync} from 'node:child_process';
import {once} from 'node:events';
import WebSocket from 'ws';
import {createRoomServer} from '../../server/index.mjs';
import {createCandidateBridge} from '../../scripts/native-candidate-https.mjs';

test('candidate HTTPS keeps room/WS behavior separate and rejects untrusted TLS',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'wwatcher-candidate-tls-'));
 let candidate,production,bridge,ws;
 try{
  const key=join(dir,'key.pem'),cert=join(dir,'cert.pem');
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1','-keyout',key,'-out',cert],{stdio:'ignore'});await chmod(key,0o600);
  candidate=createRoomServer();production=createRoomServer();
  for(const app of [candidate,production])await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
  const options={certFile:cert,keyFile:key,serverName:'localhost',backendPort:candidate.server.address().port,port:0};
  bridge=await createCandidateBridge(options);const port=bridge.server.address().port;const ca=await readFile(cert);
  const request=(path,method='GET',body,trust=ca)=>new Promise((resolve,reject)=>{
   const req=https.request({hostname:'127.0.0.1',port,path,method,ca:trust,headers:body?{'content-type':'application/json'}:{}},res=>{let text='';res.on('data',c=>text+=c);res.on('end',()=>resolve({code:res.statusCode,body:JSON.parse(text)}));});req.on('error',reject);if(body)req.write(JSON.stringify(body));req.end();
  });
  assert.equal((await request('/api/health')).code,200);
  await assert.rejects(()=>request('/api/health','GET',undefined,null));
  const room=await request('/api/rooms','POST',{source:{type:'file',url:'https://example.com/acceptance.mp4'}});assert.equal(room.code,201);
  assert.equal(candidate.rooms.size,1);assert.equal(production.rooms.size,0);
  ws=new WebSocket(`wss://127.0.0.1:${port}/ws?room=${room.body.roomId}`,{ca,origin:`https://127.0.0.1:${port}`});
  const welcomed=once(ws,'message');await once(ws,'open');const [raw]=await welcomed;assert.equal(JSON.parse(raw).type,'welcome');
  ws.close();await once(ws,'close');ws=null;
  await assert.rejects(()=>createCandidateBridge({...options,backendPort:8787}),/separate/);
  await assert.rejects(()=>createCandidateBridge({...options,port:443}),/production/);
  await assert.rejects(()=>createCandidateBridge({...options,serverName:'wrong.example'}),/cover/);
  await chmod(key,0o644);await assert.rejects(()=>createCandidateBridge(options),/owner-only/);
  await assert.rejects(()=>bridge.reload(),/owner-only/);assert.equal((await request('/api/health')).code,200);
 }finally{
  ws?.terminate();if(bridge)await bridge.close();for(const app of [candidate,production])if(app)await app.close();await rm(dir,{recursive:true,force:true});
 }
});
