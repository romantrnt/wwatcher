import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveSource, SourceError} from '../public/sources.js';
test('canonical YouTube URL forms',()=>{for(const url of ['https://youtu.be/dQw4w9WgXcQ?t=2','https://www.youtube.com/watch?v=dQw4w9WgXcQ','https://www.youtube.com/shorts/dQw4w9WgXcQ','https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'])assert.equal(resolveSource(url).id,'dQw4w9WgXcQ');});
test('Rutube normal and embed retain unlisted key',()=>{const a=resolveSource('https://rutube.ru/video/7716bd3e665725c3c008ae7ab4ff02e2/?p=abc');assert.equal(a.type,'rutube');assert.match(a.url,/p=abc/);assert.deepEqual(resolveSource(a),a);});
test('VK links and embeds normalize to official API-enabled iframe',()=>{for(const url of ['https://vk.com/video-123_456','https://vkvideo.ru/video-123_456','https://m.vk.com/video?z=video-123_456%2Fabc','https://vk.com/video_ext.php?oid=-123&id=456&hash=secret']){const s=resolveSource(url);assert.equal(s.type,'vk');assert.equal(s.id,'-123_456');assert.match(s.url,/js_api=1/);}});
test('direct media, HLS, and authorized Drive download URLs',()=>{assert.equal(resolveSource('https://example.org/film.mp4?token=a').type,'direct');assert.equal(resolveSource('https://example.org/master.m3u8').type,'hls');assert.equal(resolveSource('https://drive.google.com/uc?export=download&id=1v7T9tGRQznTzXe2TMceW2TA3lni8JZTe').type,'drive');});
test('Drive ordinary public links resolve to a canonical file, not a preview iframe',()=>{const s=resolveSource('https://drive.google.com/file/d/1v7T9tGRQznTzXe2TMceW2TA3lni8JZTe/view?usp=sharing');assert.equal(s.type,'drive');assert.equal(s.id,'1v7T9tGRQznTzXe2TMceW2TA3lni8JZTe');assert.deepEqual(resolveSource(s),s);});
test('malformed URLs and deceptive hostnames rejected',()=>{for(const url of ['javascript:alert(1)','file:///tmp/file.mp4','https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ','https://u:p@example.com/file.mp4','https://youtube.com/watch?v=bad','https://rutube.ru/video/nothing/'])assert.throws(()=>resolveSource(url),SourceError);});
test('Rutube messages are source/origin checked and controls use official wire shape',async()=>{
  const {createPlayer}=await import('../public/sources.js');
  const oldWindow=globalThis.window,oldDocument=globalThis.document;
  const listeners=new Map(),sent=[],events=[];let resyncs=0;
  const contentWindow={postMessage:(...args)=>sent.push(args)};
  const iframe={style:{},contentWindow,remove(){},set src(v){this._src=v},get src(){return this._src}};
  globalThis.window={addEventListener:(n,fn)=>listeners.set(n,fn),removeEventListener:(n)=>listeners.delete(n)};
  globalThis.document={createElement:()=>iframe};
  try {
    const p=await createPlayer({replaceChildren(){}},'https://rutube.ru/video/7716bd3e665725c3c008ae7ab4ff02e2/',{onState:s=>events.push(s),onResync:()=>resyncs++});
    const dispatch=(type,data,origin='https://rutube.ru',source=contentWindow)=>listeners.get('message')({origin,source,data:JSON.stringify({type,data})});
    dispatch('player:currentTime',{time:88},'https://evil.test');assert.equal(p.getCurrentTime(),0);
    dispatch('player:currentTime',{time:12});assert.equal(p.getCurrentTime(),12);
    dispatch('player:ready',{});await p.ready;
    dispatch('player:changeState',{state:'playing'});assert.equal(p.isPlaying(),true);
    p.pause();p.seek(5);
    assert.deepEqual(JSON.parse(sent[0][0]),{type:'player:pause',data:{}});
    assert.deepEqual(JSON.parse(sent[1][0]),{type:'player:setCurrentTime',data:{time:5}});
    assert.equal(sent[0][1],'https://rutube.ru');assert.equal(events[0].state,'playing');
    dispatch('player:adStart',{});dispatch('player:currentTime',{time:3});assert.equal(p.getCurrentTime(),12);assert.equal(p.isPlaying(),false);
    dispatch('player:adEnd',{});dispatch('player:rollState',{state:'complete'});assert.equal(resyncs,1);
    dispatch('player:rollState',{state:'play'});dispatch('player:rollState',{state:'complete'});dispatch('player:adEnd',{});assert.equal(resyncs,2);dispatch('player:currentTime',{time:20});assert.equal(p.getCurrentTime(),20);
    p.destroy();assert.equal(listeners.size,0);
  }finally{globalThis.window=oldWindow;globalThis.document=oldDocument;}
});

