import {useEffect,useState,useSyncExternalStore} from 'react';
import {ArrowDown,ArrowUpRight,Globe,Lock,UsersRound,Video} from 'lucide-react';
import {AsciiSkeleton} from 'ascii-reveal';
import {T,useLanguage} from './locale';
import {Badge} from './knowns/registry/knowns/ui/knowns/badge';
import {Button,buttonClass} from './knowns/registry/knowns/ui/knowns/button';
import {Card,CardHeader,CardTitle,CardContent} from './knowns/registry/knowns/ui/knowns/card';
import {Empty} from './knowns/registry/knowns/ui/knowns/empty';
import {Input} from './knowns/registry/knowns/ui/knowns/input';
import {SegmentedControl} from './knowns/registry/knowns/ui/knowns/segmented-control';
import {Tooltip} from './knowns/registry/knowns/ui/knowns/tooltip';

type Room={id:string;title:string;participants:number;source:{type:string;title:string;thumbnailUrl:string|null}|null};
type Discovery={status:'loading'|'ready'|'unavailable';onlineUsers:number|null;publicRooms:Room[]};
let snapshot:Discovery={status:'loading',onlineUsers:null,publicRooms:[]};
const listeners=new Set<()=>void>();let stream:EventSource|null=null;
const publish=(value:Discovery)=>{snapshot=value;listeners.forEach(fn=>fn());};
function subscribe(fn:()=>void){
 listeners.add(fn);
 if(!stream){
  stream=new EventSource('/api/discovery/events');
  stream.addEventListener('discovery',event=>{
   try{const data=JSON.parse((event as MessageEvent).data);if(!Number.isSafeInteger(data.onlineUsers)||data.onlineUsers<0||!Array.isArray(data.publicRooms))return;
    publish({status:'ready',onlineUsers:data.onlineUsers,publicRooms:data.publicRooms.filter((r:Room)=>/^[A-Za-z0-9_-]{24}$/.test(r.id)&&Number.isSafeInteger(r.participants)&&r.participants>0)});
   }catch{/* Keep the last valid snapshot until the next server event. */}
  });
  stream.onerror=()=>publish({status:'unavailable',onlineUsers:null,publicRooms:[]});
 }
 return()=>{listeners.delete(fn);if(!listeners.size){stream?.close();stream=null;}};
}
const useDiscovery=()=>useSyncExternalStore(subscribe,()=>snapshot);
export const getDiscoverySnapshot=()=>snapshot;
const labels={ru:{online:'Сейчас онлайн',rooms:'Публичные комнаты',open:'Войти',retry:'Повторить',count:'Участников'},en:{online:'Online now',rooms:'Public rooms',open:'Join',retry:'Retry',count:'Participants'},zh:{online:'当前在线',rooms:'公开房间',open:'加入',retry:'重试',count:'参与人数'}};
function useLabels(){const language=useLanguage();return labels[language as keyof typeof labels]||labels.ru;}
function retry(){stream?.close();stream=null;publish({status:'loading',onlineUsers:null,publicRooms:[]});const noop=()=>{};const off=subscribe(noop);off();}
export function DiscoverySummary(){
 const data=useDiscovery(),copy=useLabels();
 return <div className="discovery-summary">
  <div className="summary-badges" aria-live="polite">
   {data.status==='loading'?<span className="summary-loading"><AsciiSkeleton variant="dither" lines={1} widths={[210]}/></span>:data.status==='ready'?<>
    <Tooltip content={<T ru="Уникальные браузерные сессии, открытые сейчас" en="Unique browser sessions currently connected" zh="当前连接的独立浏览器会话"/>}><Badge id="onlineSummary" size="lg" variant="outline" tone="success" dot>{data.onlineUsers} · {copy.online}</Badge></Tooltip>
    <Badge id="publicRoomsSummary" size="lg" variant="outline" icon={<Globe/>}>{data.publicRooms.length} · {copy.rooms}</Badge>
   </>:<Badge size="lg" variant="outline"><T ru="Онлайн временно недоступен" en="Online count unavailable" zh="在线人数暂不可用"/></Badge>}
  </div>
  <a className={buttonClass('ghost','md',false,'browse-rooms')} href="#publicRooms"><span>{copy.rooms}</span><ArrowDown aria-hidden="true"/></a>
 </div>;
}
function RoomTile({room}:{room:Room}){
 const copy=useLabels(),[failed,setFailed]=useState(false);
 // Only server-approved, canonical YouTube thumbnails are displayed.
 const thumbnail=room.source?.thumbnailUrl;
 const safeThumbnail=thumbnail&&/^https:\/\/(?:i\.ytimg\.com|img\.youtube\.com)\//.test(thumbnail)?thumbnail:null;
 return <Card className="public-room-tile" data-room-id={room.id}>
  <a className="room-tile-link" href={'/r/'+room.id} aria-label={copy.open+': '+(room.title||copy.rooms)}>
   <div className="room-preview">{safeThumbnail&&!failed?<img src={safeThumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<Video aria-hidden="true"/>}
    <Badge size="lg" variant="overlay" icon={<UsersRound/>} aria-label={copy.count+': '+room.participants}>{room.participants}</Badge>
   </div>
   <CardHeader><CardTitle>{room.title||<T ru="Комната без названия" en="Untitled room" zh="未命名房间"/>}</CardTitle></CardHeader>
   <CardContent className="room-tile-meta"><span className="room-provider">{room.source?.title||<T ru="Выбирают видео" en="Choosing a video" zh="正在选择视频"/>}</span><span className="tile-join">{copy.open}<ArrowUpRight aria-hidden="true"/></span></CardContent>
  </a>
 </Card>;
}
export function PublicRoomDirectory(){
 const data=useDiscovery(),copy=useLabels();
 return <section id="publicRooms" className="room-directory" aria-labelledby="publicRoomsTitle">
  <div className="directory-heading"><h2 id="publicRoomsTitle">{copy.rooms}</h2>{data.status==='ready'&&<Badge size="lg" variant="outline">{data.publicRooms.length}</Badge>}</div>
  {data.status==='loading'?<div className="directory-skeleton" role="status" aria-label={copy.rooms}><AsciiSkeleton variant="dither" width="100%" height={180} rows={12}/></div>:data.status==='unavailable'?<Empty icon={<Globe/>} title={<T ru="Не удалось загрузить комнаты" en="Couldn't load rooms" zh="无法加载房间"/>} description={<T ru="Проверь соединение или попробуй ещё раз." en="Check your connection or try again." zh="请检查网络连接或重试。"/>} actions={<Button variant="secondary" onClick={retry}>{copy.retry}</Button>}/>:data.publicRooms.length?<div className="public-room-grid">{data.publicRooms.map(room=><RoomTile key={room.id} room={room}/>)}</div>:<Empty icon={<Globe/>} title={<T ru="Публичных комнат пока нет" en="No public rooms yet" zh="暂无公开房间"/>} description={<T ru="Создай комнату и открой её для всех." en="Create a room and make it public." zh="创建房间并设为公开。"/>} actions={<Button variant="secondary" onClick={()=>document.getElementById('quickStart')?.showModal()}><T ru="Создать комнату" en="Create a room" zh="创建房间"/></Button>}/>}
 </section>;
}
function VisibilityChoice({value,onChange,disabled=false}:{value:string;onChange:(v:string)=>void;disabled?:boolean}){
 return <SegmentedControl className="visibility-options" value={value} onValueChange={onChange} disabled={disabled} aria-label={useLabels().rooms} options={[
  {value:'private',label:<T ru="Приватная" en="Private" zh="私密"/>,icon:<Lock/>},
  {value:'public',label:<T ru="Публичная" en="Public" zh="公开"/>,icon:<Globe/>}
 ]}/>;
}
export function RoomCreationOptions(){
 const [visibility,setVisibility]=useState('private'),[busy,setBusy]=useState(false);
 useEffect(()=>{const change=(e:any)=>setBusy(e.detail);window.addEventListener('wwatcher:launch',change);return()=>window.removeEventListener('wwatcher:launch',change);},[]);
 return <div className="room-creation-options">
  <input id="newRoomVisibility" type="hidden" value={visibility}/>
  <VisibilityChoice value={visibility} onChange={setVisibility} disabled={busy}/>
  <p className="visibility-hint">{visibility==='public'?<T ru="Комната появится в публичном списке." en="Your room will appear in the public list." zh="房间将显示在公开列表中。"/>:<T ru="Вход только по ссылке-приглашению." en="Only people with your invitation link can join." zh="仅持邀请链接的人可加入。"/>}</p>
  <div hidden={visibility!=='public'}><label htmlFor="newRoomTitle"><T ru="Название комнаты" en="Room name" zh="房间名称"/></label><Input id="newRoomTitle" maxLength={64} disabled={busy} autoComplete="off"/></div>
 </div>;
}
type Meta={visibility:'private'|'public';title:string;isHost:boolean;connected:boolean;version:number};
export function RoomVisibilitySettings(){
 const [meta,setMeta]=useState<Meta>({visibility:'private',title:'',isHost:false,connected:false,version:-1}),[draft,setDraft]=useState(''),[choice,setChoice]=useState('private'),[pending,setPending]=useState(false),[failed,setFailed]=useState(false);
 useEffect(()=>{const sync=(e:any)=>{setMeta(e.detail);setChoice(e.detail.visibility);setDraft(e.detail.title||'');setPending(false);setFailed(false);};window.addEventListener('wwatcher:room-meta',sync);return()=>window.removeEventListener('wwatcher:room-meta',sync);},[]);
 useEffect(()=>{if(!pending)return;const timer=setTimeout(()=>{setPending(false);setFailed(true);},6000);return()=>clearTimeout(timer);},[pending]);
 const dirty=choice!==meta.visibility||draft!==meta.title;
 return <section className="room-visibility-setting" aria-labelledby="roomVisibilityTitle">
  <h2 id="roomVisibilityTitle"><T ru="Доступ к комнате" en="Room access" zh="房间访问权限"/></h2>
  <VisibilityChoice value={choice} onChange={setChoice} disabled={!meta.isHost||!meta.connected||pending}/>
  <p className="visibility-hint">{choice==='public'?<T ru="Видна в публичном списке. Присоединиться может любой." en="Listed publicly. Anyone can join." zh="显示在公开列表中，所有人均可加入。"/>:<T ru="Вход только по ссылке-приглашению." en="Only people with your invitation link can join." zh="仅持邀请链接的人可加入。"/>}</p>
  {(choice==='public'||meta.title)&&<div className="setting"><label htmlFor="roomTitleInput"><T ru="Название комнаты" en="Room name" zh="房间名称"/></label><Input id="roomTitleInput" value={draft} onChange={e=>setDraft(e.target.value)} maxLength={64} disabled={!meta.isHost||!meta.connected||pending}/></div>}
  {meta.isHost?<Button id="saveRoomVisibility" variant="secondary" loading={pending} disabled={!dirty||!meta.connected} onClick={()=>{setPending(true);setFailed(false);window.dispatchEvent(new CustomEvent('wwatcher:room-meta-change',{detail:{visibility:choice,title:draft}}));}}><T ru="Сохранить" en="Save" zh="保存"/></Button>:<p className="visibility-hint"><T ru="Доступ меняет ведущий комнаты." en="Only the host can change room access." zh="仅主持人可更改房间权限。"/></p>}
  {failed&&<p role="alert" className="visibility-hint"><T ru="Изменения не подтверждены. Попробуй ещё раз." en="Changes weren't confirmed. Try again." zh="更改未确认，请重试。"/></p>}
 </section>;
}
