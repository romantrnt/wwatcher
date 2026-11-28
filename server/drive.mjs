// Deliberately restricted to public Drive files; no client URL, cookies or credentials reach upstream.
const HOSTS = new Set(['drive.google.com', 'drive.usercontent.google.com']);
const TYPES = new Set(['video/mp4', 'video/webm', 'video/ogg']);
export const DRIVE_LIMITS = Object.freeze({fileBytes:64*1024*1024,rangeBytes:8*1024*1024,timeoutMs:30000,redirects:3,streams:8,roomStreams:3});
export class DriveError extends Error {
  constructor(code,status=502,total){super(code);this.code=code;this.status=status;this.total=total;}
}
export function trustedDriveURL(value) {
  let u;try{u=new URL(value);}catch{throw new DriveError('drive_redirect');}
  if(u.protocol!=='https:'||!HOSTS.has(u.hostname)||u.port||u.username||u.password||u.hash)throw new DriveError('drive_redirect');
  return u;
}
export function parseRange(value,total,maxBytes=DRIVE_LIMITS.rangeBytes) {
  if(value===undefined)return {start:0,end:Math.min(total,maxBytes)-1};
  const m=/^bytes=(\d*)-(\d*)$/.exec(value);
  if(!m||(!m[1]&&!m[2]))throw new DriveError('drive_range',416,total);
  const a=m[1]?Number(m[1]):null,b=m[2]?Number(m[2]):null;
  if(a!==null&&!Number.isSafeInteger(a)||b!==null&&!Number.isSafeInteger(b)||a===null&&b===0)throw new DriveError('drive_range',416,total);
  const start=a===null?Math.max(0,total-b):a;
  const end=a===null?total-1:Math.min(b??total-1,total-1);
  if(start>=total||end<start)throw new DriveError('drive_range',416,total);
  return {start,end:Math.min(end,start+maxBytes-1)};
}
function videoSignature(bytes,type) {
  if(type==='video/mp4')return bytes.length>=12&&bytes.subarray(4,8).toString()==='ftyp';
  if(type==='video/webm')return bytes.length>=4&&bytes.readUInt32BE(0)===0x1a45dfa3;
  return bytes.length>=4&&bytes.subarray(0,4).toString()==='OggS';
}
export function createDriveRelay({fetchUpstream=globalThis.fetch,limits=DRIVE_LIMITS}={}) {
  let active=0;const perRoom=new Map();
  async function open(fileId,range,signal) {
    let url=new URL('https://drive.usercontent.google.com/download');
    url.searchParams.set('id',fileId);url.searchParams.set('export','download');
    for(let redirects=0;;redirects++) {
      trustedDriveURL(url.href);
      const upstream=await fetchUpstream(url.href,{method:'GET',redirect:'manual',credentials:'omit',signal,headers:{Accept:'video/mp4, video/webm, video/ogg','Accept-Encoding':'identity',Range:range}});
      if([301,302,303,307,308].includes(upstream.status)) {
        await upstream.body?.cancel();
        const location=upstream.headers.get('location');
        if(!location||redirects>=limits.redirects)throw new DriveError('drive_redirect');
        try{url=trustedDriveURL(new URL(location,url).href);}catch{throw new DriveError('drive_redirect');}
        continue;
      }
      return upstream;
    }
  }
  function metadata(upstream) {
    const type=upstream.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    if([401,403,404].includes(upstream.status)||upstream.status===200&&!TYPES.has(type))throw new DriveError('drive_access',403);
    if(upstream.status!==206)throw new DriveError('drive_range_unsupported');
    if(!TYPES.has(type)||upstream.headers.get('content-encoding')&&!['identity'].includes(upstream.headers.get('content-encoding')))throw new DriveError('drive_access',403);
    const m=/^bytes (\d+)-(\d+)\/(\d+)$/.exec(upstream.headers.get('content-range')||'');
    const length=Number(upstream.headers.get('content-length'));
    if(!m)throw new DriveError('drive_bad_response');
    const [start,end,total]=m.slice(1).map(Number);
    if(![start,end,total,length].every(Number.isSafeInteger)||start<0||end<start||end>=total||length!==end-start+1)throw new DriveError('drive_bad_response');
    if(total>limits.fileBytes||length>limits.rangeBytes)throw new DriveError('drive_size',413);
    return {type,start,end,total,length};
  }
  return async function relay(req,res,{roomId,fileId,authorized}) {
    if(!/^[A-Za-z0-9_-]{20,128}$/.test(fileId))throw new DriveError('drive_file',400);
    if(active>=limits.streams||(perRoom.get(roomId)||0)>=limits.roomStreams)throw new DriveError('drive_busy',429);
    // Reject multipart/malformed ranges before any upstream work.
    if(req.headers.range!==undefined&&!/^bytes=(?:\d+-\d*|-\d+)$/.test(req.headers.range))throw new DriveError('drive_range',416);
    active++;perRoom.set(roomId,(perRoom.get(roomId)||0)+1);
    const abort=new AbortController();
    const timer=setTimeout(()=>abort.abort(new Error('drive_timeout')),limits.timeoutMs);
    const closed=()=>abort.abort(new Error('drive_closed'));
    res.on('close',closed);
    let upstream,reader;
    try {
      // Probe the actual public file, including its signature and full size, before serving any range.
      upstream=await open(fileId,'bytes=0-31',abort.signal);
      const info=metadata(upstream);
      if(info.start!==0||info.end!==Math.min(31,info.total-1))throw new DriveError('drive_bad_response');
      const probe=upstream.body.getReader();let size=0;const probeParts=[];
      try{for(;;){const chunk=await probe.read();if(chunk.done)break;size+=chunk.value.length;if(size>info.length)throw new DriveError('drive_bad_response');probeParts.push(Buffer.from(chunk.value));}}finally{await probe.cancel();}
      const prefix=Buffer.concat(probeParts);
      if(prefix.length!==info.length||!videoSignature(prefix,info.type))throw new DriveError('drive_access',403);
      if(req.headers.range===undefined&&info.total>limits.rangeBytes)throw new DriveError('drive_range_required',416,info.total);
      const range=parseRange(req.headers.range,info.total,limits.rangeBytes);
      upstream=await open(fileId,`bytes=${range.start}-${range.end}`,abort.signal);
      const body=metadata(upstream);
      if(body.start!==range.start||body.end!==range.end||body.total!==info.total||body.type!==info.type)throw new DriveError('drive_bad_response');
      if(!authorized())throw new DriveError('drive_expired',403);
      reader=upstream.body.getReader();
      // Read before committing headers. HTML from an access/confirmation page is never relabelled video.
      let first=await reader.read();const parts=[];let firstBytes=0;
      while(!first.done){parts.push(Buffer.from(first.value));firstBytes+=first.value.length;if(firstBytes>=Math.min(32,body.length))break;first=await reader.read();}
      const bytes=Buffer.concat(parts);
      if(!bytes.length||bytes.length>body.length||/^\s*<(?:!doctype|html|head|body)/i.test(bytes.subarray(0,128).toString()))throw new DriveError('drive_access',403);
      const compared=Math.min(prefix.length,body.length);
      if(body.start===0&&!bytes.subarray(0,compared).equals(prefix.subarray(0,compared)))throw new DriveError('drive_access',403);
      res.writeHead(req.headers.range===undefined?200:206,{'Content-Type':body.type,'Content-Length':body.length,...(req.headers.range===undefined?{}:{'Content-Range':`bytes ${body.start}-${body.end}/${body.total}`}),'Accept-Ranges':'bytes','Cache-Control':'private, no-store','Cross-Origin-Resource-Policy':'same-origin'});
      let sent=0;
      async function write(chunk) {
        if(!authorized())throw new DriveError('drive_expired',403);
        sent+=chunk.length;if(sent>body.length||sent>limits.rangeBytes)throw new DriveError('drive_size',413);
        if(!res.write(chunk))await new Promise((resolve,reject)=>{
          const clean=()=>{res.off('drain',done);res.off('close',fail);res.off('error',fail);};
          const done=()=>{clean();resolve();};const fail=()=>{clean();reject(new DriveError('drive_closed'));};
          res.once('drain',done);res.once('close',fail);res.once('error',fail);
        });
      }
      await write(bytes);
      for(;;){const chunk=await reader.read();if(chunk.done)break;await write(chunk.value);}
      if(sent!==body.length)throw new DriveError('drive_bad_response');
      res.end();
    }catch(error){
      if(res.headersSent)res.destroy();
      else if(!res.destroyed){
        const e=error instanceof DriveError?error:new DriveError(abort.signal.aborted?'drive_timeout':'drive_upstream',abort.signal.aborted?504:502);
        res.writeHead(e.status,{'Content-Type':'application/json','Cache-Control':'no-store',...(e.total?{'Content-Range':`bytes */${e.total}`}:{})});
        res.end(JSON.stringify({error:e.code}));
      }
    }finally{
      clearTimeout(timer);res.off('close',closed);abort.abort();
      try{if(reader)await reader.cancel();else await upstream?.body?.cancel();}catch{}
      active--;const left=perRoom.get(roomId)-1;if(left)perRoom.set(roomId,left);else perRoom.delete(roomId);
    }
  };
}
