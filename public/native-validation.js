/** Small data-only validator for the fixed native v1 schema; no code generation or external refs. */
export function matchesSchema(rule,value,root=rule,depth=0){
 if(depth>20||!rule||typeof rule!=='object')return false;
 const check=(r,v=value)=>matchesSchema(r,v,root,depth+1);
 if(rule.$ref){if(!rule.$ref.startsWith('#/'))return false;let target=root;for(const key of rule.$ref.slice(2).split('/'))target=target?.[key];return Boolean(target)&&check(target);}
 if(rule.const!==undefined&&value!==rule.const)return false;
 if(rule.enum&&!rule.enum.includes(value))return false;
 if(rule.oneOf&&rule.oneOf.filter(r=>check(r)).length!==1)return false;
 if(rule.anyOf&&!rule.anyOf.some(r=>check(r)))return false;
 if(rule.type==='null')return value===null;
 if(rule.type==='boolean'&&typeof value!=='boolean')return false;
 if(rule.type==='string'){
  if(typeof value!=='string'||value.length>(rule.maxLength??Infinity)||value.length<(rule.minLength??0))return false;
  if(rule.pattern&&!new RegExp(rule.pattern).test(value))return false;
 }
 if(rule.type==='number'||rule.type==='integer'){
  if(typeof value!=='number'||!Number.isFinite(value)||(rule.type==='integer'&&!Number.isSafeInteger(value))||value<(rule.minimum??-Infinity)||value>(rule.maximum??Infinity))return false;
 }
 if(rule.type==='array')return Array.isArray(value)&&value.length<=(rule.maxItems??Infinity)&&value.every(v=>check(rule.items,v));
 if(rule.type==='object'){
  if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))return false;
  const keys=Object.keys(value),props=rule.properties||{};
  if(keys.length<(rule.minProperties??0)||(rule.required||[]).some(k=>!Object.hasOwn(value,k)))return false;
  if(rule.additionalProperties===false&&keys.some(k=>!Object.hasOwn(props,k)))return false;
  if(keys.some(k=>Object.hasOwn(props,k)&&!check(props[k],value[k])))return false;
 }
 return true;
}
