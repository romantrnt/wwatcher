import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoomServer} from '../server/index.mjs';
test('existing room lookup optionally validates a room-bound bearer, keeps legacy JSON and no-store',async t=>{
 const app=createRoomServer();await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(()=>app.close());const base=`http://127.0.0.1:${app.server.address().port}`;
 const create=async()=>await(await fetch(base+'/api/rooms',{method:'POST'})).json(),a=await create(),b=await create();
 const check=async(room,authorization,status,exists)=>{const res=await fetch(base+'/api/rooms/'+room,{headers:authorization===undefined?{}:{Authorization:authorization}});assert.equal(res.status,status);assert.equal(res.headers.get('cache-control'),'no-store');assert.deepEqual(await res.json(),{exists});};
 await check(a.roomId,undefined,200,true);await check(a.roomId,'Bearer '+a.memberToken,200,true);await check(a.roomId,'Bearer '+b.memberToken,403,true);await check(a.roomId,'Bearer '+'Z'.repeat(24),403,true);await check(a.roomId,'Bearer short',403,true);await check(a.roomId,'Basic invalid',403,true);await check('X'.repeat(24),'Bearer '+a.memberToken,404,false);await check('X'.repeat(24),undefined,404,false);
});
