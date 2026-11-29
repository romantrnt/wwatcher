const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
test('room preload exposes only named data capabilities and strips the IPC event',async()=>{
 const calls=[],listeners=new Map();let api;
 vm.runInNewContext(fs.readFileSync(require.resolve('./room-preload.cjs'),'utf8'),{require(name){assert.equal(name,'electron');return{
  contextBridge:{exposeInMainWorld(name,value){assert.equal(name,'wwatcherDesktop');api=value;}},
  ipcRenderer:{on:(name,fn)=>listeners.set(name,fn),removeListener:(name,fn)=>{assert.equal(listeners.get(name),fn);listeners.delete(name);},invoke:async(...args)=>{calls.push(args);return{ok:true};},send:(...args)=>calls.push(args)},
 };}});
 assert.deepEqual(Object.keys(api).sort(),['command','fullscreen','settings','share','stageBounds','subscribe','windowAction']);
 assert(Object.isFrozen(api));assert.throws(()=>api.subscribe('not a callback'));
 let received;const stop=api.subscribe(value=>{received=value;});
 const snapshot={version:1,route:'room'};
 listeners.get('wwatcher:room-state')({sender:'privileged event'},snapshot);
 assert.equal(received,snapshot);stop();assert.equal(listeners.size,0);
 await api.command({type:'playPause',version:1});api.stageBounds({visible:false});
 await api.share('https://example.org/r/example');await api.settings();await api.fullscreen(false);await api.windowAction('minimize');
 assert.deepEqual(calls.map(args=>args[0]),['wwatcher:room-subscribe','wwatcher:room-command','wwatcher:room-stage','wwatcher:room-share','wwatcher:room-settings','wwatcher:room-fullscreen','wwatcher:room-window-action']);
 assert.deepEqual(calls.at(-1),['wwatcher:room-window-action','minimize']);
 assert.equal(api.send,undefined);assert.equal(api.invoke,undefined);assert.equal(api.require,undefined);
});
