package io.github.romantrnt.wwatcher;

import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;
import java.util.ArrayDeque;
import org.json.JSONObject;

/** Origin-checked data transport; no Java object is exposed to the remote page. */
final class RoomBridge {
 interface Origin {boolean own(String url);}
 interface Sink {void state(JSONObject value);void reply(JSONObject value);void unavailable(String code);}
 private final WebView web;
 private final Origin origin;
 private final Sink sink;
 private final RoomContract contract;
 private final Handler handler=new Handler(Looper.getMainLooper());
 private final ArrayDeque<JSONObject> queue=new ArrayDeque<>();
 private long generation,pollId,commandId;
 private boolean running,polling,commanding,unavailable;
 private int missing;
 RoomBridge(WebView web,Origin origin,Sink sink) throws Exception {
  this.web=web;this.origin=origin;this.sink=sink;contract=new RoomContract(web.getContext());
 }
 void start(){stop();running=true;missing=0;unavailable=false;poll();}
 void stop(){running=false;generation++;pollId++;commandId++;polling=false;commanding=false;queue.clear();handler.removeCallbacksAndMessages(null);}
 private boolean current(long revision,String url){return running&&revision==generation&&url!=null&&url.equals(web.getUrl())&&origin.own(url);}
 private void schedule(){if(running)handler.postDelayed(this::poll,500);}
 private void poll(){
  if(!running||polling)return;String url=web.getUrl();if(url==null||!origin.own(url)){stop();return;}
  final long revision=generation,id=++pollId;polling=true;
  handler.postDelayed(()->{if(!current(revision,url)||id!=pollId)return;pollId++;polling=false;miss();schedule();},1500);
  web.evaluateJavascript("(()=>{const c=window.wwatcherClient;if(!c)return null;c.attach();return c.snapshot();})()",raw->{
   if(!current(revision,url)||id!=pollId)return;pollId++;polling=false;
   JSONObject state=contract.parse("snapshot",raw);
   if(state!=null&&state.optBoolean("attached",false)){missing=0;unavailable=false;sink.state(state);}else miss();
   schedule();
  });
 }
 private void miss(){if(++missing>=20&&!unavailable){unavailable=true;sink.unavailable("NOT_READY");}}
 void command(JSONObject request){
  if(!contract.valid("request",request)){sink.reply(failure(request,"INVALID_REQUEST"));return;}
  if(!running||web.getUrl()==null||!origin.own(web.getUrl())){sink.reply(failure(request,"OFFLINE"));return;}
  if(queue.size()>=16){sink.reply(failure(request,"ACTION_FAILED"));return;}
  // Copy before enqueue so a mutable UI object cannot change an already validated command.
  try{queue.addLast(new JSONObject(request.toString()));pump();}catch(Exception ignored){sink.reply(failure(request,"INVALID_REQUEST"));}
 }
 private void pump(){
  if(commanding||!running||queue.isEmpty())return;
  JSONObject request=queue.removeFirst();String url=web.getUrl();
  if(url==null||!origin.own(url)){sink.reply(failure(request,"OFFLINE"));stop();return;}
  final long revision=generation,id=++commandId;commanding=true;
  handler.postDelayed(()->{
   if(!current(revision,url)||id!=commandId)return;commandId++;commanding=false;sink.reply(failure(request,"ACTION_FAILED"));pump();
  },2000);
  String data=JSONObject.quote(request.toString());
  web.evaluateJavascript("(()=>{const c=window.wwatcherClient;return c?c.command(JSON.parse("+data+")):null;})()",raw->{
   if(!current(revision,url)||id!=commandId)return;commandId++;commanding=false;
   JSONObject reply=contract.parse("reply",raw);
   if(reply==null||!request.optString("requestId").equals(reply.optString("requestId")))reply=failure(request,"ACTION_FAILED");
   sink.reply(reply);pump();
  });
 }
 private JSONObject failure(JSONObject request,String code){
  JSONObject value=new JSONObject();String id=request==null?"":request.optString("requestId","");
  if(!id.matches("[A-Za-z0-9_-]{1,64}"))id="";
  try{value.put("version",1).put("requestId",id).put("ok",false).put("code",code).put("message","").put("pending",false);}catch(Exception ignored){}
  return value;
 }
}
