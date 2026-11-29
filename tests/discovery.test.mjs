import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {WebSocket} from 'ws';
import {createRoomServer} from '../server/index.mjs';
async function setup(t,options={}){
 const app=createRoomServer(options);await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(()=>app.close());
 const base=`http://127.0.0.1:${app.server.address().port}`;
 const snapshot=async()=>await(await fetch(base+'/api/discovery')).json();
 const create=async body=>await(await fetch(base+'/api/rooms',{method:'POST',body:body===undefined?undefined:JSON.stringify(body)})).json();
 async function connect(room,token,cookie){const ws=new WebSocket(base.replace('http:','ws:')+'/ws?room='+room.roomId+(token?'&token='+token:''),{headers:cookie?{Cookie:cookie}:{}}),queue=[],waiters=[];
  ws.on('message',raw=>{const m=JSON.parse(raw),index=waiters.findIndex(w=>w.type===m.type);if(index<0)queue.push(m);else{const [w]=waiters.splice(index,1);clearTimeout(w.timer);w.resolve(m);}});
  const next=type=>{const i=queue.findIndex(m=>m.type===type);if(i>=0)return Promise.resolve(queue.splice(i,1)[0]);return new Promise((resolve,reject)=>waiters.push({type,resolve,timer:setTimeout(()=>reject(new Error('missing '+type)),2000)}));};
  return {ws,next,send:m=>ws.send(JSON.stringify(m)),welcome:await next('welcome')};
 }
 async function stream(cookie){return await new Promise((resolve,reject)=>{const req=http.get(base+'/api/discovery/events',{headers:cookie?{Cookie:cookie}:{}},res=>{let buffer='',queue=[],waiters=[];res.setEncoding('utf8');res.on('data',s=>{buffer+=s;let i;while((i=buffer.indexOf('\n\n'))>=0){const chunk=buffer.slice(0,i);buffer=buffer.slice(i+2);if(!chunk.startsWith('event: discovery'))continue;const value=JSON.parse(chunk.split('\ndata: ')[1]);if(waiters.length)waiters.shift()(value);else queue.push(value);}});const next=()=>queue.length?Promise.resolve(queue.shift()):new Promise(r=>waiters.push(r));resolve({cookie:(res.headers['set-cookie']?.[0]||cookie).split(';')[0],next,close:()=>req.destroy()});});req.on('error',reject);});}
 const until=async predicate=>{for(let i=0;i<40;i++){const s=await snapshot();if(predicate(s))return s;await new Promise(r=>setTimeout(r,10));}assert.fail('discovery did not converge');};
 return {app,base,snapshot,create,connect,stream,until};
}
test('online counts active sessions across SSE/WS, deduplicates tabs and removes closed/replaced connections',async t=>{
 const {snapshot,create,connect,stream,until}=await setup(t);
 assert.deepEqual(await snapshot(),{onlineUsers:0,onlineConnections:0,publicRooms:[]});
 const a=await stream(),first=await a.next();assert.equal(first.onlineUsers,1);assert.equal(first.onlineConnections,1);
 const tab=await stream(a.cookie);await tab.next();const room=await create();const host=await connect(room,room.memberToken,a.cookie);
 let s=await snapshot();assert.equal(s.onlineUsers,1);assert.equal(s.onlineConnections,3);
 const other=await stream();await other.next();s=await snapshot();assert.equal(s.onlineUsers,2);assert.equal(s.onlineConnections,4);
 const replacement=await connect(room,host.welcome.memberToken,a.cookie);s=await snapshot();assert.equal(s.onlineUsers,2);assert.equal(s.onlineConnections,4);
 a.close();tab.close();replacement.ws.close();await until(s=>s.onlineUsers===1&&s.onlineConnections===1);
 other.close();await until(s=>s.onlineUsers===0&&s.onlineConnections===0);
});
test('private by default, host-only publication, minimal trusted previews, private transition and invite access',async t=>{
 const {base,create,connect,snapshot,stream,until}=await setup(t);const room=await create(),host=await connect(room,room.memberToken),guest=await connect(room);
 assert.equal(host.welcome.state.visibility,'private');const events=await stream();await events.next();
 host.send({type:'set-source',source:{type:'youtube',url:'https://www.youtube.com/watch?v=M7lc1UVf-VE',id:'SECRET_ID',title:'SECRET_TITLE'}});await host.next('state');
 host.send({type:'chat',text:'SECRET_CHAT'});await host.next('chat');host.send({type:'queue-add',source:{type:'drive',url:'https://drive.google.com/file/d/1v7T9tGRQznTzXe2TMceW2TA3lni8JZTe/view'}});await host.next('state');
 assert.deepEqual((await snapshot()).publicRooms,[]);
 guest.send({type:'room-visibility',visibility:'public',title:'hijack'});assert.equal((await guest.next('error')).code,'host_only');
 host.send({type:'room-visibility',visibility:'public',title:'  Наш просмотр\u0000  '});const published=await host.next('state');assert.equal(published.state.title,'Наш просмотр');
 let s=await until(s=>s.publicRooms.length===1);assert.deepEqual(s.publicRooms[0],{id:room.roomId,title:'Наш просмотр',participants:2,source:{type:'youtube',title:'YouTube',thumbnailUrl:'https://i.ytimg.com/vi/M7lc1UVf-VE/hqdefault.jpg'}});
 assert(!JSON.stringify(s).includes('SECRET'));assert(!JSON.stringify(s).includes('drive.google'));assert(!JSON.stringify(s).includes(host.welcome.memberToken));
 host.send({type:'set-source',source:{type:'direct',url:'https://example.com/private.mp4?secret=TOP_SECRET',title:'TOP_SECRET'}});await host.next('state');s=await until(s=>s.publicRooms[0]?.source?.type==='direct');assert.deepEqual(s.publicRooms[0].source,{type:'direct',title:'Видео',thumbnailUrl:null});assert(!JSON.stringify(s).includes('TOP_SECRET'));
 host.send({type:'room-visibility',visibility:'private'});await host.next('state');await until(s=>s.publicRooms.length===0);
 assert.equal((await fetch(base+room.roomUrl)).status,200);const invited=await connect(room);assert.equal(invited.welcome.state.visibility,'private');
 host.send({type:'room-visibility',visibility:'public'});await host.next('state');await until(s=>s.publicRooms[0]?.participants===3);
 host.ws.close();guest.ws.close();invited.ws.close();await until(s=>s.publicRooms.length===0);events.close();
 const rejoined=await connect(room,room.memberToken);await until(s=>s.publicRooms[0]?.participants===1);assert.equal(rejoined.welcome.state.visibility,'public');
});
test('explicit creation fields, bounded inputs and legacy storage stay private',async t=>{
 const {base,create,connect,snapshot}=await setup(t);const room=await create({visibility:'public',title:'Cinema'}),host=await connect(room,room.memberToken);
 assert.equal(host.welcome.state.visibility,'public');assert.equal((await snapshot()).publicRooms[0].title,'Cinema');
 host.send({type:'room-visibility',visibility:'world'});assert.equal((await host.next('error')).code,'bad_visibility');
 for(const body of ['null','[]','{"visibility":"world"}','{"title":123}','broken'])assert.equal((await fetch(base+'/api/rooms',{method:'POST',body})).status,400);
 assert.equal((await fetch(base+'/api/rooms',{method:'POST',body:'x'.repeat(4097)})).status,413);
 const saved={id:'A'.repeat(24),lastActivity:Date.now(),members:[],state:{queue:[],updatedAt:Date.now(),version:0,playing:false},chat:[]};
 const legacy=await setup(t,{storage:{rooms:[saved],write:async()=>{}}});assert.equal(legacy.app.rooms.get(saved.id).state.visibility,'private');assert.equal(legacy.app.rooms.get(saved.id).state.title,'');
 assert.equal((await fetch(base+'/api/discovery/events',{headers:{Origin:'https://evil.example'}})).status,403);
});
