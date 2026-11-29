import{readFile,writeFile}from'node:fs/promises';
const copy=JSON.parse(await readFile(new URL('../ui/native-copy.json',import.meta.url),'utf8'));
const quote=value=>JSON.stringify(value).replaceAll('\\u2028','\\u2028');
const rows=Object.entries(copy).map(([ru,other])=>'  {'+[ru,other.en,other.zh].map(quote).join(',')+'}').join(',\n');
const code=`package io.github.romantrnt.wwatcher;
/** Generated from ui/native-copy.json. Presentation only. */
final class NativeStrings {
 private static final String[][] TEXT={
${rows}
 };
 static String translate(String value,String language){
  if(value==null||value.isEmpty()||"ru".equals(language))return value;
  int column="zh".equals(language)?2:1;
  for(String[] row:TEXT){
   if(row[0].equalsIgnoreCase(value))return row[column];
   int at=row[0].indexOf("%s");
   if(at>=0){String start=row[0].substring(0,at),end=row[0].substring(at+2);if(value.length()>=start.length()+end.length()&&value.regionMatches(true,0,start,0,start.length())&&value.endsWith(end))return row[column].replace("%s",value.substring(start.length(),value.length()-end.length()));}
  }
  return value;
 }
}
`;
await writeFile(new URL('../native/android/app/src/main/java/io/github/romantrnt/wwatcher/NativeStrings.java',import.meta.url),code);

const shared=await readFile(new URL('../public/native-copy.js',import.meta.url),'utf8');
const cjs='// Generated from ui/native-copy.json and public/native-copy.js.\nconst copy='+JSON.stringify(copy)+';\n'+shared.slice(shared.indexOf('export const')).replaceAll('export ','')+'\nmodule.exports={translate:nativeText,validNativeLanguage};\n';
await writeFile(new URL('../native/desktop/native-copy.cjs',import.meta.url),cjs);
