import copy from '../ui/native-copy.json' with {type:'json'};
export const validNativeLanguage=value=>['ru','en','zh'].includes(value);
export function nativeText(value,language){
 if(typeof value!=='string'||!value)return value;
 const title=text=>language==='zh'?text:text.replace(/^\p{Ll}/u,c=>c.toLocaleUpperCase(language==='en'?'en':'ru'));
 for(const[key,translations]of Object.entries(copy)){
  const translated=language==='ru'?key:translations[language];if(!translated)continue;
  if(key.toLowerCase()===value.toLowerCase())return title(translated);
  if(key.includes('%s')){const[start,end]=key.split('%s');if(value.toLowerCase().startsWith(start.toLowerCase())&&value.endsWith(end)&&value.length>=start.length+end.length)return title(translated.replace('%s',value.slice(start.length,end.length?-end.length:undefined)));}
 }
 return value;
}
