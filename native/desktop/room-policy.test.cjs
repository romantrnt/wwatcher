const test=require('node:test'),assert=require('node:assert/strict');
const {valid,trusted,bounds,invite}=require('./room-policy.cjs');
test('bridge rejects extra fields, unsupported actions, oversized and stale-shaped data',()=>{
 const base={version:1,requestId:'native_1',type:'playPause',sourceVersion:0};
 assert(valid('request',base));
 for(const value of [{...base,sourceVersion:NaN},{...base,sourceVersion:Infinity},{...base,sourceVersion:-2},{...base,type:'executeJavaScript'},{...base,code:'alert(1)'},{...base,version:2},{...base,requestId:'x'.repeat(65)}])assert.equal(valid('request',value),false);
 assert(valid('request',{version:1,requestId:'a',type:'preferences',values:{language:'zh',muted:false}}));
 assert(!valid('request',{version:1,requestId:'a',type:'preferences',values:{url:'file:///etc/passwd'}}));
 assert(!valid('request',{version:1,requestId:'a',type:'chat',text:'x'.repeat(501)}));
 assert(!valid('request',{version:1,requestId:'a',type:'roomControls'}));
 assert(!valid('snapshot',{version:1,token:'credential'}));
});
test('only the exact local main frame receives host capabilities',()=>{
 const file='/app/room.html',mainFrame={url:'file:///app/room.html?language=zh'},contents={mainFrame,isDestroyed:()=>false,getURL:()=>mainFrame.url};
 const event={sender:contents,senderFrame:mainFrame};assert(trusted(event,contents,file));
 assert(!trusted({...event,senderFrame:{url:mainFrame.url}},contents,file));
 assert(!trusted({...event,sender:{}},contents,file));
 mainFrame.url='https://example.org/room.html';assert(!trusted(event,contents,file));
 mainFrame.url='file:///app/room.html.evil';assert(!trusted(event,contents,file));
});
test('stage bounds hide on malformed, hidden or off-window rectangles and respect zoom',()=>{
 const stage={x:10,y:20,width:100,height:60,visible:true};
 assert.deepEqual(bounds(stage,1000,800,2),{x:20,y:40,width:200,height:120});
 for(const value of [{...stage,x:-1},{...stage,width:10000},{...stage,y:NaN},{...stage,visible:false},{...stage,url:'evil'}])assert.equal(bounds(value,1000,800),null);
});
test('sharing constructs only the current room invitation on its engine origin',()=>{
 const p='/r/'+'A'.repeat(24),state={route:'room',room:{invitePath:p}};
 assert.equal(invite(state,p,'https://example.org'+p),'https://example.org'+p);
 assert.equal(invite(state,p,'https://example.org/r/old'),null);
 for(const bad of ['https://evil.org'+p,'//evil.org'+p,'/r/'+'B'.repeat(24),'/r/short'])assert.equal(invite(state,bad,'https://example.org'),null);
 assert.equal(invite(state,p,'file:///app/room.html'),null);
 assert.equal(invite({...state,route:'home'},p,'https://example.org'),null);
});
test('packaged schemas match their canonical native contract',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const canonical=fs.readFileSync(path.join(__dirname,'../room-client-v1.schema.json'),'utf8');
 assert.equal(fs.readFileSync(path.join(__dirname,'room-client-v1.schema.json'),'utf8'),canonical);
 assert.equal(fs.readFileSync(path.join(__dirname,'../android/app/src/main/assets/room-client-v1.schema.json'),'utf8'),canonical);
});
