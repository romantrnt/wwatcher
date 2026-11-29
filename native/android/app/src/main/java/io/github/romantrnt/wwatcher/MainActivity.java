package io.github.romantrnt.wwatcher;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;
import com.google.android.material.bottomsheet.BottomSheetDialog;
import com.google.android.material.bottomsheet.BottomSheetBehavior;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.SystemClock;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import java.io.File;
import android.net.Uri;
import android.os.Bundle;
import android.net.http.SslError;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.util.Arrays;

public class MainActivity extends Activity {
 private static final String OFFICIAL = "https://170.168.16.240/";
 private WebView web;
 private StudioChrome chrome;
 private RoomScreen roomScreen;
 private RoomBridge roomBridge;
 private org.json.JSONObject roomState;
 private BottomSheetDialog settings;
 private long settingsShownAt;
 private boolean failed;
 private boolean updating;
 private boolean checkingUpdates, userRequestedCheck;
 private Updates.Candidate availableUpdate;
 private String updateResult="";
 private TextView updateNotice;
 private Button updateCheck,updateDownload;
 private final Handler updateHandler=new Handler(Looper.getMainLooper());
 private final Runnable startupCheck=()->checkForUpdates(true);
 private File stagedUpdate;
 private static final int UPDATE_PERMISSION=48, UPDATE_INSTALL=49;
 private String server = "";
 private PermissionRequest pendingMic;
 private View fullscreen;
 private WebChromeClient.CustomViewCallback fullscreenCallback;
 private final String PREF = "wwatcher";
 private String validate(String value) {
  try { Uri u=Uri.parse(value.trim()); if (!"https".equals(u.getScheme()) || u.getHost()==null || u.getHost().trim().isEmpty() || u.getUserInfo()!=null) return null; return u.toString(); } catch(Exception e) { return null; }
 }
 private int port(Uri u) { return u.getPort()==-1 ? 443 : u.getPort(); }
 private boolean ownOrigin(Uri u) { Uri base=Uri.parse(server); return "https".equals(u.getScheme()) && base.getHost()!=null && base.getHost().equalsIgnoreCase(u.getHost()) && port(base)==port(u); }
 @Override public void onCreate(Bundle state) {
  setTheme(R.style.Theme_Wwatcher_Native);
  super.onCreate(state);
  getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
  pruneUpdates();
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  web=new WebView(this);
  chrome=new StudioChrome(this,web,()->showSettings(null));
  roomScreen=new RoomScreen(this,web,new RoomScreen.Host(){
   public void command(org.json.JSONObject request){
    if(roomBridge==null)return;
    String type=request.optString("type"),url=web.getUrl();
    // A Material button does not create a Blink gesture. Honour an explicit app
    // Play/Unlock intent without changing microphone, TLS or room authority.
    if(("playPause".equals(type)||"unlock".equals(type))&&roomState!=null&&"room".equals(roomState.optString("route"))&&url!=null&&ownOrigin(Uri.parse(url)))web.getSettings().setMediaPlaybackRequiresUserGesture(false);
    roomBridge.command(request);
   }
   public void share(String invitePath){shareRoom(invitePath);}
   public void appSettings(){showSettings(null);}
   public void external(String url){if(Releases.ORIGIN.equals(url)||"https://github.com/romantrnt/wwatcher".equals(url))browser(url);}
   public void fullscreen(boolean enabled){roomFullscreen(enabled);}
  });
  setContentView(roomScreen);
  NativeUi.systemBars(getWindow(),roomScreen.themedContext());
  roomScreen.setOnApplyWindowInsetsListener((v,insets)->{
   v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
   boolean keyboard=android.os.Build.VERSION.SDK_INT>=30?insets.isVisible(WindowInsets.Type.ime()):insets.getSystemWindowInsetBottom()>Math.round(160*getResources().getDisplayMetrics().density);
   roomScreen.setImeVisible(keyboard);return insets;
  });
  web.setBackgroundColor(chrome.base);
  WebSettings s=web.getSettings(); s.setUserAgentString(s.getUserAgentString()+" wwatcher/android"); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW); s.setMediaPlaybackRequiresUserGesture(false);
  CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
  web.setWebViewClient(new WebViewClient() {
   @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap icon){roomState=null;view.setVisibility(View.INVISIBLE);if(roomBridge!=null)roomBridge.stop();}
   @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest r) {
    if(!r.isForMainFrame()) return false;
    if(ownOrigin(r.getUrl())) return false;
    if(Releases.ORIGIN.equals(r.getUrl().toString())) { showSettings(null); return true; }
    if("https".equals(r.getUrl().getScheme()) || "http".equals(r.getUrl().getScheme())) { new MaterialAlertDialogBuilder(NativeUi.themed(uiContext())).setTitle(tr("Открыть в браузере?")).setMessage(r.getUrl().toString()).setNegativeButton(tr("Отмена"),null).setPositiveButton(tr("Открыть"),(d,w)->{try { startActivity(new Intent(Intent.ACTION_VIEW,r.getUrl())); } catch(Exception ignored){}}).show(); }
    return true;
   }
   @Override public void onPageFinished(WebView view,String url) {if(ownOrigin(Uri.parse(url))){applyUiLanguage(0);if(roomBridge!=null)roomBridge.start();else offline("Не удалось открыть сервер. Проверь соединение или выбери другой адрес.");}}
   @Override public void onReceivedError(WebView view,WebResourceRequest r,WebResourceError e) {
    if(r.isForMainFrame() && ownOrigin(r.getUrl())) offline("Не удалось открыть сервер. Проверь соединение или выбери другой адрес.");
   }
   @Override public void onReceivedHttpError(WebView view,WebResourceRequest r,WebResourceResponse e) {
    if(r.isForMainFrame() && ownOrigin(r.getUrl()) && e.getStatusCode()>=500) offline("Сервер временно недоступен. Попробуй ещё раз.");
   }
   @Override public void onReceivedSslError(WebView view,SslErrorHandler handler,SslError error) {
    handler.cancel();
    if(ownOrigin(Uri.parse(error.getUrl())) && error.getUrl().equals(view.getUrl())) offline("Не удалось проверить сертификат сервера.");
   }
  });
  web.setWebChromeClient(new WebChromeClient() {
   @Override public void onPermissionRequest(PermissionRequest r) {
    runOnUiThread(()->{
     if(!ownOrigin(r.getOrigin()) || !Arrays.equals(r.getResources(),new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE}) || pendingMic!=null) { r.deny(); return; }
     pendingMic=r;
     new MaterialAlertDialogBuilder(NativeUi.themed(uiContext())).setTitle(tr("Разрешить микрофон?")).setMessage(tr("Только для разговора в комнате на "+r.getOrigin())).setNegativeButton(tr("Нет"),(d,w)->finishMic(false)).setOnCancelListener(d->finishMic(false)).setPositiveButton(tr("Разрешить"),(d,w)->{ if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED) finishMic(true); else requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 7); }).show();
    });
   }
   @Override public void onPermissionRequestCanceled(PermissionRequest r) { if(pendingMic==r) pendingMic=null; }
   @Override public void onShowCustomView(View view,CustomViewCallback callback) { if(fullscreen!=null){callback.onCustomViewHidden();return;} fullscreen=view;fullscreenCallback=callback; ((android.widget.FrameLayout)getWindow().getDecorView()).addView(view,new android.widget.FrameLayout.LayoutParams(-1,-1)); roomScreen.setVisibility(View.GONE); }
   @Override public void onHideCustomView() { closeFullscreen(); }
  });
  try{roomBridge=new RoomBridge(web,url->ownOrigin(Uri.parse(url)),new RoomBridge.Sink(){
   public void state(org.json.JSONObject value){
    if(isFinishing()||isDestroyed()||getSharedPreferences(PREF,MODE_PRIVATE).getBoolean("ui_language_pending",false))return;
    failed=false;roomState=value;
    org.json.JSONObject preferences=value.optJSONObject("preferences");if(preferences!=null)NativeUi.setLanguage(MainActivity.this,preferences.optString("language"));
    web.setVisibility(View.VISIBLE);roomScreen.render(value);NativeUi.systemBars(getWindow(),roomScreen.themedContext());
   }
   public void reply(org.json.JSONObject value){if(!isFinishing()&&!isDestroyed())roomScreen.result(value);}
   public void unavailable(String code){offline("Не удалось открыть сервер. Проверь соединение или выбери другой адрес.");}
  });}catch(Exception ignored){roomBridge=null;}
  String saved=validate(getSharedPreferences(PREF,MODE_PRIVATE).getString("server",""));
  connect(saved==null ? OFFICIAL : saved, false);
  if(!UpdateTrust.PUBLIC_KEY_B64.isEmpty() && (getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE)==0)
   updateHandler.postDelayed(startupCheck,UpdateDiscovery.DELAY_MS);
 }
 private void finishMic(boolean allow) { if(pendingMic!=null) { if(allow && ownOrigin(pendingMic.getOrigin())) pendingMic.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE}); else pendingMic.deny(); pendingMic=null; } }
 @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results) { super.onRequestPermissionsResult(code,permissions,results); if(code==7) finishMic(results.length>0 && results[0]==PackageManager.PERMISSION_GRANTED); }
 private void closeFullscreen() { if(fullscreen!=null){((android.widget.FrameLayout)getWindow().getDecorView()).removeView(fullscreen);fullscreen=null;roomScreen.setVisibility(View.VISIBLE); if(fullscreenCallback!=null)fullscreenCallback.onCustomViewHidden();fullscreenCallback=null;} }
 private void roomFullscreen(boolean enabled){
  if(enabled)getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
  if(android.os.Build.VERSION.SDK_INT>=30){
   WindowInsetsController controller=getWindow().getInsetsController();if(controller!=null){controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);if(enabled)controller.hide(WindowInsets.Type.systemBars());else controller.show(WindowInsets.Type.systemBars());}
  }else{
   View decor=getWindow().getDecorView();int mask=View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY;
   decor.setSystemUiVisibility(enabled?decor.getSystemUiVisibility()|mask:decor.getSystemUiVisibility()&~mask);
  }
 }
 private void shareRoom(String path){
  if(path==null||!path.matches("/r/[A-Za-z0-9_-]{24}")||roomState==null||!"room".equals(roomState.optString("route")))return;
  org.json.JSONObject current=roomState.optJSONObject("room");String url=web.getUrl();
  if(current==null||!path.equals(current.optString("invitePath"))||url==null||!ownOrigin(Uri.parse(url)))return;
  String actual=Uri.parse(url).getPath();if(actual==null||!path.equals(actual.replaceFirst("^/room/","/r/").replaceFirst("/$","")))return;
  String invite=Uri.parse(server).buildUpon().encodedPath(path).clearQuery().fragment(null).build().toString();
  try{startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,invite),null));}catch(Exception ignored){}
 }
 private int dp(float value) { return Math.round(value*getResources().getDisplayMetrics().density); }
 private void connect(String url,boolean persist) {
  if (persist) getSharedPreferences(PREF,MODE_PRIVATE).edit().putString("server",url).apply();
  finishMic(false);
  if(roomBridge!=null)roomBridge.stop();roomState=null;
  web.getSettings().setMediaPlaybackRequiresUserGesture(false);
  server=url; failed=false; web.stopLoading(); web.loadUrl(url);
 }
 private void offline(String message) {
  if(isFinishing() || isDestroyed() || failed) return;
  failed=true; showSettings(message);
 }
 private void browser(String value) {
  try { startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(value))); }
  catch(Exception ignored) { Toast.makeText(this,tr("Не найден браузер"),Toast.LENGTH_SHORT).show(); }
 }
 private Button button(String label,View.OnClickListener click) {
  return NativeUi.button(uiContext(),label,click);
 }
 private TextView label(String text,int size) {return NativeUi.text(uiContext(),text,size);}
 private android.content.Context uiContext(){return roomScreen==null?this:roomScreen.themedContext();}
 private String tr(String text){return NativeUi.tr(this,text);}
 private void setUiLanguage(String code,String problem){
  ++settingsLanguageRead;
  if(!NativeUi.setLanguage(this,code))return;
  getSharedPreferences(PREF,MODE_PRIVATE).edit().putBoolean("ui_language_pending",true).apply();
  chrome.refreshLanguage();
  applyUiLanguage(0);
  if(settings!=null)settings.dismiss();renderSettings(problem);
 }
 private void applyUiLanguage(int attempt) {
  if(isFinishing() || isDestroyed() || !getSharedPreferences(PREF,MODE_PRIVATE).getBoolean("ui_language_pending",false))return;
  final String url=web.getUrl(),code=NativeUi.language(this);
  if(url==null || !ownOrigin(Uri.parse(url)))return;
  String quoted=org.json.JSONObject.quote(code);
  web.evaluateJavascript("(()=>{if(!window.wwatcherUI)return false;window.dispatchEvent(new CustomEvent('wwatcher:settings-change',{detail:{language:"+quoted+"}}));return document.documentElement.lang==="+quoted+"})()",result->{
   if(isFinishing() || isDestroyed() || !url.equals(web.getUrl()) || !code.equals(NativeUi.language(this)))return;
   if("true".equals(result))getSharedPreferences(PREF,MODE_PRIVATE).edit().putBoolean("ui_language_pending",false).apply();
   else if(attempt<50)updateHandler.postDelayed(()->applyUiLanguage(attempt+1),100);
  });
 }
 private long settingsLanguageRead;
 private void showSettings(String problem) {
  if(isFinishing() || isDestroyed())return;
  if(settings!=null && settings.isShowing() && problem==null)return;
  if(getSharedPreferences(PREF,MODE_PRIVATE).getBoolean("ui_language_pending",false)){applyUiLanguage(0);renderSettings(problem);return;}
  final String url=web==null?null:web.getUrl();
  if(failed || url==null || !ownOrigin(Uri.parse(url))){renderSettings(problem);return;}
  final long read=++settingsLanguageRead;
  updateHandler.postDelayed(()->{
   if(settingsLanguageRead!=read)return;
   ++settingsLanguageRead;renderSettings(problem);
  },600);
  web.evaluateJavascript("document.documentElement.lang",raw->{
   if(settingsLanguageRead!=read)return;
   ++settingsLanguageRead;
   if(isFinishing() || isDestroyed())return;
   if(url.equals(web.getUrl()) && ownOrigin(Uri.parse(url))) {
    try {
     Object code=new org.json.JSONTokener(raw).nextValue();
     if(code instanceof String && NativeUi.setLanguage(this,(String)code))chrome.refreshLanguage();
    }catch(Exception ignored){}
   }
   renderSettings(problem);
  });
 }
 private void renderSettings(String problem) {
  if(isFinishing() || isDestroyed()) return;
  if(settings!=null && settings.isShowing()) {if(problem==null) return; settings.dismiss();}
  long opened=SystemClock.elapsedRealtime();settingsShownAt=opened;
  ScrollView scroll=new ScrollView(this);LinearLayout content=new LinearLayout(this);content.setOrientation(LinearLayout.VERTICAL);content.setPadding(dp(22),dp(22),dp(22),dp(10));scroll.addView(content);
  LinearLayout head=new LinearLayout(this);head.setGravity(Gravity.CENTER_VERTICAL);ImageView mark=NativeUi.wordmark(uiContext());mark.setScaleType(ImageView.ScaleType.FIT_START);head.addView(mark,new LinearLayout.LayoutParams(0,dp(28),1));head.addView(NativeUi.iconButton(uiContext(),R.drawable.ic_close_24,"Закрыть",v->settings.dismiss()),new LinearLayout.LayoutParams(dp(48),dp(48)));content.addView(head);
  content.addView(NativeUi.languageControl(uiContext(),code->setUiLanguage(code,problem)));
  content.addView(label("сервер",20));
  if(problem!=null) {content.addView(label(problem,15));content.addView(button("повторить",v->{settings.dismiss();connect(server,false);}));}
  content.addView(button("открыть wwatcher",v->{settings.dismiss();connect(OFFICIAL,true);}));
  EditText input=NativeUi.input(uiContext());input.setSingleLine();input.setInputType(17);input.setHint("https://…");input.setText(OFFICIAL.equals(server) ? "" : server);input.setContentDescription(tr("Адрес своего сервера или приглашения"));
  LinearLayout custom=new LinearLayout(this);custom.setOrientation(LinearLayout.VERTICAL);custom.setVisibility(OFFICIAL.equals(server) ? View.GONE : View.VISIBLE);
  content.addView(button("свой сервер или приглашение",v->custom.setVisibility(custom.getVisibility()==View.VISIBLE ? View.GONE : View.VISIBLE)));
  custom.addView(input);custom.addView(button("подключиться",v->{String url=validate(input.getText().toString());if(url==null){input.setError(tr("Нужен HTTPS-адрес"));return;}settings.dismiss();connect(url,true);}));content.addView(custom);
  content.addView(label("сборки и обновления",20));
  content.addView(label("Установлена версия "+Releases.BUILD_TAG.substring(1),15));
  updateNotice=label("",15);updateNotice.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
  updateDownload=button("скачать обновление",v->{
   if(availableUpdate!=null && !checkingUpdates)downloadUpdate(availableUpdate,opened,updateNotice,updateCheck,updateDownload);
  });
  updateCheck=button("проверить",v->checkForUpdates(false));
  content.addView(updateCheck);content.addView(button("все сборки",v->browser(Releases.ORIGIN)));content.addView(updateNotice);content.addView(updateDownload);
  settings=new BottomSheetDialog(NativeUi.themed(uiContext()));
  settings.setContentView(scroll);
  settings.getBehavior().setMaxHeight((int)(getResources().getDisplayMetrics().heightPixels*.88f));
  settings.getBehavior().setSkipCollapsed(true);
  settings.getBehavior().setState(BottomSheetBehavior.STATE_EXPANDED);
  settings.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_HIDDEN);
  settings.show();NativeUi.systemBars(settings.getWindow(),uiContext());renderUpdateStatus();
 }
 private void renderUpdateStatus(){
  if(settings==null || !settings.isShowing() || updateNotice==null || updating) return;
  String hint=UpdateDiscovery.availableHint(getSharedPreferences(PREF,MODE_PRIVATE).getString("update_available",""),Releases.BUILD_TAG);
  String text=checkingUpdates && userRequestedCheck ? "Проверяем выпуски…" : updateResult;
  if(text.isEmpty() && !hint.isEmpty()) text="Последняя проверка нашла версию "+hint.replaceFirst("^v","")+". Проверь ещё раз для загрузки.";
  updateNotice.setText(tr(text));
  updateCheck.setEnabled(!checkingUpdates || !userRequestedCheck);
  updateDownload.setEnabled(!checkingUpdates);
  updateDownload.setVisibility(availableUpdate==null ? View.GONE : View.VISIBLE);
 }
 private void checkForUpdates(boolean automatic) {
  if(isFinishing() || isDestroyed() || updating || stagedUpdate!=null) return;
  if(checkingUpdates) {
   if(!automatic){userRequestedCheck=true;renderUpdateStatus();}
   return;
  }
  android.content.SharedPreferences prefs=getSharedPreferences(PREF,MODE_PRIVATE);
  long now=System.currentTimeMillis();
  if(automatic && !UpdateDiscovery.shouldDiscover(prefs.getLong("update_check_at",0),prefs.getString("update_check_build",""),Releases.BUILD_TAG,now))return;
  prefs.edit().putLong("update_check_at",now).putString("update_check_build",Releases.BUILD_TAG).apply();
  checkingUpdates=true;userRequestedCheck=!automatic;renderUpdateStatus();
  new Thread(()->{
   Releases.Result found=null;Updates.Candidate candidate=null;boolean ok=false;
   try {
    found=Releases.check();
    if(found!=null && found.newer){
     candidate=Updates.check(found.tag,getApplicationContext(),prefs.getInt("update_floor",0));
     storeUpdateFloor(candidate.code);
    }
    prefs.edit().putString("update_available",candidate==null ? "" : candidate.tag).apply();
    ok=true;
   }catch(Exception ignored){}
   final boolean success=ok;final Releases.Result release=found;final Updates.Candidate verified=candidate;
   runOnUiThread(()->{
    if(isDestroyed() || isFinishing())return;
    checkingUpdates=false;
    if(!success){if(userRequestedCheck)updateResult="Не удалось подтвердить обновление. Открой список сборок или повтори позже.";}
    else {
     availableUpdate=verified;
     updateResult=verified!=null?"Доступна проверенная версия "+verified.tag.substring(1)+".":release==null?"Нет подходящей сборки для Android.":"У вас актуальная сборка.";
    }
    userRequestedCheck=false;renderUpdateStatus();
   });
  },"wwatcher-release-check").start();
 }
 private void storeUpdateFloor(int code) {
  synchronized (MainActivity.class) {
   android.content.SharedPreferences prefs=getSharedPreferences(PREF,MODE_PRIVATE);
   if(code<prefs.getInt("update_floor",0) || !prefs.edit().putInt("update_floor",code).commit()) throw new SecurityException("Cannot record a lower authenticated update code");
  }
 }
 private void pruneUpdates(){
  File[] files=new File(getCacheDir(),Updates.DIRECTORY).listFiles();
  if(files!=null) for(File f:files) if(f.getName().matches("wwatcher-[A-Za-z0-9_-]+\\.apk") && System.currentTimeMillis()-f.lastModified()>86400000L) f.delete();
 }
 private void downloadUpdate(Updates.Candidate candidate,long opened,TextView status,Button check,Button download){
  if(updating || stagedUpdate!=null) return;
  updating=true;check.setEnabled(false);download.setEnabled(false);status.setText(tr("Скачиваем и проверяем подпись…"));
  new Thread(()->{
   File f=null;try{f=Updates.download(candidate,getApplicationContext());}catch(Exception ignored){}
   final File verified=f;
   runOnUiThread(()->{
    updating=false;check.setEnabled(true);download.setEnabled(true);
    if(isDestroyed() || isFinishing() || settingsShownAt!=opened || settings==null || !settings.isShowing()){if(verified!=null)verified.delete();return;}
    if(verified==null){status.setText(tr("Не удалось проверить APK. Текущая версия сохранена."));return;}
    stagedUpdate=verified;
    status.setText(tr("APK проверен. Установку нужно подтвердить в Android."));
    installPending(true);
   });
  },"wwatcher-update-download").start();
 }
 private void installPending(boolean openPermission){
  if(stagedUpdate==null) return;
  try{
   if(!getPackageManager().canRequestPackageInstalls()){
    if(!openPermission){ clearStaged();Toast.makeText(this,tr("Android не разрешил установку"),Toast.LENGTH_LONG).show();return; }
    startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+getPackageName())),UPDATE_PERMISSION);
    return;
   }
   Uri uri=new Uri.Builder().scheme("content").authority(getPackageName()+".updates").appendPath(stagedUpdate.getName()).build();
   Intent install=new Intent(Intent.ACTION_INSTALL_PACKAGE).setDataAndType(uri,"application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
   ResolveInfo installer=getPackageManager().resolveActivity(install,PackageManager.MATCH_SYSTEM_ONLY|PackageManager.MATCH_DEFAULT_ONLY);
   if(installer==null || installer.activityInfo==null) throw new IllegalStateException("No system installer");
   install.setClassName(installer.activityInfo.packageName,installer.activityInfo.name);
   install.putExtra(Intent.EXTRA_RETURN_RESULT,true);
   startActivityForResult(install,UPDATE_INSTALL);
  }catch(Exception e){clearStaged();Toast.makeText(this,tr("Не удалось открыть установщик Android"),Toast.LENGTH_LONG).show();}
 }
 private void clearStaged(){if(stagedUpdate!=null){stagedUpdate.delete();stagedUpdate=null;}}
 @Override protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(request==UPDATE_PERMISSION) installPending(false);
  if(request==UPDATE_INSTALL) clearStaged();
 }
 @Override public boolean onCreateOptionsMenu(Menu menu) {menu.add(tr("Настройки приложения"));return true;}
 @Override public boolean onOptionsItemSelected(MenuItem item) {showSettings(null);return true;}
 private long backRequest;
 private void nativeBack() {if(web.canGoBack() && !failed)web.goBack();else showSettings(null);}
 @Override public void onBackPressed() {
  if(fullscreen!=null){closeFullscreen();return;}
  if(settings!=null && settings.isShowing()){settings.dismiss();return;}
  if(roomScreen!=null){if(failed||!roomScreen.back())finish();return;}
  String url=web.getUrl();
  if(failed || url==null || !ownOrigin(Uri.parse(url))){nativeBack();return;}
  final long request=++backRequest;
  // Only the configured HTTPS renderer may consume Back; never grant it native privileges.
  web.postDelayed(()->{
   if(backRequest!=request)return;
   ++backRequest;
   if(!isFinishing() && !isDestroyed() && url.equals(web.getUrl()))nativeBack();
  },600);
  web.evaluateJavascript("Boolean(window.wwatcherUI && typeof window.wwatcherUI.back==='function' && window.wwatcherUI.back())",result->{
   if(backRequest!=request)return;
   ++backRequest;
   if(!isFinishing() && !isDestroyed() && url.equals(web.getUrl()) && !"true".equals(result))nativeBack();
  });
 }
 @Override protected void onStart(){super.onStart();if(roomBridge!=null&&web.getUrl()!=null&&ownOrigin(Uri.parse(web.getUrl())))roomBridge.start();}
 @Override protected void onStop(){if(roomBridge!=null)roomBridge.stop();super.onStop();}
 @Override protected void onDestroy() {if(roomBridge!=null)roomBridge.stop();if(roomScreen!=null)roomScreen.dispose();updateHandler.removeCallbacksAndMessages(null);if(settings!=null)settings.dismiss();finishMic(false);web.destroy();super.onDestroy();}
}
