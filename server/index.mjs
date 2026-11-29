import http from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import { resolveSource } from '../public/sources.js';
import { createDriveRelay } from './drive.mjs';
import { openStateFile } from './state.mjs';
import { configureTurn, turnTicket } from './turn.mjs';
import {createDiscovery,roomTitle} from './discovery.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const id = () => randomBytes(18).toString('base64url');
const roomMember=(room,token)=>typeof token==='string'&&/^[A-Za-z0-9_-]{24}$/.test(token)?room?.members.get(token):undefined;
function isPrivateHost(host) {
  host = host.replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || !host.includes('.') && !host.includes(':')) return true;
  if (host.includes(':')) {
    // Reject loopback, unspecified, private/link-local, multicast, mapped IPv4.
    return host === '::' || host === '::1' || /^(?:fc|fd|fe[89ab]|ff)/i.test(host) || host.includes('ffff:');
  }
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    const [a,b] = host.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 || a === 169 && b === 254 || a === 172 && b >= 16 && b <= 31 || a === 192 && b === 168 || a === 100 && b >= 64 && b <= 127;
  }
  return false;
}
const safeName = (name) => typeof name === 'string' ? name.trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 32) : '';

export function validateSource(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Нужна ссылка на видео');
  const types = ['youtube', 'rutube', 'vk', 'direct', 'hls', 'drive'];
  if (!types.includes(value.type)) throw new Error('Неизвестный источник видео');
  if (typeof value.url !== 'string' || value.url.length > 4096) throw new Error('Некорректная ссылка');
  let url;
  try { url = new URL(value.url); } catch { throw new Error('Некорректная ссылка'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('Нужна обычная HTTP или HTTPS ссылка');
  const host = url.hostname.toLowerCase();
  if (isPrivateHost(host)) throw new Error('Локальные и служебные адреса нельзя отправлять в комнату');
  const hosts = { youtube: ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtube-nocookie.com'], rutube: ['rutube.ru', 'www.rutube.ru'], vk: ['vk.com', 'www.vk.com', 'vkvideo.ru', 'www.vkvideo.ru', 'm.vk.com', 'm.vkvideo.ru'], drive: ['drive.google.com', 'docs.google.com', 'drive.usercontent.google.com'] };
  if (hosts[value.type] && !hosts[value.type].includes(host)) throw new Error('Ссылка не соответствует источнику');
  if(value.type==='drive'){const drive=resolveSource(url.href);if(drive.type!=='drive')throw new Error('Нужна ссылка Google Drive');return {type:'drive',url:drive.url,id:drive.id,title:'Google Drive'};}
  const source = { type: value.type, url: url.href };
  if (typeof value.id === 'string' && value.id.length <= 200) source.id = value.id;
  if (typeof value.title === 'string') source.title = value.title.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 200);
  return source;
}

/** One authoritative room clock. Only public Drive has a restricted media relay. */
export function createRoomServer({ publicDir = root, roomTtlMs = 24 * 3600_000, maxRooms = 1000, maxParticipants = 12, now = Date.now, allowedOrigins = [], driveFetch = globalThis.fetch, storage = null, turn = null } = {}) {
  const rooms = new Map();
  for(const r of storage?.rooms||[]){
    if(now()-r.lastActivity>=roomTtlMs||rooms.size>=maxRooms)continue;
    const state=r.state.playing
      ? {...r.state,position:r.state.position+Math.max(0,(r.savedAt-r.state.updatedAt)/1000),updatedAt:now(),playing:false,version:r.state.version+1}
      : r.state;
    rooms.set(r.id,{...r,hostId:r.hostId??r.members[0]?.id,state:{...state,queue:Array.isArray(state.queue)?state.queue.slice(0,20):[],hostOnly:state.hostOnly===true, autoplay:state.autoplay!==false,visibility:state.visibility==='public'?'public':'private',title:roomTitle(state.title)},members:new Map(r.members.map(m=>[m.token,{...m,ws:null}])),driveTickets:new Map(),driveRate:{start:now(),count:0}});
  }
  let dirty=false, persistTimer, saving=Promise.resolve(), persistFault=false;
  function persist(){
    if(!storage||!dirty)return saving;
    dirty=false;
    const snapshot=[...rooms.values()].map(({id,lastActivity,state,chat,members,hostId})=>({
      id,hostId,lastActivity,state,chat:[...chat],savedAt:now(),members:[...members.values()].map(({id,name,token})=>({id,name,token})),
    }));
    saving=saving.then(()=>storage.write(snapshot)).then(()=>{persistFault=false;},e=>{
      persistFault=true; if(!dirty)dirty=true; console.error('wwatcher: room storage write failed',e.code||e.name);
    });
    return saving;
  }
  let discovery;
  function changed(){
    discovery?.update();
    if(!storage)return;
    dirty=true;
    if(!persistTimer)persistTimer=setTimeout(()=>{persistTimer=null;void persist();},150);
  }
  const creationLimits = new Map();
  const wss = new WebSocketServer({ noServer: true, maxPayload: 16384 });
  let closing = false;
  const driveRelay=createDriveRelay({fetchUpstream:driveFetch});
  const send = (ws, data) => { if (ws.readyState === WebSocket.OPEN && ws.bufferedAmount < 256 * 1024) ws.send(JSON.stringify(data)); };
  const broadcast = (room, data) => { for (const member of room.members.values()) if (member.ws) send(member.ws, data); };
  const participants = (room) => [...room.members.values()].filter(m => m.ws?.readyState === WebSocket.OPEN).map(m => ({ id: m.id, name: m.name }));
  discovery=createDiscovery({rooms,participants});
  const presence = (room) => {broadcast(room, { type: 'presence', participants: participants(room) });discovery.update();};
  const stateMessage = (room, reason, actorId) => ({ type: 'state', state: room.state, serverTime: now(), reason, actorId });
  function json(res, status, data) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); }
  const server = http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Permissions-Policy', 'microphone=(self), camera=(), geolocation=()');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    let url;
    try { url = new URL(req.url, 'http://localhost'); }
    catch { return json(res, 400, { error: 'bad_url' }); }
    const browserIdentity=(url.pathname==='/api/discovery'||url.pathname==='/api/discovery/events'||url.pathname==='/api/rooms'||url.pathname==='/'||url.pathname==='/index.html'||/^\/(?:r|room)\/[A-Za-z0-9_-]{0,80}\/?$/.test(url.pathname))?discovery.identity(req,res):null;
    if(url.pathname==='/api/discovery'&&req.method==='GET')return json(res,200,discovery.snapshot());
    if(url.pathname==='/api/discovery/events'&&req.method==='GET'){
      if(req.headers.origin&&!originAllowed(req.headers.origin,req.headers.host)||req.headers['sec-fetch-site']==='cross-site')return json(res,403,{error:'origin_not_allowed'});
      if(!discovery.subscribe(req,res,browserIdentity))return json(res,503,{error:'presence_full'});return;
    }
    if (url.pathname === '/api/health' && req.method === 'GET') return json(res, persistFault ? 503 : 200, { ok: !persistFault });
    if (url.pathname === '/api/rooms' && req.method === 'POST') {
      const origin = req.headers.origin;
      if (origin && !originAllowed(origin, req.headers.host)) return json(res, 403, { error: 'origin_not_allowed' });
      let payload; const tooLarge=Symbol();
      try {payload=await new Promise((resolve,reject)=>{let text='',size=0,large=false;req.on('data',chunk=>{size+=chunk.length;if(size>4096){large=true;resolve(tooLarge);}else if(!large)text+=chunk;});req.on('end',()=>{if(large)return;try{resolve(text?JSON.parse(text):{});}catch{reject(new Error('json'));}});req.on('error',reject);});}
      catch{return json(res,400,{error:'bad_room'});}
      if(payload===tooLarge)return json(res,413,{error:'room_too_large'});
      if(!payload||typeof payload!=='object'||Array.isArray(payload)||payload.visibility!==undefined&&!['public','private'].includes(payload.visibility)||payload.title!==undefined&&typeof payload.title!=='string')return json(res,400,{error:'bad_room'});
      const ip = req.socket.remoteAddress;
      const limit = creationLimits.get(ip);
      if (limit && now() - limit.start < 60_000 && limit.count >= 20) return json(res, 429, { error: 'Слишком много комнат. Подождите минуту.' });
      if (limit && now() - limit.start < 60_000) limit.count++;
      else creationLimits.set(ip, { start: now(), count: 1 });
      if (rooms.size >= maxRooms) return json(res, 503, { error: 'Сейчас нет свободных комнат. Попробуйте позже.' });
      const roomId = id(), memberToken = id(), hostId = id();
      const room = { id: roomId, hostId, members: new Map(), lastActivity: now(), chat: [], driveTickets: new Map(), driveRate:{start:now(),count:0}, state: { visibility:payload.visibility||'private',title:roomTitle(payload.title),queue: [], hostOnly: false, autoplay: true, source: null, sourceVersion: 0, playing: false, position: 0, updatedAt: now(), version: 0 } };
      room.members.set(memberToken, { id: hostId, token: memberToken, name: 'зритель', ws: null });
      rooms.set(roomId, room); changed();
      req.resume();
      return json(res, 201, { roomId, memberToken, roomUrl: `/r/${roomId}` });
    }
    const drivePath=/^\/api\/rooms\/([A-Za-z0-9_-]{24})\/drive(?:\/([A-Za-z0-9_-]{20,128}))?$/.exec(url.pathname);
    if(drivePath){
      if(req.headers.origin&&!originAllowed(req.headers.origin,req.headers.host)||req.headers['sec-fetch-site']==='cross-site')return json(res,403,{error:'origin_not_allowed'});
      const room=rooms.get(drivePath[1]);
      if(!room)return json(res,404,{error:'room_not_found'});
      const fileId=room.state.source?.type==='drive'?room.state.source.id:null;
      if(!fileId)return json(res,403,{error:'drive_source'});
      const rateAllowed=()=>{if(now()-room.driveRate.start>=60_000)room.driveRate={start:now(),count:0};return ++room.driveRate.count<=120;};
      if(!drivePath[2]){
        if(req.method!=='POST')return json(res,405,{error:'method_not_allowed'});
        if(url.search)return json(res,400,{error:'drive_parameters'});
        const token=/^Bearer ([A-Za-z0-9_-]{24})$/.exec(req.headers.authorization||'')?.[1];
        const member=roomMember(room,token);
        if(!member||member.ws?.readyState!==WebSocket.OPEN)return json(res,403,{error:'drive_member'});
        if(!rateAllowed())return json(res,429,{error:'drive_rate'});
        // Reuse a member's ticket without extending its expiry. Source changes invalidate all tickets.
        for(const [key,ticket] of room.driveTickets){
          if(ticket.expires<=now())room.driveTickets.delete(key);
          else if(ticket.member===member)return json(res,200,{url:`/api/rooms/${room.id}/drive/${fileId}?ticket=${key}`,expires:ticket.expires});
        }
        const key=id(),expires=now()+5*60_000;
        room.driveTickets.set(key,{member,fileId,version:room.state.sourceVersion,expires});
        return json(res,200,{url:`/api/rooms/${room.id}/drive/${fileId}?ticket=${key}`,expires});
      }
      if(req.method!=='GET')return json(res,405,{error:'method_not_allowed'});
      if(url.searchParams.size!==1||!url.searchParams.has('ticket'))return json(res,403,{error:'drive_ticket'});
      const ticket=room.driveTickets.get(url.searchParams.get('ticket'));
      const authorized=()=>ticket&&room.driveTickets.get(url.searchParams.get('ticket'))===ticket&&rooms.get(room.id)===room&&ticket.expires>now()&&ticket.member.ws?.readyState===WebSocket.OPEN&&room.state.source?.type==='drive'&&room.state.source.id===ticket.fileId&&room.state.sourceVersion===ticket.version&&drivePath[2]===ticket.fileId;
      if(!authorized())return json(res,403,{error:'drive_expired'});
      if(!rateAllowed())return json(res,429,{error:'drive_rate'});
      try{await driveRelay(req,res,{roomId:room.id,fileId,authorized});}
      catch(e){if(!res.headersSent&&!res.destroyed)json(res,e.status||502,{error:e.code||'drive_upstream'});else res.destroy();}
      return;
    }
    const lookup = /^\/api\/rooms\/([A-Za-z0-9_-]{24})$/.exec(url.pathname);
    if (lookup && req.method === 'GET') {
      const room=rooms.get(lookup[1]),exists=Boolean(room);
      const authorization=req.headers.authorization;
      const token=typeof authorization==='string'?/^Bearer ([A-Za-z0-9_-]{24})$/.exec(authorization)?.[1]:null;
      return json(res,!exists?404:authorization!==undefined&&!roomMember(room,token)?403:200,{exists});
    }
    if (url.pathname.startsWith('/api/')) return json(res, 404, { error: 'not_found' });
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); }
    try {
      let pathname = decodeURIComponent(url.pathname);
      if (pathname === '/' || /^\/(?:r|room)\/[A-Za-z0-9_-]{0,80}\/?$/.test(pathname)) pathname = '/index.html';
      const file = resolve(publicDir, '.' + pathname);
      if (file !== resolve(publicDir) && !file.startsWith(resolve(publicDir) + sep)) { res.writeHead(403); return res.end(); }
      const info = await stat(file);
      if (!info.isFile()) throw new Error('not_file');
      res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream', 'Cache-Control': extname(file) === '.html' ? 'no-cache' : 'public, max-age=300' });
      res.end(req.method === 'HEAD' ? undefined : await readFile(file));
    } catch { res.writeHead(404); res.end('not found'); }
  });
  function originAllowed(origin, host) {
    try { return new URL(origin).host === host || allowedOrigins.includes(origin); } catch { return false; }
  }
  server.on('upgrade', (req, socket, head) => {
    let url;
    try { url = new URL(req.url, 'http://localhost'); } catch { socket.destroy(); return; }
    if (url.pathname !== '/ws' || (req.headers.origin && !originAllowed(req.headers.origin, req.headers.host))) { socket.write('HTTP/1.1 403 Forbidden\r\n\r\n'); socket.destroy(); return; }
    const room = rooms.get(url.searchParams.get('room'));
    if (!room) { socket.write('HTTP/1.1 404 Not Found\r\n\r\n'); socket.destroy(); return; }
    if (participants(room).length >= maxParticipants) { socket.write('HTTP/1.1 503 Service Unavailable\r\n\r\n'); socket.destroy(); return; }
    const token = url.searchParams.get('token');
    if (token && !roomMember(room,token)) { socket.write('HTTP/1.1 403 Forbidden\r\n\r\n'); socket.destroy(); return; }
    if (!token && room.members.size >= 100) { socket.write('HTTP/1.1 503 Service Unavailable\r\n\r\n'); socket.destroy(); return; }
    wss.handleUpgrade(req, socket, head, ws => {
      let member = token ? roomMember(room,token) : null;
      if (!member) { member = { id: id(), token: id(), name: 'зритель', ws: null }; room.members.set(member.token, member); }
      changed();
      if (member.ws) member.ws.close(4001, 'reconnected');
      member.ws = ws;
      const releasePresence=discovery.track(ws,discovery.identity(req)||`member:${room.id}:${member.id}`,()=>member.ws===ws&&ws.readyState===WebSocket.OPEN);
      ws.on('close',releasePresence);
      ws.isAlive = true;
      ws.on('pong', () => { ws.isAlive = true; });
      room.lastActivity = now();
      send(ws, { type: 'welcome', clientId: member.id, memberToken: member.token, roomId: room.id, hostId: room.hostId, state: room.state, participants: participants(room), chat: room.chat, serverTime: now(), turn: turnTicket(turn,member.id,now()) });
      presence(room);
      let messageCount = 0, windowStart = now();
      ws.on('message', (raw, binary) => {
        if (closing || member.ws !== ws) return;
        if (now() - windowStart >= 1000) { messageCount = 0; windowStart = now(); }
        if (++messageCount > 40) { ws.close(4008, 'rate_limited'); return; }
        const error = (code, message) => send(ws, { type: 'error', code, message });
        let msg;
        try { if (binary) throw new Error(); msg = JSON.parse(raw); if (!msg || typeof msg !== 'object' || Array.isArray(msg)) throw new Error(); } catch { error('bad_message', 'Не удалось прочитать команду'); return; }
        room.lastActivity = now();
        if (msg.type === 'ping') { send(ws, { type: 'pong', clientTime: msg.clientTime, serverTime: now() }); return; }
        if (msg.type === 'voice-config') {
          send(ws,{type:'voice-config',turn:turnTicket(turn,member.id,now())}); return;
        }
        if (msg.type === 'request-state') { send(ws, stateMessage(room, 'requested', member.id)); return; }
        if (msg.type === 'rename') { member.name = safeName(msg.name) || 'зритель'; changed(); presence(room); return; }
        if (msg.type === 'chat') {
          if (typeof msg.text !== 'string' || !msg.text.trim() || msg.text.length > 1000) { error('bad_chat', 'Сообщение должно быть от 1 до 1000 символов'); return; }
          const item = { id: id(), senderId: member.id, name: member.name, text: msg.text.trim(), at: now() };
          room.chat.push(item); if (room.chat.length > 80) room.chat.shift(); changed();
          broadcast(room, { type: 'chat', ...item }); return;
        }
        if (msg.type === 'rtc') {
          const target = [...room.members.values()].find(m => m.id === msg.targetId && m.ws?.readyState === WebSocket.OPEN);
          if (!target || target.id === member.id || !msg.data || typeof msg.data !== 'object' || Array.isArray(msg.data) || JSON.stringify(msg.data).length > 14000) { error('bad_rtc', 'Не удалось передать сигнал звонка'); return; }
          const { description, candidate } = msg.data;
          const validDescription = description && ['offer', 'answer'].includes(description.type) && typeof description.sdp === 'string' && description.sdp.length <= 13000;
          const validCandidate = candidate === null || candidate && typeof candidate.candidate === 'string' && candidate.candidate.length <= 2000;
          if (!validDescription && !validCandidate) { error('bad_rtc', 'Некорректный сигнал звонка'); return; }
          const data = validDescription ? { description: { type: description.type, sdp: description.sdp } } : { candidate: candidate === null ? null : { candidate: candidate.candidate, sdpMid: typeof candidate.sdpMid === 'string' ? candidate.sdpMid.slice(0, 100) : null, sdpMLineIndex: Number.isInteger(candidate.sdpMLineIndex) ? candidate.sdpMLineIndex : null } };
          send(target.ws, { type: 'rtc', fromId: member.id, data }); return;
        }
        const isHost = member.id === room.hostId;
        const canControl = !room.state.hostOnly || isHost;
        const denied = () => error('host_only', 'Плеером управляет ведущий.');
        const saveState = (patch, reason = msg.type) => {
          room.state = {...room.state, ...patch, version: room.state.version + 1};
          changed(); broadcast(room, stateMessage(room, reason, member.id));
        };
        const runSource = (source, queue = room.state.queue, playing = false) => {
          room.driveTickets.clear();
          saveState({source, queue, playing, position:0, updatedAt:now(), sourceVersion:room.state.sourceVersion+1});
        };
        if(msg.type==='room-visibility'){
          if(!isHost)return denied();
          if(!['public','private'].includes(msg.visibility)||msg.title!==undefined&&typeof msg.title!=='string')return error('bad_visibility','Неизвестный режим видимости.');
          saveState({visibility:msg.visibility,...(msg.title!==undefined?{title:roomTitle(msg.title)}:{})});return;
        }
        if (msg.type === 'room-controls') {
          if (!isHost) return denied();
          const patch = {};
          for (const field of ['hostOnly','autoplay']) {
            if (!Object.hasOwn(msg,field)) continue;
            if (typeof msg[field] !== 'boolean') return error('bad_mode', 'Неизвестный режим управления.');
            patch[field] = msg[field];
          }
          if (!Object.keys(patch).length) return error('bad_mode', 'Неизвестный режим управления.');
          saveState(patch); return;
        }
        if (msg.type === 'set-source' || msg.type === 'queue-add') {
          if (!canControl) return denied();
          let source; try { source = validateSource(msg.source); } catch (e) { error('bad_source', e.message); return; }
          if (msg.type === 'set-source' || !room.state.source) runSource(source);
          else {
            if (room.state.queue.length >= 20) return error('queue_full', 'В очереди уже двадцать видео.');
            saveState({queue:[...room.state.queue,{id:id(),source,addedBy:member.id}]});
          }
          return;
        }
        if (msg.type === 'queue-remove' || msg.type === 'queue-play' || msg.type === 'queue-next' || msg.type === 'source-ended') {
          const queue = room.state.queue;
          if (msg.type === 'source-ended') {
            if (msg.sourceVersion !== room.state.sourceVersion || !room.state.playing) return;
            // In host-only rooms a viewer cannot advance or pause via an ended message.
            if (!canControl) return;
            if (!Number.isFinite(msg.position) || msg.position < 0 || msg.position > 31_536_000) return;
            const current=room.state.position+Math.max(0,(now()-room.state.updatedAt)/1000);
            if (current<msg.position-3) return;
            if (queue.length && room.state.autoplay!==false) runSource(queue[0].source,queue.slice(1),true);
            else saveState({playing:false,position:msg.position,updatedAt:now()});
            return;
          }
          if (msg.type !== 'queue-remove' && msg.sourceVersion !== room.state.sourceVersion) {
            send(ws, stateMessage(room, 'stale-source', member.id)); return;
          }
          const idx = msg.type === 'queue-next' ? (queue.length ? 0 : -1) : queue.findIndex(entry=>entry.id===msg.id);
          if (idx<0) return error('queue_missing', 'Этого видео уже нет в очереди.');
          if (msg.type === 'queue-remove') {
            if (!isHost && (!canControl || queue[idx].addedBy!==member.id)) return denied();
          } else if (!canControl) return denied();
          const remainder=queue.filter((_,i)=>i!==idx);
          if (msg.type === 'queue-remove') saveState({queue:remainder});
          else runSource(queue[idx].source,remainder,true);
          return;
        }
        if (['play', 'pause', 'seek'].includes(msg.type)) {
          if (!canControl) return denied();
          if (!room.state.source) { error('no_source', 'Сначала выберите видео'); return; }
          if (msg.sourceVersion !== room.state.sourceVersion) { send(ws, stateMessage(room, 'stale-source', member.id)); return; }
          if (!Number.isFinite(msg.position) || msg.position < 0 || msg.position > 31_536_000) { error('bad_position', 'Некорректная позиция видео'); return; }
          room.state = { ...room.state, playing: msg.type === 'play' ? true : msg.type === 'pause' ? false : room.state.playing, position: msg.position, updatedAt: now(), version: room.state.version + 1 };
          changed(); broadcast(room, stateMessage(room, msg.type, member.id)); return;
        }
        error('unknown_command', 'Неизвестная команда');
      });
      ws.on('close', () => { if (member.ws === ws) { member.ws = null; for(const [key,ticket] of room.driveTickets)if(ticket.member===member)room.driveTickets.delete(key); room.lastActivity = now(); changed(); presence(room); } });
      ws.on('error', () => {});
    });
  });
  const timer = setInterval(() => {
    for (const ws of wss.clients) { if (!ws.isAlive) ws.terminate(); else { ws.isAlive = false; ws.ping(); } }
    for (const [key, room] of rooms) if (participants(room).length === 0 && now() - room.lastActivity >= roomTtlMs) {rooms.delete(key);changed();}
    if(dirty&&!persistTimer)changed();
    for (const [ip, limit] of creationLimits) if (now() - limit.start > 60_000) creationLimits.delete(ip);
  }, 30_000);
  timer.unref();
  return { server, rooms, async close() { closing = true; discovery.close(); clearInterval(timer); for (const ws of wss.clients) ws.terminate(); await new Promise(r => wss.close(r)); await new Promise(r => server.close(r)); clearTimeout(persistTimer); if(storage)dirty=true; await persist(); } };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const storage = process.env.WWATCHER_STATE_FILE ? await openStateFile(process.env.WWATCHER_STATE_FILE) : null;
  const turn = configureTurn({urls:process.env.WWATCHER_TURN_URLS,secret:process.env.WWATCHER_TURN_SECRET});
  const app = createRoomServer({ storage, turn, allowedOrigins: (process.env.ALLOWED_ORIGINS || '').split(',').filter(Boolean) });
  const port = Number(process.env.PORT || 8787);
  app.server.listen(port, process.env.HOST || '127.0.0.1', () => console.log(`wwatcher http://${process.env.HOST || '127.0.0.1'}:${port}`));
  for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => app.close().then(() => process.exit(0)));
}
