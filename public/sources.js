/** Source adapters use public player APIs; never extract credentials or proxy arbitrary URLs. */
export class SourceError extends Error { constructor(message, code = 'unsupported') { super(message); this.name = 'SourceError'; this.code = code; } }
const YT_ID = /^[\w-]{11}$/;
const HOST = (host, domain) => host === domain || host.endsWith(`.${domain}`);
export function resolveSource(input) {
  const raw = typeof input === 'string' ? input : input?.url;
  if (typeof raw !== 'string' || raw.length > 4096) throw new SourceError('Вставь ссылку на видео.', 'invalid');
  let u;
  try { u = new URL(raw.trim()); } catch { throw new SourceError('Нужна полная ссылка: https://…', 'invalid'); }
  if (!['https:', 'http:'].includes(u.protocol) || u.username || u.password) throw new SourceError('Поддерживаются только обычные HTTP/HTTPS-ссылки без пароля.', 'invalid');
  const h = u.hostname.toLowerCase();
  const base = { url: u.href, title: u.hostname, syncable: true };
  if (h === 'youtu.be' || HOST(h, 'youtube.com') || HOST(h, 'youtube-nocookie.com')) {
    const id = h === 'youtu.be' ? u.pathname.split('/')[1] : (u.searchParams.get('v') || u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/)?.[1]);
    if (!YT_ID.test(id || '')) throw new SourceError('Не удалось найти ролик YouTube в этой ссылке.', 'invalid');
    return { ...base, type: 'youtube', id, url: `https://www.youtube.com/watch?v=${id}`, title: 'YouTube' };
  }
  if (HOST(h, 'rutube.ru')) {
    const id = u.pathname.match(/^\/(?:video|shorts|play\/embed)\/(\w{32})(?:\/|$)/)?.[1];
    if (!id) throw new SourceError('Нужна ссылка на конкретное видео Rutube.', 'invalid');
    // Preserve unlisted access key. It stays in the private room, never in telemetry.
    const key = u.searchParams.get('p');
    return { ...base, type: 'rutube', id, url: `https://rutube.ru/play/embed/${id}/${key ? `?p=${encodeURIComponent(key)}` : ''}`, title: 'Rutube' };
  }
  if (['vk.com', 'vk.ru', 'vkvideo.ru', 'vkvideo.com'].some(d => HOST(h, d))) {
    const match = u.pathname.match(/(?:video|clip)(-?\d+)_(\d+)/) || u.searchParams.get('z')?.match(/^video(-?\d+)_(\d+)/);
    const oid = match?.[1] || u.searchParams.get('oid'), id = match?.[2] || u.searchParams.get('id');
    if (!/^-?\d+$/.test(oid || '') || !/^\d+$/.test(id || '')) throw new SourceError('Нужна полная ссылка VK Видео или кодовая ссылка video_ext.php.', 'invalid');
    const embed = new URL('https://vkvideo.ru/video_ext.php');
    embed.searchParams.set('oid', oid); embed.searchParams.set('id', id); embed.searchParams.set('js_api', '1');
    if (u.searchParams.get('hash')) embed.searchParams.set('hash', u.searchParams.get('hash'));
    return { ...base, type: 'vk', id: `${oid}_${id}`, url: embed.href, title: 'VK Видео' };
  }
  if (h === 'drive.google.com' || h === 'drive.usercontent.google.com') {
    const file = h === 'drive.google.com' && u.pathname.match(/^\/file\/d\/([A-Za-z0-9_-]+)(?:\/view)?\/?$/);
    const download = h === 'drive.google.com' && ['/uc','/open'].includes(u.pathname) || h === 'drive.usercontent.google.com' && u.pathname === '/download';
    const id = file?.[1] || (download ? u.searchParams.get('id') : null);
    if (u.protocol !== 'https:' || u.port || !/^[A-Za-z0-9_-]{20,128}$/.test(id || '') || u.searchParams.getAll('id').length > 1) throw new SourceError('Нужна HTTPS-ссылка на публичный видеофайл Google Drive. Превью, папки и приватные файлы не поддерживаются.', 'drive_access');
    return {...base,type:'drive',id,url:`https://drive.google.com/file/d/${id}/view`,title:'Google Drive'};
  }
  if (/\.m3u8$/i.test(u.pathname)) return { ...base, type: 'hls', title: u.pathname.split('/').pop() || 'HLS' };
  if (/\.(mp4|webm|ogg|ogv|m4v|mov)$/i.test(u.pathname) || HOST(h, 'googleusercontent.com')) return { ...base, type: 'direct', title: u.pathname.split('/').pop() || 'видео' };
  throw new SourceError('Этот сайт пока не подключён. Подойдут YouTube, Rutube, VK Видео или прямая ссылка MP4, WebM, HLS.', 'unsupported');
}

