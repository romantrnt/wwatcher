package io.github.romantrnt.wwatcher;

import android.content.Context;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import org.json.JSONArray;
import org.json.JSONObject;

/** Data validation only: this class grants no WebView or OS capability. */
final class RoomContract {
 private final JSONObject definitions;
 RoomContract(Context context) throws Exception {
  try(java.io.InputStream input=context.getAssets().open("room-client-v1.schema.json")){
   java.io.ByteArrayOutputStream data=new java.io.ByteArrayOutputStream();byte[] buffer=new byte[4096];int n;
   while((n=input.read(buffer))!=-1){data.write(buffer,0,n);if(data.size()>131072)throw new IllegalArgumentException("Room contract too large");}
   definitions=new JSONObject(data.toString("UTF-8")).getJSONObject("$defs");
  }
 }
 JSONObject parse(String kind,String raw){
  try {
   if(raw==null||raw.length()>524288||!boundedJson(raw))return null;
   JSONObject value=new JSONObject(raw);return valid(kind,value)?value:null;
  }catch(Exception ignored){return null;}
 }
 boolean valid(String kind,JSONObject value){
  try{return value!=null&&value.toString().getBytes(StandardCharsets.UTF_8).length<=("snapshot".equals(kind)?524288:32768)&&matches(definitions.getJSONObject(kind),value,0);}catch(Exception ignored){return false;}
 }
 private boolean boundedJson(String text){
  int depth=0;boolean quoted=false,escaped=false;
  for(int i=0;i<text.length();i++){
   char c=text.charAt(i);
   if(quoted){if(escaped)escaped=false;else if(c=='\\')escaped=true;else if(c=='"')quoted=false;}
   else if(c=='"')quoted=true;
   else if(c=='{'||c=='['){if(++depth>20)return false;}
   else if(c=='}'||c==']'){if(--depth<0)return false;}
  }
  return !quoted&&depth==0;
 }
 private boolean matches(JSONObject rule,Object value,int depth) throws Exception {
  if(depth>16)return false;
  if(rule.has("$ref")){
   String ref=rule.getString("$ref");if(!ref.matches("^#/\\$defs/[A-Za-z]+$"))return false;
   return matches(definitions.getJSONObject(ref.substring(8)),value,depth+1);
  }
  if(rule.has("oneOf")){JSONArray choices=rule.getJSONArray("oneOf");int count=0;for(int i=0;i<choices.length();i++)if(matches(choices.getJSONObject(i),value,depth+1))count++;if(count!=1)return false;}
  if(rule.has("anyOf")){JSONArray choices=rule.getJSONArray("anyOf");boolean found=false;for(int i=0;i<choices.length();i++)if(matches(choices.getJSONObject(i),value,depth+1))found=true;if(!found)return false;}
  if(rule.has("const")&&!rule.get("const").equals(value))return false;
  if(rule.has("enum")){JSONArray choices=rule.getJSONArray("enum");boolean found=false;for(int i=0;i<choices.length();i++)if(choices.get(i).equals(value))found=true;if(!found)return false;}
  String type=rule.optString("type","");
  if(type.equals("null")&&value!=JSONObject.NULL)return false;
  if(type.equals("boolean")&&!(value instanceof Boolean))return false;
  if(type.equals("string")){
   if(!(value instanceof String))return false;String text=(String)value;
   if(text.length()>rule.optInt("maxLength",Integer.MAX_VALUE)||text.length()<rule.optInt("minLength",0))return false;
   if(rule.has("pattern")&&!java.util.regex.Pattern.compile(rule.getString("pattern")).matcher(text).find())return false;
  }
  if(type.equals("number")||type.equals("integer")){
   if(!(value instanceof Number))return false;double number=((Number)value).doubleValue();
   if(!Double.isFinite(number)||(type.equals("integer")&&(number!=Math.rint(number)||Math.abs(number)>9007199254740991d))||number<rule.optDouble("minimum",Double.NEGATIVE_INFINITY)||number>rule.optDouble("maximum",Double.POSITIVE_INFINITY))return false;
  }
  if(type.equals("array")){
   if(!(value instanceof JSONArray))return false;JSONArray array=(JSONArray)value;
   if(array.length()>rule.optInt("maxItems",Integer.MAX_VALUE))return false;
   for(int i=0;i<array.length();i++)if(!matches(rule.getJSONObject("items"),array.get(i),depth+1))return false;
  }
  if(type.equals("object")){
   if(!(value instanceof JSONObject))return false;JSONObject object=(JSONObject)value;
   if(object.length()<rule.optInt("minProperties",0))return false;
   JSONArray required=rule.optJSONArray("required");if(required!=null)for(int i=0;i<required.length();i++)if(!object.has(required.getString(i)))return false;
   JSONObject properties=rule.optJSONObject("properties");
   for(Iterator<String> keys=object.keys();keys.hasNext();){String key=keys.next();
    if(properties==null||!properties.has(key)){if(!rule.optBoolean("additionalProperties",true))return false;}
    else if(!matches(properties.getJSONObject(key),object.get(key),depth+1))return false;
   }
  }
  return true;
 }
}
