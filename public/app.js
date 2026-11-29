import {installNativeClient} from './native-client.js';
import nativeEngineCSS from './native-engine.css';
import {createRoomIdentity} from './room-identity.js?v=identity-1';
import { invitationPath } from './invite.js';
import { normalizePeerMix } from './voice-mix.js';
import { resolveSource, createPlayer } from './sources.js?v=playback-2';
import { roomPosition, correction } from './sync.js';
import { createVoice } from './voice.js?v=playback-2';
import { initSettings } from './settings.js?v=web7';
const $ = id => document.getElementById(id);
const inviteRoute = location.pathname.match(/^\/(?:room|r)\/([A-Za-z0-9_-]{0,80})\/?$/);
const roomId = inviteRoute?.[1].length===24 ? inviteRoute[1] : null;
const tokenKey = id => 'room-member:' + id;
const identity=roomId?await createRoomIdentity(roomId):null;
const get = key => { if(identity&&key===tokenKey(roomId))return identity.token;try { return sessionStorage.getItem(key); } catch { return null; } };
const put = (key,value) => { if(identity&&key===tokenKey(roomId)){value==null?identity.forget():identity.remember(value);return;}try { value == null ? sessionStorage.removeItem(key) : sessionStorage.setItem(key,value); } catch {} };
const localized = new Map();
function label(id, str){localized.set(id,str);const node=$(id),target=node.tagName==='BUTTON'?node.querySelector(':scope > span.relative')||node:node;target.textContent=settings.t(str);}
const settings=initSettings(next=>{
  if(lastNickname!==next.nickname){lastNickname=next.nickname;send({type:'rename',name:lastNickname});}
  for(const [id,str] of localized) label(id,str);
  refreshKit(); controls(); applyMute();voice.setVolume(next.voiceVolume/100);renderQueue(true);renderPeople();
  for(const name of document.querySelectorAll('[data-name-label]')) name.textContent=settings.t(name.dataset.nameLabel);
});
const tr = value => settings.t(value);
const msg = (id, str = '') => { label(id,str); $(id).hidden = !str; };
label('presence','подключение…');
label('roomOnline','подключение…');
label('voice','микрофон выкл');
function stage(title,hint='', unlock=false, overlay=false) {
  msg('stageTitle',title==='добавь видео'?'Видео ещё нет':title); msg('stageHint',hint);
  window.dispatchEvent(new CustomEvent('wwatcher:stage',{detail:{loading:title==='загружаем видео'}}));
  $('unlock').hidden=!unlock;
  $('pickSource').hidden=title!=='добавь видео';
  $('sourceRecovery').hidden=title!=='видео не открылось' || !state?.source;
  if(!$('sourceRecovery').hidden) $('openOriginal').href=state.source.url;
  $('placeholder').hidden=!title;
  $('placeholder').classList.toggle('overlay',overlay);
}
function checkedSource(input) {
  const s=resolveSource(input);
  if (!s.syncable) throw new Error(s.reason || 'Эту ссылку нельзя синхронизировать.');
  return {type:s.type,url:s.url,...(s.id ? {id:s.id} : {}), ...(s.title ? {title:s.title} : {})};
}
$('hostChoice').addEventListener('click',()=>void createRoom());
$('guestBack').addEventListener('click',()=>$('guestEntry').close());
$('joinUrl').addEventListener('input',()=>msg('joinError'));
$('joinForm').addEventListener('submit',e=>{
  e.preventDefault();
  const path=invitationPath($('joinUrl').value,location.origin);
  if(path)location.assign(path);
  else {msg('joinError','Нужна ссылка на комнату этого сервера.');$('joinUrl').focus();}
});
let launching=false, openingCopy='idle';
function refreshKit(){
  window.dispatchEvent(new CustomEvent('wwatcher:action',{detail:{kind:'create',state:launching?'working':'idle'}}));
  window.dispatchEvent(new CustomEvent('wwatcher:action',{detail:{kind:'copy',state:openingCopy}}));
}
function setLaunchBusy(busy){
  launching=busy;
  window.dispatchEvent(new CustomEvent('wwatcher:launch',{detail:busy}));
  $('home').dataset.launch=busy?'working':'idle';
  $('homeChoice').setAttribute('aria-busy',String(busy));
  refreshKit();
}
async function createRoom(initialSource=null, nativeOptions=null){
  if(launching)return;
  msg('homeError');
  setLaunchBusy(true);
  try{
    const res=await fetch('/api/rooms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({visibility:nativeOptions?.visibility??($('newRoomVisibility').value==='public'?'public':'private'),title:nativeOptions?.title??$('newRoomTitle').value.trim()}),signal:AbortSignal.timeout(10000)});
    if(!res.ok)throw new Error('Не удалось создать комнату. Попробуй ещё раз.');
    const created=await res.json();
    put(tokenKey(created.roomId),created.memberToken);
    if(initialSource)put('initial-source:'+created.roomId,JSON.stringify(initialSource));
    location.assign(created.roomUrl);
  }catch(err){
    msg('homeError',err.name==='TimeoutError'?'Не удалось создать комнату. Попробуй ещё раз.':err.message);
    setLaunchBusy(false);
  }
}
window.addEventListener('wwatcher:start',e=>{
  msg('homeError');const text=String(e.detail||'').trim();
  const path=invitationPath(text,location.origin);if(path){location.assign(path);return;}
  try{void createRoom(checkedSource(text));}catch(err){msg('homeError',err.message);window.dispatchEvent(new CustomEvent('wwatcher:launch',{detail:false}));}
});
window.addEventListener('pageshow',e=>{if(e.persisted)setLaunchBusy(false);});
let lastTurnRefresh=0, playInitialUrl=null;
let ws,state,player,playerReady=false,playerState='',localId,hostId,participants=[],clock=0,rtt=Infinity,retry=0,retryTimer,pingTimer,loadSeq=0,loadedVersion=-1,readyBlocked=false,lastApply=0,dragging=false, endedVersion=-1,endedTimer=0,roomGone=false;
const clockNow=()=>Date.now()+clock;
const send = data => { if(ws?.readyState!==WebSocket.OPEN)return false; ws.send(JSON.stringify(data)); return true; };
let lastNickname=settings.value.nickname, queueDrawKey='';
const voice=createVoice(send,(text,on)=>{
  msg('voiceStatus',text); label('voice',on?'микрофон вкл':'микрофон выкл'); $('voice').setAttribute('aria-pressed',String(on));
});
voice.setVolume(settings.value.voiceVolume/100);
function applyMute(){
  const {muted,volume}=settings.value;
  $('mute').setAttribute('aria-pressed',String(muted));
  $('mute').setAttribute('aria-label',tr(muted?'Включить звук видео':'Выключить звук видео'));
  try{player?.setVolume?.(player?.setMuted ? volume/100 : muted?0:volume/100);player?.setMuted?.(muted);}catch{}
}
const canControl=()=>!state?.hostOnly || localId===hostId;
let roomMetaKey='';
function roomMeta(){
  const key=JSON.stringify([state?.visibility,state?.title,localId===hostId,ws?.readyState===WebSocket.OPEN]);
  if(key===roomMetaKey)return;roomMetaKey=key;
  window.dispatchEvent(new CustomEvent('wwatcher:room-meta',{detail:{visibility:state?.visibility==='public'?'public':'private',title:state?.title||'',isHost:localId===hostId,connected:ws?.readyState===WebSocket.OPEN,version:state?.version??-1}}));
}
window.addEventListener('wwatcher:room-meta-change',event=>{
  if(localId===hostId && ws?.readyState===WebSocket.OPEN)send({type:'room-visibility',visibility:event.detail.visibility,title:event.detail.title});
});
function controls(){
  const enabled=Boolean(canControl() && playerReady && state?.source && ws?.readyState===WebSocket.OPEN);
  $('sourceForm').querySelectorAll('button').forEach(b=>{b.disabled=!canControl();});
  $('chooseVideo').disabled=!canControl();
  $('pickSource').disabled=!canControl();
  $('queueAddVideo').disabled=!canControl();
  const field=$('sourceUrl');
  if(field.disabled===canControl()){field.disabled=!canControl();}
  $('resync').disabled=!playerReady || !state?.source || ws?.readyState!==WebSocket.OPEN;
  $('toggle').disabled=!enabled; $('seek').disabled=!enabled || !Number($('seek').max);
  $('toggle').dataset.playing=String(Boolean(state?.playing));
  window.dispatchEvent(new Event('wwatcher:transport'));
  $('toggle').setAttribute('aria-label',tr(state?.playing?'Пауза':'Воспроизвести'));
  roomMeta();
}
const nativeMessages=[];
function chat(m){
  nativeMessages.push(m);if(nativeMessages.length>80)nativeMessages.shift();
  const row=document.createElement('li'), name=document.createElement('strong'), body=document.createElement('span');
  if(m.senderId===localId||!m.name){name.dataset.nameLabel=m.senderId===localId?'ты':'гость';name.textContent=tr(name.dataset.nameLabel);}else name.textContent=m.name; body.textContent=m.text||'';
  row.append(name,body); $('messages').append(row);
  while($('messages').childElementCount>80)$('messages').firstChild.remove();
  $('messages').scrollTop=$('messages').scrollHeight;
}
function setPresence(p){
  participants=p; label('presence',p.length+' в комнате');label('roomOnline',p.length+' в комнате');
  voice.setPeers(localId,p.map(x=>x.id));renderPeople();
}
const dockViews={showChat:'chatView',showPeople:'roomPeople',showQueue:'queuePanel'};
function showRoomPanel(selected){
  const headings={showChat:'чат',showPeople:'участники',showQueue:'очередь'};
  for(const [button,view] of Object.entries(dockViews)){
    $(view).hidden=button!==selected;
  }
  label('drawerTitle',headings[selected]);
  window.dispatchEvent(new CustomEvent('wwatcher:panel',{detail:selected}));
  if(selected==='showChat')$('messages').scrollTop=$('messages').scrollHeight;
}
for(const button of Object.keys(dockViews))$(button).addEventListener('click',()=>{
  showRoomPanel(button);
});
window.addEventListener('wwatcher:select-panel',e=>showRoomPanel(e.detail));
let peopleDrawKey='';
let peerSliderDisposers=[];
const mixKey='wwatcher-mix:'+roomId;
const peerMix=new Map();
if(roomId)try {
  const saved=JSON.parse(get(mixKey));
  if(Array.isArray(saved))for(const entry of saved.slice(0,64)){
    if(!Array.isArray(entry)||typeof entry[0]!=='string') continue;
    const [id, mix]=entry;
    peerMix.set(id,normalizePeerMix(mix));voice.setPeerMix(id,mix);
  }
} catch {}
function setMix(id, value){
  const next=normalizePeerMix(value);
  peerMix.delete(id);peerMix.set(id,next);
  if(peerMix.size>64)peerMix.delete(peerMix.keys().next().value);
  put(mixKey,JSON.stringify([...peerMix]));voice.setPeerMix(id,next);
}
function renderPeople(){
  $('hostModeLabel').hidden=!hostId || localId!==hostId;
  $('hostOnly').checked=Boolean(state?.hostOnly);
  window.dispatchEvent(new Event('wwatcher:controls'));
  const key=JSON.stringify([localId,hostId,settings.value.language,participants]);
  if(key===peopleDrawKey)return;
  peopleDrawKey=key;
  $('roomPeopleCount').textContent=participants.length||'';
  peerSliderDisposers.forEach(dispose=>dispose());peerSliderDisposers=[];
  const rows=participants.map(person=>{
    const row=document.createElement('li'), info=document.createElement('div'), name=document.createElement('strong');
    const self=person.id===localId;
    const displayName=self ? tr('ты') : person.name||tr('зритель');
    row.className='person';info.className='person-info';name.textContent=displayName;
    if(globalThis.wwatcherUI?.mountAvatar){const slot=document.createElement('span');slot.className='person-avatar';info.append(slot);peerSliderDisposers.push(globalThis.wwatcherUI.mountAvatar(slot,displayName));}
    info.append(name);
    if(person.id===hostId){const role=document.createElement('small');role.textContent=tr('ведущий');info.append(role);}
    row.append(info);
    if(!self){
      let mix=normalizePeerMix(peerMix.get(person.id));
      const control=document.createElement('div'), slider=document.createElement('input'), readout=document.createElement('span'), mute=document.createElement('button');
      control.className='peer-mix'; slider.type='range'; slider.min='0';slider.max='100';slider.value=Math.round(mix.gain*100);
      slider.setAttribute('aria-label',tr('громкость собеседника')+': '+displayName);
      readout.className='peer-level';readout.setAttribute('aria-hidden','true');
      mute.type='button';mute.className=(globalThis.wwatcherUI?.buttonClass('secondary','lg')||'')+' peer-mute';
      mute.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path class="sound-on" d="M15 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/><path class="sound-off" d="m16 10 4 4m0-4-4 4"/></svg>';
      function draw(){
        readout.textContent=slider.value+'%';
        mute.setAttribute('aria-pressed',String(mix.muted));
        mute.setAttribute('aria-label',tr('заглушить собеседника')+': '+displayName);
        mute.title=tr(mix.muted?'вернуть голос':'заглушить собеседника');
      }
      slider.addEventListener('input',()=>{mix={...mix,gain:Number(slider.value)/100};setMix(person.id,mix);draw();});
      mute.addEventListener('click',()=>{mix={...mix,muted:!mix.muted};setMix(person.id,mix);draw();});
      draw();control.append(slider,readout,mute);row.append(control);
      if(globalThis.wwatcherUI?.mountPeerSlider){
        slider.hidden=true;const slot=document.createElement('div');slot.className='peer-slider';slider.after(slot);
        const widget=globalThis.wwatcherUI.mountPeerSlider(slot,Number(slider.value),slider.getAttribute('aria-label'),v=>{slider.value=v;slider.dispatchEvent(new Event('input'));});
        slider.addEventListener('input',()=>widget.update(Number(slider.value)));peerSliderDisposers.push(widget.unmount);
      }
    }
    return row;
  });
  $('peopleList').replaceChildren(...rows);
}
function renderQueue(force=false){
  const queue=state?.queue||[];
  const online=ws?.readyState===WebSocket.OPEN;
  $('autoplayLabel').hidden=!hostId || localId!==hostId;
  $('autoplayNext').disabled=!online;
  $('autoplayNext').checked=state?.autoplay!==false;
  window.dispatchEvent(new Event('wwatcher:controls'));
  $('queueNext').disabled=!online||!canControl()||!queue.length;
  $('queueEmpty').hidden=queue.length>0;
  const key=JSON.stringify([queue.map(x=>x.id),online,canControl(),hostId,localId]);
  if(!force&&queueDrawKey===key)return;
  queueDrawKey=key;
  const rows=queue.map(item=>{
    const row=document.createElement('li'), name=document.createElement('span');
    name.textContent=item.source.title||new URL(item.source.url).hostname;
    name.title=item.source.url;
    row.append(name);
    const action=(text,type)=>{
      const b=document.createElement('button');b.className=globalThis.wwatcherUI?.buttonClass('secondary','lg')||'';b.type='button';b.textContent=tr(text);b.disabled=!online;
      b.addEventListener('click',()=>send({type,id:item.id,sourceVersion:state?.sourceVersion}));return b;
    };
    if(canControl())row.append(action('смотреть','queue-play'));
    if(localId===hostId||(canControl()&&localId===item.addedBy))row.append(action('убрать','queue-remove'));
    return row;
  });
  $('queueList').replaceChildren(...rows);
}
$('autoplayNext').addEventListener('change',e=>{
  if(!send({type:'room-controls',autoplay:e.target.checked})) e.target.checked=state?.autoplay!==false;
});
$('queueNext').addEventListener('click',()=>send({type:'queue-next',sourceVersion:state?.sourceVersion}));
$('hostOnly').addEventListener('change',e=>{
  if(!send({type:'room-controls',hostOnly:e.target.checked})) e.target.checked=Boolean(state?.hostOnly);
});
function update(next) {
  if(!next || (state && next.version<state.version))return;
  const previous=state; state=next; controls();renderQueue();renderPeople();
  if(next.title){localized.delete('panelTitle');$('panelTitle').textContent=next.title;}else label('panelTitle','комната');
  if(next.sourceVersion!==loadedVersion) void load(next.source,next.sourceVersion);
  else apply(next.updatedAt!==previous?.updatedAt || next.position!==previous?.position || next.playing!==previous?.playing);
}
async function load(source, version) {
  loadedVersion=version; const seq=++loadSeq;
  clearTimeout(endedTimer);
  player?.destroy(); player=null; playerReady=false; readyBlocked=false; playerState=''; endedVersion=-1;
  $('player').replaceChildren(); controls();
  if(!source){ msg('nowSource'); stage('добавь видео'); return;}
  const providerLabel={youtube:'YouTube',rutube:'Rutube',vk:'VK Видео',drive:'Google Drive',hls:'HLS'};
  msg('nowSource',providerLabel[source.type]||source.title||'Прямая ссылка');
  $('sourceUrl').value=source.url;
  stage('загружаем видео',''); msg('roomError');
  const host=document.createElement('div'); $('player').append(host);
  try {
    const adapter=await createPlayer(host, source, {
      onState:event=>{
        if(seq!==loadSeq)return;
        playerState=event.state;
        msg('playbackNote',event.state==='buffering'?'видео подгружается…':'');
        if(event.state==='playing' && readyBlocked){readyBlocked=false; stage('');}
        if(event.state==='ended' && state?.playing && endedVersion!==version) {
          const d=player?.getDuration();
          if(Number.isFinite(d) && d>0 && roomPosition(state,clockNow())>=d-3) {
            endedVersion=version; clearTimeout(endedTimer);
            endedTimer=setTimeout(()=>{if(loadedVersion===version && playerState==='ended' && state?.playing) canControl() && send({type:'source-ended',sourceVersion:version,position:d});},120);
          }
        }
      },
      onResync:()=>{if(seq===loadSeq){playerState='';msg('playbackNote');apply(true);}},
      onBlocked:()=>{if(seq===loadSeq && state?.playing){readyBlocked=true;stage('Включи видео','Браузеру нужно нажатие, чтобы начать воспроизведение.',true,true);}},
      onError:err=>{if(seq===loadSeq){stage('видео не открылось',err?.message||String(err)); playerReady=false;controls();}},
    });
    if(seq!==loadSeq){adapter.destroy();return;}
    player=adapter;
    if(adapter.ready)await adapter.ready;
    if(seq!==loadSeq)return;
    playerReady=true; stage(''); applyMute(); controls(); apply(true);
    if(playInitialUrl && source.url===playInitialUrl && localId===hostId){
      playInitialUrl=null;
      if(!state?.playing){void safeAction(()=>adapter.play());control('play',0);}
    }
  } catch(err){if(seq===loadSeq){stage('видео не открылось',err.message||String(err));controls();}}
}
function safeAction(action) {
  try { return Promise.resolve(action()).catch(()=>{}); }catch { return Promise.resolve(); }
}
function apply(force=false) {
  if(!player || !playerReady || !state?.source || state.sourceVersion!==loadedVersion)return;
  if(!force && (Date.now()-lastApply<1300 || playerState==='buffering' || readyBlocked))return;
  const plan=correction(state,player,clockNow(),force);
  if(plan.seek){lastApply=Date.now(); void safeAction(()=>player.seek(plan.target));}
  if(plan.play && !player.isPlaying() && !readyBlocked){
    if(!force && playerState==='buffering')return;
    lastApply=Date.now(); void safeAction(()=>player.play());
  } else if(!plan.play && player.isPlaying()) void safeAction(()=>player.pause());
  if(!plan.play && readyBlocked){readyBlocked=false;stage('');}
}
function control(type,position) {
  if(!playerReady || !state?.source || ws?.readyState!==WebSocket.OPEN)return;
  if(type==='seek')endedVersion=-1;
  const anchor=Number.isFinite(position)?position:roomPosition(state,clockNow());
  send({type,position:Math.max(0,anchor),sourceVersion:state.sourceVersion});
}
function connect() {
  if(roomGone)return;
  clearInterval(pingTimer);
  const url=new URL('/ws',location.href); url.protocol=location.protocol==='https:'?'wss:':'ws:';
  url.searchParams.set('room',roomId);
  const old=get(tokenKey(roomId)); if(old)url.searchParams.set('token',old);
  if(!state)window.dispatchEvent(new CustomEvent('wwatcher:stage',{detail:{loading:true}}));
  const socket=ws=new WebSocket(url);
  socket.addEventListener('message',event=>{
    if(ws!==socket)return;
    let m;try{m=JSON.parse(event.data);}catch{return;}
    if(m.type==='welcome'){
      const refreshDrive=Boolean(localId && m.state.source?.type==='drive' && m.state.sourceVersion===loadedVersion);
      window.dispatchEvent(new CustomEvent('wwatcher:stage',{detail:{loading:false}}));
      retry=0;rtt=Infinity;clock=m.serverTime-Date.now();
      msg('roomError'); localId=m.clientId; hostId=m.hostId; put(tokenKey(roomId),m.memberToken);
      nativeMessages.length=0;$('messages').replaceChildren(); for(const c of m.chat||[])chat(c);
      voice.setConfig(m.turn);lastTurnRefresh=Date.now();
      update(m.state);
      if(refreshDrive)void load(m.state.source,m.state.sourceVersion);
      setPresence(m.participants||[]);
      if(lastNickname)send({type:'rename',name:lastNickname});
      const initial=get('initial-source:'+roomId);
      if(localId===hostId && !m.state.source && initial){
        try{const source=checkedSource(JSON.parse(initial).url);playInitialUrl=source.url;send({type:'set-source',source});}catch(err){msg('roomError',err.message);}
        put('initial-source:'+roomId,null);
      }
      const ping=()=>{
        send({type:'ping',clientTime:Date.now()});
        if(Date.now()-lastTurnRefresh>60*60_000 && send({type:'voice-config'}))lastTurnRefresh=Date.now();
      };
      ping(); pingTimer=setInterval(ping,5000);
    } else if(m.type==='state') update(m.state);
    else if(m.type==='presence')setPresence(m.participants||[]);
    else if(m.type==='chat')chat(m);
    else if(m.type==='rtc')void voice.receive(m.fromId,m.data);
    else if(m.type==='voice-config')voice.setConfig(m.turn);
    else if(m.type==='pong'){
      const now=Date.now(), delay=now-m.clientTime;
      if(delay>=0 && delay<Math.min(rtt+35,3000)){rtt=delay;clock=m.serverTime-(m.clientTime+now)/2;}
    }else if(m.type==='error'){
      msg('roomError',m.message||'Не получилось. Попробуй снова.');
      if(['room_not_found','ROOM_NOT_FOUND'].includes(m.code))roomGone=true;
    }
  });
  socket.addEventListener('open',controls);
  socket.addEventListener('close',async e=>{
    if(ws!==socket)return;
    clearInterval(pingTimer); voice.setPeers(localId,[]); controls();renderQueue();
    if(e.code===4001){label('presence','комната открыта в другой вкладке');return;}
    if(e.code===1006 && retry>=1){
      try {
        const member=get(tokenKey(roomId));
        const lookup=await fetch('/api/rooms/'+roomId,{cache:'no-store',headers:member?{Authorization:'Bearer '+member}:{},signal:AbortSignal.timeout(2500)});
        if(lookup.status===403){put(tokenKey(roomId),null);location.reload();return;}
        if(lookup.status===404){put(tokenKey(roomId),null);roomGone=true;}
      } catch {}
      if(ws!==socket)return;
    }
    if(e.code===4404 || roomGone){
      stage('Комната закрыта','Создай новую комнату на главной.');
      roomGone=true; label('presence','комната закрыта'); msg('roomError','Комната уже закрыта. Создай новую на главной.');return;
    }
    label('presence','переподключение…');label('roomOnline','переподключение…');
    retryTimer=setTimeout(connect, Math.min(7500,400*2**Math.min(retry++,5)));
  });
}
function displayTime(n){
  if(!Number.isFinite(n)||n<0)return '0:00';
  const s=Math.floor(n),m=Math.floor(s/60);
  return m>=60?Math.floor(m/60)+':'+String(m%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0'):m+':'+String(s%60).padStart(2,'0');
}
function openRoom(){
  $('joinGate').hidden=true;
  document.body.classList.add('in-room');
  $('home').hidden=true; $('room').hidden=false; $('headerActions').hidden=false;
  showRoomPanel('showChat');
  connect();
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)return;
    if(ws?.readyState===WebSocket.OPEN)send({type:'request-state'});
    else if(!roomGone && ws?.readyState!==WebSocket.CONNECTING){clearTimeout(retryTimer); connect();}
  });
  setInterval(()=>{
    if(document.hidden || !playerReady || !player)return;
    const t=player.getCurrentTime(),d=player.getDuration();
    $('time').textContent=displayTime(dragging?Number($('seek').value):t);
    $('duration').textContent=displayTime(d);
    if(!dragging){
      $('seek').max=Number.isFinite(d)&&d>0?d:0;
      $('seek').value=Number.isFinite(t)?t:0;
      controls();
    }
    apply();
  },400);
}
let joining=false, inviteVerified=false;
async function verifyInvite(){
  if(joining)return;
  joining=true;
  const button=$('enterRoom');
  button.disabled=true;
  msg('gateError');
  try {
    const res=await fetch('/api/rooms/'+roomId,{cache:'no-store',signal:AbortSignal.timeout(5000)});
    if(res.ok){inviteVerified=true;button.disabled=false;return;}
    if(res.status===404){msg('gateError','Комната уже закрыта. Создай новую на главной.');return;}
    throw new Error();
  }catch{
    msg('gateError','Не удалось проверить приглашение. Попробуй ещё раз.');
    button.disabled=false;
  }finally{joining=false;}
}
if(roomId){
  const member=get(tokenKey(roomId));
  if(member)try{const access=await fetch('/api/rooms/'+roomId,{cache:'no-store',headers:{Authorization:'Bearer '+member},signal:AbortSignal.timeout(5000)});if(access.status===403||access.status===404)put(tokenKey(roomId),null);}catch{/* Network failures never erase an identity. */}
  if(get(tokenKey(roomId)))openRoom();
  else {
    $('home').hidden=true;
    $('joinGate').hidden=false;
    $('enterRoom').addEventListener('click',()=>inviteVerified?openRoom():void verifyInvite());
    void verifyInvite();
  }
}else if(inviteRoute){
  $('home').hidden=true;
  $('joinGate').hidden=false;
  $('enterRoom').hidden=true;
  msg('gateError','Похоже, ссылка неполная. Попроси прислать её ещё раз.');
}
function openSources(){
  if(!canControl() || $('sourceDialog').open)return;
  msg('sourceError');
  globalThis.wwatcherUI.openDialog('sourceDialog');
  $('sourceUrl').focus();
  $('sourceUrl').select();
}
for(const item of ['pickSource','chooseVideo','queueAddVideo']) $(item).addEventListener('click',openSources);
$('sourceForm').addEventListener('submit',e=>{
  e.preventDefault();msg('sourceError');msg('roomError');
  try {
    const type=e.submitter?.name==='queue'?'queue-add':'set-source';
    const source=checkedSource($('sourceUrl').value);
    if(!send({type,source}))throw new Error('Связь с комнатой потеряна.');
    $('sourceDialog').close();
    if(type==='queue-add')showRoomPanel('showQueue');
  }catch(err){msg('sourceError',err.message);}
});
function togglePlayback(){
  if(!state||!playerReady)return;
  const p=roomPosition(state,clockNow());
  if(state.playing){void safeAction(()=>player.pause());control('pause',p);}
  else {
    const d=player.getDuration(), restart=Number.isFinite(d)&&d>0&&p>=d-.2;
    if(restart){endedVersion=-1;void safeAction(()=>player.seek(0));}
    readyBlocked=false; stage(''); void safeAction(()=>player.play()); control('play',restart?0:p);
  }
}
$('toggle').addEventListener('click',togglePlayback);
function unlockPlayback(){
  if(!playerReady)return;
  readyBlocked=false;stage('');
  const p=correction(state,player,clockNow(),true);
  if(p.seek)void safeAction(()=>player.seek(p.target));
  void safeAction(()=>player.play());
}
$('unlock').addEventListener('click',unlockPlayback);
function retryPlayback(){
  if(state?.source) void load(state.source,state.sourceVersion);
}
$('retryVideo').addEventListener('click',retryPlayback);
function resyncPlayback(){
  if(!playerReady) return;
  if(!send({type:'request-state'})) return;
  apply(true);
  msg('playbackNote','сверяем время с комнатой…');
  const version=loadedVersion;
  setTimeout(()=>{if(loadedVersion===version && localized.get('playbackNote')==='сверяем время с комнатой…') msg('playbackNote');},1600);
}
$('resync').addEventListener('click',resyncPlayback);
$('seek').addEventListener('input',()=>{dragging=true;});
$('seek').addEventListener('change',()=>{dragging=false; control('seek',Number($('seek').value));});
$('seek').addEventListener('blur',()=>{dragging=false;});
$('mute').addEventListener('click',()=>{settings.set({muted:!settings.value.muted});});
applyMute();
function setCinema(on){
  $('room').classList.toggle('cinema',on);
  $('cinema').setAttribute('aria-pressed',String(on));
}
$('cinema').addEventListener('click',()=>setCinema(!$('room').classList.contains('cinema')));
$('fullscreen').addEventListener('click',()=>{
  if(document.fullscreenElement)void document.exitFullscreen?.();
  else if($('viewingSurface').requestFullscreen)void $('viewingSurface').requestFullscreen().catch(()=>setCinema(true));
  else if($('player').querySelector('video')?.webkitEnterFullscreen) $('player').querySelector('video').webkitEnterFullscreen();
  else setCinema(true);
});
$('nativeShare').hidden=typeof navigator.share!=='function';
$('nativeShare').addEventListener('click',async()=>{
  try{await navigator.share({title:'wwatcher 🍿',url:$('inviteLink').value});}
  catch(e){if(e.name!=='AbortError')msg('copyResult','скопируй выделенную ссылку');}
});
const shareDialog=$('share');
let copyGeneration=0;
function copyState(mode){
  openingCopy=mode;
  const copyButton=$('copy');
  if(copyButton){
    copyButton.dataset.copy=mode;
    copyButton.setAttribute('aria-busy',String(mode==='working'));
    copyButton.setAttribute('aria-disabled',String(mode==='working'));
  }
  refreshKit();
}
$('invite').addEventListener('click',()=>{
  copyGeneration++;
  copyState('idle');
  $('inviteLink').value=location.origin+location.pathname;
  msg('copyResult');
  globalThis.wwatcherUI.openDialog('share');
});
$('copy').addEventListener('click',copyInvite);
async function copyInvite(){
  if(openingCopy==='working')return;
  const generation=++copyGeneration;
  copyState('working');
  try{
    await navigator.clipboard.writeText($('inviteLink').value);
    if(generation!==copyGeneration||!shareDialog.open)return;
    copyState('done');msg('copyResult','ссылка скопирована');
    setTimeout(()=>{if(generation===copyGeneration&&shareDialog.open)copyState('idle');},1600);
  }catch{
    if(generation!==copyGeneration||!shareDialog.open)return;
    copyState('idle');
    $('inviteLink').focus();$('inviteLink').select();
    msg('copyResult','скопируй выделенную ссылку');
  }
}
window.addEventListener('wwatcher:send-message',e=>{
  const text=String(e.detail.text||'').trim().slice(0,500);
  if(text&&send({type:'chat',text}))window.dispatchEvent(new Event('wwatcher:chat-sent'));
});
$('voice').addEventListener('click',()=>void voice.toggle());
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog:modal,[data-kn-menu][data-state=open]'))return;
  if(e.code==='Escape' && $('room').classList.contains('cinema') && !document.querySelector('dialog[open]') && !document.fullscreenElement) setCinema(false);
  if(roomId && !$('room').hidden && e.code==='KeyF' && !e.repeat && !e.altKey && !e.metaKey && !e.ctrlKey && !e.target.closest?.('input,button,textarea,select,[contenteditable],[role=slider],[role=option],[role=menuitem],dialog')){
    e.preventDefault();$('fullscreen').click();
  }
  if(e.code==='Space' && !e.repeat && !e.target.closest?.('input,button,textarea,select,[contenteditable],[role=slider],[role=option],[role=menuitem],dialog') && !$('toggle').disabled){
    e.preventDefault();$('toggle').click();
  }
});

