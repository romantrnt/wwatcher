function validUrl(raw) {
 try { const u=new URL(raw); if(u.username || u.password || !((u.protocol==='https:') || (u.protocol==='http:' && ['localhost','127.0.0.1','[::1]'].includes(u.hostname))))return null;u.hash='';return u.href; } catch{return null;}
}
function sameOrigin(base,url) {try{return Boolean(base)&&new URL(base).origin===new URL(url).origin;}catch{return false;}}
module.exports={validUrl,sameOrigin};