const sdkPromises = new Map();
function loadScript(url, ready) {
  if (ready()) return Promise.resolve();
  if (sdkPromises.has(url)) return sdkPromises.get(url);
  const p = new Promise((resolve, reject) => {
    const script = document.createElement('script'); script.src = url; script.async = true;
    const timer = setTimeout(() => { cleanup(); reject(new SourceError('Плеер не загрузился. Проверь доступность источника.', 'load_timeout')); }, 20000);
    const poll = setInterval(() => { if (ready()) { cleanup(); resolve(); } }, 50);
    function cleanup() { clearTimeout(timer); clearInterval(poll); }
    script.onerror = () => { cleanup(); reject(new SourceError('Не удалось загрузить плеер источника.', 'load_failed')); };
    document.head.append(script);
  });
  sdkPromises.set(url, p); p.catch(() => sdkPromises.delete(url)); return p;
}
const boundedTime = n => Number.isFinite(Number(n)) ? Math.max(0, Number(n)) : 0;
function frame(container, src) {
  const el = document.createElement('iframe'); el.src = src; el.title = 'видеоплеер';
  el.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; el.allowFullscreen = true;
  el.referrerPolicy = 'strict-origin-when-cross-origin'; el.style.cssText = 'width:100%;height:100%;border:0'; container.replaceChildren(el); return el;
}
export async function createPlayer(container, source, options = {}) {
  const canonical = resolveSource(source);
  if (canonical.type === 'youtube') return createYouTube(container, canonical, options);
  if (canonical.type === 'rutube') return createRutube(container, canonical, options);
  if (canonical.type === 'vk') return createVK(container, canonical, options);
  if (canonical.type === 'drive') return createDrive(container, canonical, options);
  return createNative(container, canonical, options);
}
async function createDrive(container,source,options) {
  const room=location.pathname.match(/^\/(?:r|room)\/([A-Za-z0-9_-]{24})\/?$/)?.[1];
  let token;try{token=sessionStorage.getItem('room-member:'+room);}catch{}
  if(!room||!token)throw new SourceError('Google Drive открывается только из подключённой комнаты.', 'drive_room');
  const response=await fetch(`/api/rooms/${room}/drive`,{method:'POST',headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw new SourceError('Не удалось получить доступ к публичному файлу Drive в этой комнате. Открой видео заново.', 'drive_access');
  const access=await response.json();
  const media=new URL(access.url,location.origin);
  if(media.origin!==location.origin||media.pathname!==`/api/rooms/${room}/drive/${source.id}`)throw new SourceError('Сервер вернул некорректный доступ Drive.', 'drive_access');
  return createNative(container,{...source,mediaUrl:media.href},options);
}
function reporter(options, get) { return state => options.onState?.({ state, ...get() }); }
function readiness(options) {
  let resolve, reject, settled = false;
  const ready = new Promise((r,j) => { resolve=r; reject=j; });
  ready.catch(() => {});
  const timer = setTimeout(() => fail(new SourceError('Источник не ответил. Попробуй открыть его отдельно и проверить доступ.', 'ready_timeout')), 25000);
  const done = () => { if (!settled) { settled=true; clearTimeout(timer); resolve(); queueMicrotask(() => options.onReady?.()); } };
  const fail = error => { if (!settled) { settled=true; clearTimeout(timer); reject(error); } options.onError?.(error); };
  const cancel = () => { if (!settled) { settled=true; clearTimeout(timer); reject(new SourceError('Плеер закрыт.', 'destroyed')); } };
  return { ready, done, fail, cancel };
}
async function createNative(container, source, options) {
  const drive=source.type==='drive';
  const video = document.createElement('video');
  video.playsInline = true; video.controls = false; video.preload = drive ? 'auto' : 'metadata';
  video.style.cssText = 'width:100%;height:100%;object-fit:contain'; container.replaceChildren(video);
  const r = readiness(options), get = () => ({position: boundedTime(video.currentTime),duration: boundedTime(video.duration)});
  const emit = reporter(options,get), cleanup=[];
  const listen=(name,fn)=>{video.addEventListener(name,fn);cleanup.push(()=>video.removeEventListener(name,fn));};
  listen('loadedmetadata',r.done); listen('canplay',r.done);
  for(const [event,state] of [['playing','playing'],['pause','paused'],['ended','ended'],['waiting','buffering'],['seeking','seeking']]) listen(event,()=>emit(state));
  listen('seeked',()=>emit(video.ended?'ended':'seeked'));
  listen('error',()=>{
    const code=video.error?.code;
    const [message,reason]=code===2 ? ['Сеть прервала загрузку видео. Проверь доступность ссылки.','media_network']
      : code===3 ? ['Браузер не смог декодировать видео. Проверь кодек и целостность файла.','media_decode']
      : drive ? ['Google Drive не отдал воспроизводимый файл. Проверь публичный доступ на скачивание, квоту и размер до 64 МиБ; открой видео заново. Превью и страницу входа плеер не воспроизводит.','drive_access']
      : ['Не удалось открыть файл. Проверь доступ, формат и срок действия ссылки.','media_error'];
    r.fail(new SourceError(message,reason));
  });
  let hls;
  if(source.type==='hls' && !video.canPlayType('application/vnd.apple.mpegurl')) {
    try { await loadScript('/vendor/hls.js',()=>!!window.Hls); if(!window.Hls.isSupported()) throw new SourceError('Этот браузер не поддерживает HLS.', 'unsupported'); hls=new window.Hls(); hls.on(window.Hls.Events.ERROR,(_,data)=>{if(data.fatal) r.fail(new SourceError('Ошибка загрузки HLS-потока.', 'hls_error'));}); hls.loadSource(source.url); hls.attachMedia(video); }
    catch(e){r.fail(e); throw e;}
  } else video.src=source.mediaUrl||source.url;
  return {ready:r.ready,element:video,source,play:async()=>{try{await video.play();}catch(e){if(e?.name==='NotAllowedError')options.onBlocked?.(e);throw e;}},pause:()=>video.pause(),seek:t=>{video.currentTime=boundedTime(t);},getCurrentTime:()=>get().position,getDuration:()=>get().duration,isPlaying:()=>!video.paused&&!video.ended,setMuted:value=>{video.muted=!!value;},setVolume:v=>{video.volume=Math.min(1,Math.max(0,v));},destroy:()=>{r.cancel();cleanup.forEach(f=>f());hls?.destroy();video.pause();video.removeAttribute('src');video.load();video.remove();}};
}
async function createYouTube(container,source,options) {
  await loadScript('https://www.youtube.com/iframe_api',()=>!!window.YT?.Player);
  const mount=document.createElement('div'); container.replaceChildren(mount);
  const r=readiness(options); let player;
  const get=()=>({position:boundedTime(player?.getCurrentTime?.()),duration:boundedTime(player?.getDuration?.())});
  const emit=reporter(options,get);
  player=new window.YT.Player(mount,{videoId:source.id,width:'100%',height:'100%',playerVars:{playsinline:1,controls:0,origin:location.origin},events:{onReady:r.done,onStateChange:e=>{const s={0:'ended',1:'playing',2:'paused',3:'buffering',5:'paused'}[e.data];if(s)emit(s);},onError:e=>r.fail(new SourceError(e.data===153?'YouTube не получил Referer или идентификацию приложения (код 153). Открой комнату по HTTP/HTTPS и проверь политику Referer.':`YouTube не открыл видео (код ${e.data}). Возможно, автор запретил встраивание или ролик недоступен.`, 'youtube_error')),onAutoplayBlocked:()=>options.onBlocked?.()}});
  return {ready:r.ready,source,play:()=>player.playVideo(),pause:()=>player.pauseVideo(),seek:t=>player.seekTo(boundedTime(t),true),getCurrentTime:()=>get().position,getDuration:()=>get().duration,isPlaying:()=>player.getPlayerState()===1,setMuted:value=>value?player.mute():player.unMute(),setVolume:v=>player.setVolume(Math.min(100,Math.max(0,v*100))),destroy:()=>{r.cancel();player.destroy();}};
}
function createRutube(container,source,options) {
  const iframe=frame(container,source.url); const r=readiness(options); let position=0,duration=0,playing=false,inAd=false;
  const emit=reporter(options,()=>({position,duration}));
  const send=(type,data={})=>iframe.contentWindow?.postMessage(JSON.stringify({type,data}),'https://rutube.ru');
  const listener=e=>{
    if(e.source!==iframe.contentWindow || e.origin!=='https://rutube.ru')return;
    let m=e.data;try{if(typeof m==='string')m=JSON.parse(m);}catch{return;}
    if(!m||typeof m!=='object')return; const d=m.data||{};
    if(m.type==='player:ready')r.done();
    if(m.type==='player:currentTime'&&!inAd)position=boundedTime(d.time);
    if(m.type==='player:durationChange')duration=boundedTime(d.duration);
    if(m.type==='player:changeState'&&!inAd){playing=d.state==='playing';emit(d.state==='stopped'?'ended':d.state);}
    if(m.type==='player:adStart'){inAd=true;emit('buffering');}
    if(m.type==='player:rollState'){const wasInAd=inAd;inAd=d.state!=='complete';if(inAd)emit('buffering');else if(wasInAd)options.onResync?.();}
    if(m.type==='player:adEnd'&&inAd){inAd=false;options.onResync?.();}
    if(m.type==='player:error')r.fail(new SourceError(`Rutube: ${String(d.text||'не удалось открыть ролик')}`, 'rutube_error'));
  };
  window.addEventListener('message',listener);
  return {ready:r.ready,source,element:iframe,play:()=>send('player:play'),pause:()=>send('player:pause'),seek:t=>send('player:setCurrentTime',{time:boundedTime(t)}),getCurrentTime:()=>position,getDuration:()=>duration,isPlaying:()=>playing&&!inAd,setMuted:value=>send(value?'player:mute':'player:unMute'),setVolume:v=>send('player:setVolume',{volume:Math.min(1,Math.max(0,v))}),destroy:()=>{r.cancel();window.removeEventListener('message',listener);iframe.remove();}};
}
async function createVK(container,source,options) {
  await loadScript('https://vkvideo.ru/js/api/videoplayer.js',()=>!!window.VK?.VideoPlayer);
  const iframe=frame(container,source.url); const r=readiness(options); let player,playing=false,inAd=false;
  const get=()=>({position:boundedTime(player?.getCurrentTime()),duration:boundedTime(player?.getDuration())});
  const emit=reporter(options,get);
  const initialize=()=>{
    if(player)return; player=window.VK.VideoPlayer(iframe);
    player.on('inited',r.done);
    for(const [event,state] of [['started','playing'],['resumed','playing'],['paused','paused'],['ended','ended'],['seeked','seeked']])player.on(event,()=>{if(state!=='seeked')playing=state==='playing';if(!inAd)emit(state);});
    player.on('adStarted',()=>{inAd=true;emit('buffering');});player.on('adCompleted',()=>{inAd=false;options.onResync?.();});
    player.on('autoplaySoundProhibited',()=>options.onBlocked?.());
    player.on('error',()=>r.fail(new SourceError(`VK Видео не открыл ролик (код ${player.getErrorCode()}). Проверь доступ и разрешение на встраивание.`, 'vk_error')));
  };
  iframe.addEventListener('load',initialize,{once:true});
  return {ready:r.ready,source,element:iframe,play:()=>player?.play(),pause:()=>player?.pause(),seek:t=>player?.seek(boundedTime(t)),getCurrentTime:()=>get().position,getDuration:()=>get().duration,isPlaying:()=>playing&&!inAd,setMuted:value=>value?player?.mute():player?.unmute(),setVolume:v=>player?.setVolume(Math.min(1,Math.max(0,v))),destroy:()=>{r.cancel();iframe.removeEventListener('load',initialize);player?.destroy();iframe.remove();}};
}
