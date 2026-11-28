package io.github.romantrnt.wwatcher;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

final class Releases {
 static final String ORIGIN = "https://github.com/romantrnt/wwatcher/releases";
 static final String BUILD_TAG = "v0.1.0-rc.1";
 private static final String API = "https://api.github.com/repos/romantrnt/wwatcher/releases?per_page=30";
 private static final Pattern TAG = Pattern.compile("v?(0|[1-9]\\d{0,7})\\.(0|[1-9]\\d{0,7})\\.(0|[1-9]\\d{0,7})(?:-(alpha|beta|rc)\\.(0|[1-9]\\d{0,7}))?");
 static int[] version(String tag) {
  Matcher m=TAG.matcher(tag);
  if(!m.matches()) return null;
  String stage=m.group(4);
  return new int[]{Integer.parseInt(m.group(1)),Integer.parseInt(m.group(2)),Integer.parseInt(m.group(3)),
   stage==null ? 3 : stage.equals("rc") ? 2 : stage.equals("beta") ? 1 : 0,
   m.group(5)==null ? 0 : Integer.parseInt(m.group(5))};
 }
 private static int compare(int[] a,int[] b) {
  for(int i=0;i<a.length;i++) if(a[i]!=b[i]) return Integer.compare(a[i],b[i]);
  return 0;
 }
 static final class Result {
  final String tag; final String download; final boolean newer;
  Result(String tag,String download,boolean newer){this.tag=tag;this.download=download;this.newer=newer;}
 }
 static Result best(JSONArray list) {
  int[] installed=version(BUILD_TAG), newest=null;
  Result result=null;
  for(int i=0;i<list.length();i++) {
   JSONObject r=list.optJSONObject(i); if(r==null) continue;
   String tag=r.optString("tag_name");
   int[] v=version(tag);
   if(v==null || r.optBoolean("draft",true) || (installed[3]==3 && (r.optBoolean("prerelease") || v[3]<3)) || (newest!=null && compare(v,newest)<=0)) continue;
   String name="wwatcher-"+v[0]+"."+v[1]+"."+v[2]+"-android-release.apk";
   String download=ORIGIN+"/download/"+tag+"/"+name;
   JSONArray assets=r.optJSONArray("assets"); if(assets==null) continue;
   for(int j=0;j<assets.length();j++) {
    JSONObject a=assets.optJSONObject(j);
    if(a!=null && name.equals(a.optString("name")) && download.equals(a.optString("browser_download_url")) && "uploaded".equals(a.optString("state")) && a.optLong("size")>0) {
     newest=v; result=new Result(tag,download,compare(v,installed)>0); break;
    }
   }
  }
  return result;
 }
 static Result check() throws Exception {
  HttpURLConnection c=(HttpURLConnection)new URL(API).openConnection();
  try {
   c.setConnectTimeout(5000); c.setReadTimeout(5000); c.setInstanceFollowRedirects(false);
   c.setRequestProperty("Accept","application/vnd.github+json");
   c.setRequestProperty("User-Agent","wwatcher/"+BUILD_TAG);
   if(c.getResponseCode()!=200) throw new IllegalStateException("Cannot read releases");
   try(InputStream in=c.getInputStream();ByteArrayOutputStream bytes=new ByteArrayOutputStream()) {
    byte[] buffer=new byte[8192];
    for(int n;(n=in.read(buffer))!=-1;) {
     if(bytes.size()+n>1_000_000) throw new IllegalStateException("Release list too large");
     bytes.write(buffer,0,n);
    }
    return best(new JSONArray(new String(bytes.toByteArray(),StandardCharsets.UTF_8)));
   }
  } finally {c.disconnect();}
 }
}