test('VK modern domains preserve embed permissions and canonical round trip',()=>{
  for(const host of ['vk.com','vk.ru','vkvideo.ru','vkvideo.com']) {
    const s=resolveSource(`https://${host}/video_ext.php?oid=-123&id=456&hash=allowed`);
    assert.equal(new URL(s.url).hostname,'vkvideo.ru');
    assert.equal(new URL(s.url).searchParams.get('hash'),'allowed');
    assert.deepEqual(resolveSource(s),s);
  }
});
test('Drive accepts download endpoints with a file ID, rejects preview and incomplete downloads',()=>{
  const id='1v7T9tGRQznTzXe2TMceW2TA3lni8JZTe';
  for(const url of [`https://drive.google.com/uc?export=download&id=${id}`,`https://drive.usercontent.google.com/download?export=download&id=${id}`]) assert.equal(resolveSource(url).type,'drive');
  for(const url of ['https://drive.google.com/uc?export=download','https://drive.usercontent.google.com/download?id=abc','https://drive.usercontent.google.com/preview.mp4','https://drive.google.com/file/d/abc/preview']) assert.throws(()=>resolveSource(url),e=>e.code==='drive_access');
});
test('VK seeked preserves playback state and mute uses the official API',async()=>{
  const {createPlayer}=await import('../public/sources.js');
  const oldWindow=globalThis.window,oldDocument=globalThis.document;
  const handlers=new Map(),listeners=new Map(),calls=[];
  const sdk={on:(name,fn)=>handlers.set(name,fn),getCurrentTime:()=>12,getDuration:()=>60,mute:()=>calls.push('mute'),unmute:()=>calls.push('unmute'),destroy:()=>calls.push('destroy')};
  const iframe={style:{},addEventListener:(n,fn)=>listeners.set(n,fn),removeEventListener:n=>listeners.delete(n),remove(){}};
  globalThis.window={VK:{VideoPlayer:()=>sdk}};
  globalThis.document={createElement:()=>iframe};
  let p;
  try {
    p=await createPlayer({replaceChildren(){}},'https://vkvideo.ru/video-123_456');
    listeners.get('load')();handlers.get('inited')();await p.ready;
    handlers.get('started')();assert.equal(p.isPlaying(),true);
    handlers.get('seeked')();assert.equal(p.isPlaying(),true);
    handlers.get('paused')();handlers.get('seeked')();assert.equal(p.isPlaying(),false);
    handlers.get('resumed')();handlers.get('adStarted')();assert.equal(p.isPlaying(),false);
    handlers.get('adCompleted')();assert.equal(p.isPlaying(),true);
    p.setMuted(true);p.setMuted(false);assert.deepEqual(calls,['mute','unmute']);
  } finally {p?.destroy();globalThis.window=oldWindow;globalThis.document=oldDocument;}
});
test('native errors distinguish network and decoding without marking ready',async()=>{
  const {createPlayer}=await import('../public/sources.js');
  const oldDocument=globalThis.document;
  try {
    for(const [url,code,reason] of [['https://example.org/a.mp4',2,'media_network'],['https://example.org/a.mp4',3,'media_decode']]) {
      const events=new Map();let error,ready=false;
      const video={style:{},error:{code},addEventListener:(n,fn)=>events.set(n,fn),removeEventListener(){},pause(){},removeAttribute(){},load(){},remove(){}};
      globalThis.document={createElement:()=>video};
      const p=await createPlayer({replaceChildren(){}},url,{onError:e=>error=e,onReady:()=>ready=true});
      try{assert.equal(video.crossOrigin,undefined);events.get('error')();await assert.rejects(p.ready,e=>e.code===reason);assert.equal(error.code,reason);assert.equal(ready,false);}finally{p.destroy();}
    }
  }finally{globalThis.document=oldDocument;}
});
test('YouTube 153 identifies missing Referer and autoplay block retains local retry controls',async()=>{
  const {createPlayer}=await import('../public/sources.js');
  const oldWindow=globalThis.window,oldDocument=globalThis.document,oldLocation=globalThis.location;
  let config,error,blocked=0,plays=0,seek;
  globalThis.location={origin:'https://watch.example.org'};
  globalThis.window={YT:{Player:function(_,c){config=c;return {playVideo:()=>plays++,seekTo:t=>seek=t,destroy(){}};}}};
  globalThis.document={createElement:()=>({})};
  let p;
  try {
    p=await createPlayer({replaceChildren(){}},'https://youtu.be/M7lc1UVf-VE',{onError:e=>error=e,onBlocked:()=>blocked++});
    assert.equal(config.playerVars.origin,location.origin);
    config.events.onReady();await p.ready;
    config.events.onAutoplayBlocked();assert.equal(blocked,1);
    p.seek(12);p.play();assert.equal(seek,12);assert.equal(plays,1);
    config.events.onError({data:153});assert.match(error.message,/Referer/);assert.doesNotMatch(error.message,/автор/);
  }finally{p?.destroy();globalThis.window=oldWindow;globalThis.document=oldDocument;globalThis.location=oldLocation;}
});
test('Drive uses a room member ticket and same-origin media; failure stays honest',async()=>{
  const {createPlayer}=await import('../public/sources.js');
  const old={document:globalThis.document,fetch:globalThis.fetch,location:globalThis.location,sessionStorage:globalThis.sessionStorage};
  const room='R'.repeat(24),id='1v7T9tGRQznTzXe2TMceW2TA3lni8JZTe';
  const url=`https://drive.google.com/file/d/${id}/view`;
  globalThis.location={pathname:'/r/'+room,origin:'https://watch.example.org'};
  globalThis.sessionStorage={getItem:key=>key==='room-member:'+room?'member':null};
  try {
    for(const [code,reason] of [[2,'media_network'],[3,'media_decode'],[4,'drive_access']]) {
      const listeners=new Map();const video={style:{},error:{code},addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener(){},pause(){},removeAttribute(){},load(){},remove(){}};
      globalThis.document={createElement:()=>video};
      globalThis.fetch=async(path,options)=>{assert.equal(path,`/api/rooms/${room}/drive`);assert.equal(options.method,'POST');assert.equal(options.headers.Authorization,'Bearer member');return {ok:true,json:async()=>({url:`/api/rooms/${room}/drive/${id}?ticket=short`})};};
      const p=await createPlayer({replaceChildren(){}},url);
      assert.equal(video.src,`https://watch.example.org/api/rooms/${room}/drive/${id}?ticket=short`);
      try{listeners.get('error')();await assert.rejects(p.ready,e=>e.code===reason);}finally{p.destroy();}
    }
    globalThis.fetch=async()=>({ok:false});
    await assert.rejects(createPlayer({replaceChildren(){}},url),e=>e.code==='drive_access');
    globalThis.fetch=async()=>({ok:true,json:async()=>({url:'https://evil.test/a.mp4'})});
    await assert.rejects(createPlayer({replaceChildren(){}},url),e=>e.code==='drive_access');
    globalThis.sessionStorage={getItem:()=>null};
    await assert.rejects(createPlayer({replaceChildren(){}},url),e=>e.code==='drive_room');
  }finally{Object.assign(globalThis,old);}
});
test('native seek to an already elapsed end reports ended so the room can advance',async()=>{
  const {createPlayer}=await import('../public/sources.js');
  const old=globalThis.document,listeners=new Map(),states=[];
  const video={style:{},currentTime:18,duration:18,ended:true,addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener(){},pause(){},removeAttribute(){},load(){},remove(){}};
  globalThis.document={createElement:()=>video};let p;
  try{
    p=await createPlayer({replaceChildren(){}},'https://media.example/end.mp4',{onState:s=>states.push(s)});
    listeners.get('loadedmetadata')();await p.ready;listeners.get('seeked')();
    assert.deepEqual(states.at(-1),{state:'ended',position:18,duration:18});
    video.ended=false;video.currentTime=8;listeners.get('seeked')();assert.equal(states.at(-1).state,'seeked');
  }finally{p?.destroy();globalThis.document=old;}
});
test('native playback only reports autoplay denial for NotAllowedError',async()=>{
 const {createPlayer}=await import('../public/sources.js');
 const old=globalThis.document,listeners=new Map(),blocked=[];
 let failure;
 const video={style:{},addEventListener:(n,fn)=>listeners.set(n,fn),removeEventListener(){},play:async()=>{throw failure;},pause(){},removeAttribute(){},load(){},remove(){}};
 globalThis.document={createElement:()=>video};let p;
 try{
  p=await createPlayer({replaceChildren(){}},'https://media.example/file.mp4',{onBlocked:e=>blocked.push(e.name)});
  listeners.get('loadedmetadata')();await p.ready;
  for(const name of ['AbortError','NotSupportedError','NotAllowedError']){failure=new DOMException(name,name);await assert.rejects(p.play(),e=>e===failure);}
  assert.deepEqual(blocked,['NotAllowedError']);
 }finally{p?.destroy();globalThis.document=old;}
});
