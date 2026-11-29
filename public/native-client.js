import schema from '../native/room-client-v1.schema.json' with {type:'json'};
import {matchesSchema} from './native-validation.js';
const text=(value,max=128)=>String(value??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').slice(0,max);
const status=value=>text(value,500).replace(/https?:\/\/[^\s]+/gi,'[link]');
const number=(value,max=31536000)=>Number.isFinite(Number(value))?Math.max(0,Math.min(max,Number(value))):0;
const integer=(value,max=2147483647)=>Math.trunc(number(value,max));
const list=(value,max)=>Array.isArray(value)?value.slice(0,max):[];
const provider=source=>['youtube','rutube','vk','drive','hls','direct'].includes(source?.type||source?.provider)?source.type||source.provider:'direct';
/** Pick display fields explicitly; raw backend/source/identity/RTC objects never cross this boundary. */
export function nativeSnapshot(raw){
 const s=raw.state||{},p=raw.preferences||{},self=raw.localId,host=raw.hostId,online=raw.connected===true,isHost=Boolean(self&&self===host),control=raw.canControl===true;
 const id=/^[A-Za-z0-9_-]{24}$/.test(raw.roomId||'')?raw.roomId:null;
 const vkNotice=s.source&&provider(s.source)==='vk'?({ru:'VK может работать нестабильно; синхронизация не гарантируется.',en:'VK may be unreliable; synchronized playback is not guaranteed.',zh:'VK可能无法正常播放，也可能无法同步。'}[p.language]||'VK may be unreliable; synchronized playback is not guaranteed.'):'';
 return {version:1,attached:false,revision:0,route:['home','gate','room','invalid'].includes(raw.route)?raw.route:'invalid',
  room:{id,title:text(s.title),invitePath:id?'/r/'+id:'',visibility:s.visibility==='public'?'public':'private',isHost,canControl:control,hostOnly:s.hostOnly===true,autoplay:s.autoplay!==false},
  connection:{connected:online,status:status(raw.connectionStatus)},gate:{ready:raw.gateReady===true,error:status(raw.gateError)},
  source:s.source?{provider:provider(s.source),title:status(s.source.title||({youtube:'YouTube',rutube:'Rutube',vk:'VK Video',drive:'Google Drive',hls:'HLS'}[s.source.type]||'Video')).slice(0,128)}:null,
  sourceVersion:Number.isSafeInteger(s.sourceVersion)?Math.max(-1,Math.min(2147483647,s.sourceVersion)):-1,
  transport:{position:number(raw.position),duration:number(raw.duration),playing:s.playing===true,ready:raw.ready===true,blocked:raw.blocked===true,loading:raw.loading===true,status:status(raw.playbackStatus)||vkNotice,stageTitle:status(raw.stageTitle),stageHint:status([vkNotice,raw.stageHint].filter(Boolean).join(' '))},
  queue:list(s.queue,20).map(item=>({id:text(item.id,80),title:status(item.source?.title||item.title||'Video').slice(0,128),provider:provider(item.source),canRemove:isHost||(control&&item.addedBy===self)})),
  messages:list(raw.messages,80).map(m=>({id:text(m.id,80),name:text(m.name),text:text(m.text,500),self:m.senderId===self,at:number(m.at,9007199254740991)})),
  members:list(raw.participants,64).map(m=>{const mix=raw.mix?.(m.id)||{};return{id:text(m.id,80),name:text(m.name),self:m.id===self,host:m.id===host,gain:Number.isFinite(mix.gain)?Math.max(0,Math.min(1,mix.gain)):1,muted:mix.muted===true};}),
  voice:{enabled:raw.voiceEnabled===true,status:status(raw.voiceStatus)},
  preferences:{language:['ru','en','zh'].includes(p.language)?p.language:'ru',theme:raw.theme==='light'?'light':'dark',nickname:text(p.nickname,32),volume:number(p.volume,100),voiceVolume:number(p.voiceVolume,100),muted:p.muted===true},
  discovery:{status:['loading','ready','unavailable'].includes(raw.discovery?.status)?raw.discovery.status:'loading',onlineUsers:Number.isSafeInteger(raw.discovery?.onlineUsers)&&raw.discovery.onlineUsers>=0?Math.min(2147483647,raw.discovery.onlineUsers):null,rooms:list(raw.discovery?.publicRooms,100).filter(r=>/^[A-Za-z0-9_-]{24}$/.test(r.id||'')&&Number.isSafeInteger(r.participants)&&r.participants>0).map(r=>({id:r.id,title:text(r.title),participants:Math.min(64,r.participants),provider:provider(r.source)}))},
  errors:{room:status(raw.roomError),source:status(raw.sourceError),home:status(raw.homeError)},busy:raw.busy===true};
}
const types=new Set(schema.$defs.request.oneOf.map(r=>r.properties.type.const));
const versioned=new Set(['source','queueAdd','queuePlay','queueRemove','queueNext','playPause','seek','unlock','retry','resync']);
export function createNativeClient(host){
 let attached=false,revision=0,last='';
 const reply=(request,ok,code='OK',message='',pending=false)=>({version:1,requestId:/^[A-Za-z0-9_-]{1,64}$/.test(request?.requestId||'')?request.requestId:'',ok,code,message:status(message),pending});
 const api={
  attach(){if(!attached){host.attach();attached=true;}return{version:1,attached:true};},
  dispose(){if(attached){host.dispose();attached=false;}last='';return{version:1,attached:false};},
  snapshot(){const value=nativeSnapshot(host.read());value.attached=attached;const key=JSON.stringify(value);if(key!==last){revision=(revision+1)%2147483647;last=key;}value.revision=revision;if(!matchesSchema(schema.$defs.snapshot,value,schema))throw new Error('Invalid native display snapshot');return value;},
  command(request){
   if(!attached)return reply(request,false,'NOT_ATTACHED');
   if(!types.has(request?.type))return reply(request,false,'UNSUPPORTED');
   try{if(JSON.stringify(request).length>8192||!matchesSchema(schema.$defs.request,request,schema))return reply(request,false,'INVALID_REQUEST');}catch{return reply(request,false,'INVALID_REQUEST');}
   const current=api.snapshot();
   if(versioned.has(request.type)&&request.sourceVersion!==current.sourceVersion)return reply(request,false,'STALE_SOURCE');
   try{const result=host.execute(request,current)||{};return reply(request,true,'OK','',result.pending===true);}
   catch(error){const code=['INVALID_REQUEST','UNSUPPORTED','OFFLINE','FORBIDDEN','NOT_READY','INVALID_SOURCE','INVALID_INVITE','NOT_FOUND','ACTION_FAILED'].includes(error?.code)?error.code:'ACTION_FAILED';return reply(request,false,code,error?.message);}
  }
 };
 return Object.freeze(api);
}
export function installNativeClient(host){
 const api=createNativeClient(host);Object.defineProperty(globalThis,'wwatcherClient',{value:api,configurable:true});return api;
}
