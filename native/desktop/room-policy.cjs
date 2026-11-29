const {fileURLToPath}=require('node:url');
const schema=require('./room-client-v1.schema.json');
const {validUrl}=require('./policy.cjs');

// Validate the bounded subset used by our checked-in bridge schema.
function matches(rule,value,depth=0){
 if(depth>16||!rule||typeof rule!=='object')return false;
 if(rule.$ref){const key=/^#\/\$defs\/([A-Za-z]+)$/.exec(rule.$ref)?.[1];return Boolean(key)&&matches(schema.$defs[key],value,depth+1);}
 if(rule.oneOf&&rule.oneOf.filter(r=>matches(r,value,depth+1)).length!==1)return false;
 if(rule.anyOf&&!rule.anyOf.some(r=>matches(r,value,depth+1)))return false;
 if(Object.hasOwn(rule,'const')&&value!==rule.const)return false;
 if(rule.enum&&!rule.enum.includes(value))return false;
 if(rule.type==='null'&&value!==null)return false;
 if(rule.type==='boolean'&&typeof value!=='boolean')return false;
 if(rule.type==='string'){
  if(typeof value!=='string'||value.length>(rule.maxLength??Infinity)||value.length<(rule.minLength??0))return false;
  if(rule.pattern&&!new RegExp(rule.pattern).test(value))return false;
 }
 if(rule.type==='number'||rule.type==='integer'){
  if(typeof value!=='number'||!Number.isFinite(value)||(rule.type==='integer'&&!Number.isSafeInteger(value))||value<(rule.minimum??-Infinity)||value>(rule.maximum??Infinity))return false;
 }
 if(rule.type==='array'){
  if(!Array.isArray(value)||value.length>(rule.maxItems??Infinity)||!value.every(v=>matches(rule.items,v,depth+1)))return false;
 }
 if(rule.type==='object'){
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  if(Object.keys(value).length<(rule.minProperties??0)||(rule.required||[]).some(k=>!Object.hasOwn(value,k)))return false;
  for(const key of Object.keys(value)){
   if(!Object.hasOwn(rule.properties||{},key)){if(rule.additionalProperties===false)return false;}
   else if(!matches(rule.properties[key],value[key],depth+1))return false;
  }
 }
 return true;
}
function valid(kind,value){
 try{return Buffer.byteLength(JSON.stringify(value),'utf8')<=(kind==='snapshot'?524288:32768)&&matches(schema.$defs[kind],value);}catch{return false;}
}
function trusted(event,contents,file){
 try{return !contents.isDestroyed()&&event.sender===contents&&event.senderFrame===contents.mainFrame&&fileURLToPath(event.senderFrame.url)===file&&fileURLToPath(contents.getURL())===file;}catch{return false;}
}
function bounds(value,width,height,zoom=1){
 if(!value||typeof value!=='object'||Array.isArray(value)||value.visible!==true)return null;
 if(Object.keys(value).some(k=>!['x','y','width','height','visible'].includes(k)))return null;
 if(![value.x,value.y,value.width,value.height,width,height,zoom].every(Number.isFinite)||zoom<0.25||zoom>5)return null;
 const x=value.x*zoom,y=value.y*zoom,w=value.width*zoom,h=value.height*zoom;
 if(x<0||y<0||w<1||h<1||x+w>width+1||y+h>height+1)return null;
 return{x:Math.floor(x),y:Math.floor(y),width:Math.min(width-Math.floor(x),Math.ceil(w)),height:Math.min(height-Math.floor(y),Math.ceil(h))};
}
function invite(snapshot,invitePath,engineURL){
 if(!snapshot||snapshot.route!=='room'||snapshot.room?.invitePath!==invitePath||!/^\/r\/[A-Za-z0-9_-]{24}$/.test(invitePath))return null;
 try{const base=validUrl(engineURL);if(!base)return null;const url=new URL(base);if(url.pathname.replace(/^\/room\//,'/r/').replace(/\/$/,'')!==invitePath)return null;return new URL(invitePath,url.origin).href;}catch{return null;}
}
module.exports={valid,trusted,bounds,invite};
