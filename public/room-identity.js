/** Durable same-origin room identity, with one active document per bearer credential. */
const validToken=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{24}$/.test(value);
export async function createRoomIdentity(roomId,{scope=window}={}) {
  if(!/^[A-Za-z0-9_-]{24}$/.test(roomId))throw new Error('Invalid room identity');
  const sessionKey='room-member:'+roomId,storedKey='wwatcher-room-member:'+roomId,secondaryKey='room-member-secondary:'+roomId;
  let localUsable=true;
  const read=(storage,key)=>{try{return scope[storage].getItem(key);}catch{if(storage==='localStorage')localUsable=false;return null;}};
  const write=(storage,key,value)=>{try{value===null?scope[storage].removeItem(key):scope[storage].setItem(key,value);return true;}catch{if(storage==='localStorage')localUsable=false;return false;}};
  let token=read('sessionStorage',sessionKey);if(!validToken(token)){token=null;write('sessionStorage',sessionKey,null);}
  const initialToken=token;
  let primary=false,closed=false,locksUsable=Boolean(scope.isSecureContext&&scope.navigator?.locks&&scope.crypto?.subtle),leasedToken=null,tokenRelease=null;
  const releases=new Set();
  const releaseAll=()=>{closed=true;for(const release of [...releases])release();};
  scope.addEventListener('pagehide',releaseAll,{once:true});
  // A restored frozen document no longer owns its released leases. Re-enter through normal boot.
  scope.addEventListener('pageshow',event=>{if(event.persisted)scope.location.reload();});
  async function hold(name){
    if(closed||!locksUsable)return null;
    return await new Promise(resolve=>{
      scope.navigator.locks.request(name,{ifAvailable:true},async lock=>{
        if(!lock||closed){resolve(null);return;}
        let release;const done=new Promise(finish=>{release=()=>{releases.delete(release);finish();};});releases.add(release);resolve(release);await done;
      }).catch(()=>{locksUsable=false;resolve(null);});
    });
  }
  async function claim(value){
    if(value===leasedToken)return true;
    const digest=await scope.crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
    const hash=[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');
    const release=await hold('wwatcher:member:'+roomId+':'+hash);if(!release)return false;
    tokenRelease?.();tokenRelease=release;leasedToken=value;return true;
  }
  function remembered(){
    const raw=read('localStorage',storedKey);if(!raw)return null;
    try{const value=JSON.parse(raw);if(value.v===1&&validToken(value.token))return value.token;}catch{}
    write('localStorage',storedKey,null);return null;
  }
  if(locksUsable){
    const saved=remembered(),secondary=read('sessionStorage',secondaryKey)==='1';
    // A secondary document remains secondary even after the primary closes or it reloads.
    if(!secondary&&(!initialToken||!saved||initialToken===saved))primary=Boolean(await hold('wwatcher:primary:'+roomId));
    if(locksUsable){
      if(primary)token=initialToken||saved;
      else {write('sessionStorage',secondaryKey,'1');if(token===saved)token=null;}
      if(token&&!await claim(token))token=null;
    }
    if(!locksUsable){for(const release of [...releases])release();primary=false;token=initialToken;}
    else if(primary)write('sessionStorage',secondaryKey,null);
    write('sessionStorage',sessionKey,token);
  }
  return {
    get token(){return token;},
    get persistent(){return primary&&locksUsable&&localUsable;},
    remember(value){
      if(closed||!validToken(value))return;
      token=value;write('sessionStorage',sessionKey,value);
      if(primary&&locksUsable&&localUsable)write('localStorage',storedKey,JSON.stringify({v:1,token:value}));
      if(locksUsable)void claim(value).catch(()=>{});
    },
    forget(){
      if(primary&&remembered()===token)write('localStorage',storedKey,null);
      token=null;write('sessionStorage',sessionKey,null);tokenRelease?.();tokenRelease=null;leasedToken=null;
    },
    release:releaseAll,
  };
}