// Native presentation is opt-in. This reuses the verified controller; it creates no socket/media stack.
const nativeFailure=(code,message='')=>{const error=new Error(message);error.code=code;throw error;};
const nativeOnline=()=>{if(ws?.readyState!==WebSocket.OPEN)nativeFailure('OFFLINE',tr('Связь с комнатой потеряна.'));};
const nativeControl=()=>{nativeOnline();if(!canControl())nativeFailure('FORBIDDEN');};
const nativeSend=data=>{if(!send(data))nativeFailure('OFFLINE',tr('Связь с комнатой потеряна.'));};
installNativeClient({
 attach(){
  for(const d of document.querySelectorAll('dialog[open]'))d.close();
  document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  let style=document.getElementById('native-engine-style');
  if(!style){style=document.createElement('style');style.id='native-engine-style';style.textContent=nativeEngineCSS;document.head.append(style);}
  document.documentElement.dataset.nativeEngine='1';document.getElementById('ambientAscii')?.pause();
 },
 dispose(){delete document.documentElement.dataset.nativeEngine;document.getElementById('native-engine-style')?.remove();},
 read(){
  let position=0,duration=0;try{position=player?.getCurrentTime?.()??roomPosition(state,clockNow());duration=player?.getDuration?.()??0;}catch{}
  const message=id=>tr(localized.get(id)||'');
  return{state,roomId,localId,hostId,participants,messages:nativeMessages,mix:id=>normalizePeerMix(peerMix.get(id)),
   route:roomId?(!$('room').hidden?'room':'gate'):inviteRoute?'invalid':'home',connected:ws?.readyState===WebSocket.OPEN,canControl:canControl(),
   connectionStatus:message('presence'),gateReady:inviteVerified&&!$('enterRoom').disabled,gateError:message('gateError'),
   ready:playerReady,blocked:readyBlocked,loading:localized.get('stageTitle')==='загружаем видео',position,duration,
   stageTitle:message('stageTitle'),stageHint:message('stageHint'),playbackStatus:message('playbackNote'),
   voiceEnabled:$('voice').getAttribute('aria-pressed')==='true',voiceStatus:message('voiceStatus'),preferences:settings.value,theme:document.documentElement.dataset.theme,
   roomError:message('roomError'),sourceError:message('sourceError'),homeError:message('homeError'),busy:launching||joining,discovery:globalThis.wwatcherUI?.discovery?.()};
 },
 execute(request,current){
  msg('roomError');msg('sourceError');
  const pending={pending:true};
  switch(request.type){
   case 'create':{
    if(roomId||launching)nativeFailure('NOT_READY');let source=null;
    if(request.url?.trim())try{source=checkedSource(request.url);}catch(e){nativeFailure('INVALID_SOURCE',tr(e.message));}
    void createRoom(source,{visibility:request.visibility,title:request.title.trim()});return pending;
   }
   case 'join':{const path=invitationPath(request.invitation,location.origin);if(!path)nativeFailure('INVALID_INVITE',tr('Нужна ссылка на комнату этого сервера.'));location.assign(path);return pending;}
   case 'enter':if(!current.gate.ready)nativeFailure('NOT_READY');openRoom();return pending;
   case 'source':case 'queueAdd':{
    nativeControl();let source;try{source=checkedSource(request.url);}catch(e){nativeFailure('INVALID_SOURCE',tr(e.message));}
    msg('sourceError');msg('roomError');nativeSend({type:request.type==='source'?'set-source':'queue-add',source});return pending;
   }
   case 'queuePlay':case 'queueRemove':{
    nativeOnline();const item=state?.queue?.find(x=>x.id===request.id);if(!item)nativeFailure('NOT_FOUND');
    if(request.type==='queuePlay'?!canControl():!(localId===hostId||(canControl()&&localId===item.addedBy)))nativeFailure('FORBIDDEN');
    nativeSend({type:request.type==='queuePlay'?'queue-play':'queue-remove',id:request.id,sourceVersion:state.sourceVersion});return pending;
   }
   case 'queueNext':nativeControl();if(!state?.queue?.length)nativeFailure('NOT_READY');nativeSend({type:'queue-next',sourceVersion:state.sourceVersion});return pending;
   case 'playPause':nativeControl();if(!playerReady||!state?.source)nativeFailure('NOT_READY');togglePlayback();return pending;
   case 'seek':nativeControl();if(!playerReady||!state?.source)nativeFailure('NOT_READY');control('seek',request.position);return pending;
   case 'unlock':if(!playerReady)nativeFailure('NOT_READY');unlockPlayback();return pending;
   case 'retry':if(!state?.source)nativeFailure('NOT_READY');retryPlayback();return pending;
   case 'resync':nativeOnline();if(!playerReady)nativeFailure('NOT_READY');resyncPlayback();return pending;
   case 'chat':nativeOnline();if(!request.text.trim())nativeFailure('INVALID_REQUEST');nativeSend({type:'chat',text:request.text.trim()});return pending;
   case 'voiceToggle':nativeOnline();void voice.toggle();return pending;
   case 'peerMix':if(!participants.some(x=>x.id===request.id&&x.id!==localId))nativeFailure('NOT_FOUND');setMix(request.id,{gain:request.gain,muted:request.muted});peopleDrawKey='';renderPeople();return;
   case 'preferences':settings.set(request.values);return;
   case 'roomControls':nativeOnline();if(localId!==hostId)nativeFailure('FORBIDDEN');nativeSend({type:'room-controls',...('hostOnly'in request?{hostOnly:request.hostOnly}:{}),...('autoplay'in request?{autoplay:request.autoplay}:{})});return pending;
   case 'visibility':nativeOnline();if(localId!==hostId)nativeFailure('FORBIDDEN');nativeSend({type:'room-visibility',visibility:request.visibility,title:request.title.trim()});return pending;
   case 'leave':location.assign('/');return pending;
   case 'openOriginal':if(!state?.source)nativeFailure('NOT_READY');window.open(state.source.url,'_blank','noopener,noreferrer');return;
   default:nativeFailure('UNSUPPORTED');
  }
 }
});
