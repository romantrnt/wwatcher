import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto';

const labels={youtube:'YouTube',rutube:'Rutube',vk:'VK Видео',drive:'Google Drive',direct:'Видео',hls:'HLS'};
export const roomTitle=value=>typeof value==='string'?value.trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,80):'';
export function publicSource(source){
  if(!source)return null;
  let thumbnailUrl=null;
  // Derive only from the validated canonical URL, never user-supplied source.id/title.
  if(source.type==='youtube')try{const u=new URL(source.url),video=u.hostname==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v')||u.pathname.match(/^\/embed\/([\w-]{11})$/)?.[1];if(/^[\w-]{11}$/.test(video||''))thumbnailUrl=`https://i.ytimg.com/vi/${video}/hqdefault.jpg`;}catch{}
  return {type:source.type,title:labels[source.type]||'Видео',thumbnailUrl};
}
export function createDiscovery({rooms,participants,maxStreams=1000}){
  const secret=randomBytes(32),connections=new Map(),streams=new Set();let pending,closed=false;
  const sign=value=>createHmac('sha256',secret).update(value).digest('base64url');
  function identity(req,res){
    const raw=/(?:^|;\s*)wwatcher_presence=([A-Za-z0-9_-]{24}\.[A-Za-z0-9_-]{43})(?:;|$)/.exec(req.headers.cookie||'')?.[1];
    if(raw){const [key,sig]=raw.split('.');if(timingSafeEqual(Buffer.from(sig),Buffer.from(sign(key))))return key;}
    if(!res)return null;
    const key=randomBytes(18).toString('base64url');
    res.setHeader('Set-Cookie',`wwatcher_presence=${key}.${sign(key)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${req.socket.encrypted||req.headers['x-forwarded-proto']==='https'?'; Secure':''}`);return key;
  }
  function snapshot(){
    const live=[...connections.values()].filter(c=>c.open());
    return {onlineUsers:new Set(live.map(c=>c.identity)).size,onlineConnections:live.length,publicRooms:[...rooms.values()].filter(r=>r.state.visibility==='public'&&participants(r).length>0).map(r=>({id:r.id,title:r.state.title||'Совместный просмотр',participants:participants(r).length,source:publicSource(r.state.source)}))};
  }
  function update(){if(closed)return;if(!pending)pending=setTimeout(()=>{pending=null;const data=`event: discovery\ndata: ${JSON.stringify(snapshot())}\n\n`;for(const res of streams)if(!res.destroyed&&!res.writableEnded){if(res.writableLength>256*1024)res.destroy();else res.write(data);}},25);}
  function track(key,user,open){connections.set(key,{identity:user,open});update();return ()=>{connections.delete(key);update();};}
  function subscribe(req,res,user){
    if(streams.size>=maxStreams)return false;
    res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-store','X-Accel-Buffering':'no'});streams.add(res);
    const release=track(res,user,()=>!res.destroyed&&!res.writableEnded);
    res.write(`event: discovery\ndata: ${JSON.stringify(snapshot())}\n\n`);
    res.on('close',()=>{streams.delete(res);release();});return true;
  }
  const heartbeat=setInterval(()=>{for(const res of streams)if(!res.destroyed&&!res.writableEnded)res.write(': keepalive\n\n');update();},15000);heartbeat.unref();
  return {identity,snapshot,update,track,subscribe,close(){closed=true;clearInterval(heartbeat);clearTimeout(pending);pending=null;for(const res of streams)res.end();streams.clear();connections.clear();}};
}
