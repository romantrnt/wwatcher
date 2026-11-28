import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveSource, SourceError} from '../public/sources.js';
test('canonical YouTube URL forms',()=>{for(const url of ['https://youtu.be/dQw4w9WgXcQ?t=2','https://www.youtube.com/watch?v=dQw4w9WgXcQ','https://www.youtube.com/shorts/dQw4w9WgXcQ','https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'])assert.equal(resolveSource(url).id,'dQw4w9WgXcQ');});
test('Rutube normal and embed retain unlisted key',()=>{const a=resolveSource('https://rutube.ru/video/7716bd3e665725c3c008ae7ab4ff02e2/?p=abc');assert.equal(a.type,'rutube');assert.match(a.url,/p=abc/);assert.deepEqual(resolveSource(a),a);});
test('VK links and embeds normalize to official API-enabled iframe',()=>{for(const url of ['https://vk.com/video-123_456','https://vkvideo.ru/video-123_456','https://m.vk.com/video?z=video-123_456%2Fabc','https://vk.com/video_ext.php?oid=-123&id=456&hash=secret']){const s=resolveSource(url);assert.equal(s.type,'vk');assert.equal(s.id,'-123_456');assert.match(s.url,/js_api=1/);}});
test('direct media, HLS, and authorized Drive download URLs',()=>{assert.equal(resolveSource('https://example.org/film.mp4?token=a').type,'direct');assert.equal(resolveSource('https://example.org/master.m3u8').type,'hls');assert.equal(resolveSource('https://drive.google.com/uc?export=download&id=abc').type,'direct');});
test('Drive preview is not falsely presented as synchronized playable stream',()=>{assert.throws(()=>resolveSource('https://drive.google.com/file/d/abc/view'),e=>e instanceof SourceError&&e.code==='drive_access');});
test('malformed URLs and deceptive hostnames rejected',()=>{for(const url of ['javascript:alert(1)','file:///tmp/file.mp4','https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ','https://u:p@example.com/file.mp4','https://youtube.com/watch?v=bad','https://rutube.ru/video/nothing/'])assert.throws(()=>resolveSource(url),SourceError);});
test('Rutube messages are source/origin checked and controls use official wire shape',async()=>{
  const {createPlayer}=await import('../public/sources.js');
  const oldWindow=globalThis.window,oldDocument=globalThis.document;
  const listeners=new Map(),sent=[],events=[];
  const contentWindow={postMessage:(...args)=>sent.push(args)};
  const iframe={style:{},contentWindow,remove(){},set src(v){this._src=v},get src(){return this._src}};
  globalThis.window={addEventListener:(n,fn)=>listeners.set(n,fn),removeEventListener:(n)=>listeners.delete(n)};
  globalThis.document={createElement:()=>iframe};
  try {
    const p=await createPlayer({replaceChildren(){}},'https://rutube.ru/video/7716bd3e665725c3c008ae7ab4ff02e2/',{onState:s=>events.push(s)});
    const dispatch=(type,data,origin='https://rutube.ru',source=contentWindow)=>listeners.get('message')({origin,source,data:JSON.stringify({type,data})});
    dispatch('player:currentTime',{time:88},'https://evil.test');assert.equal(p.getCurrentTime(),0);
    dispatch('player:currentTime',{time:12});assert.equal(p.getCurrentTime(),12);
    dispatch('player:ready',{});await p.ready;
    dispatch('player:changeState',{state:'playing'});assert.equal(p.isPlaying(),true);
    p.pause();p.seek(5);
    assert.deepEqual(JSON.parse(sent[0][0]),{type:'player:pause',data:{}});
    assert.deepEqual(JSON.parse(sent[1][0]),{type:'player:setCurrentTime',data:{time:5}});
    assert.equal(sent[0][1],'https://rutube.ru');assert.equal(events[0].state,'playing');
    p.destroy();assert.equal(listeners.size,0);
  }finally{globalThis.window=oldWindow;globalThis.document=oldDocument;}
});
