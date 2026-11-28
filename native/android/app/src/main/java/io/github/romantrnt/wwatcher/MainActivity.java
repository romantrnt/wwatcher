package io.github.romantrnt.wwatcher;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.util.Arrays;

public class MainActivity extends Activity {
 private WebView web;
 private String server = "";
 private PermissionRequest pendingMic;
 private View fullscreen;
 private WebChromeClient.CustomViewCallback fullscreenCallback;
 private final String PREF = "wwatcher";
 private String validate(String value) {
  try { Uri u=Uri.parse(value.trim()); if (!"https".equals(u.getScheme()) || u.getHost()==null || u.getUserInfo()!=null) return null; return u.toString(); } catch(Exception e) { return null; }
 }
 private int port(Uri u) { return u.getPort()==-1 ? 443 : u.getPort(); }
 private boolean ownOrigin(Uri u) { Uri base=Uri.parse(server); return "https".equals(u.getScheme()) && base.getHost()!=null && base.getHost().equalsIgnoreCase(u.getHost()) && port(base)==port(u); }
 @Override public void onCreate(Bundle state) {
  super.onCreate(state);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  web=new WebView(this); setContentView(web);
  web.setOnApplyWindowInsetsListener((v,insets)->{v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets;});
  WebSettings s=web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW); s.setMediaPlaybackRequiresUserGesture(true);
  CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
  web.setWebViewClient(new WebViewClient() {
   @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest r) {
    if(!r.isForMainFrame()) return false;
    if(ownOrigin(r.getUrl())) return false;
    if("https".equals(r.getUrl().getScheme()) || "http".equals(r.getUrl().getScheme())) { new AlertDialog.Builder(MainActivity.this).setTitle("Открыть в браузере?").setMessage(r.getUrl().toString()).setNegativeButton("Отмена",null).setPositiveButton("Открыть",(d,w)->{try { startActivity(new Intent(Intent.ACTION_VIEW,r.getUrl())); } catch(Exception ignored){}}).show(); }
    return true;
   }
  });
  web.setWebChromeClient(new WebChromeClient() {
   @Override public void onPermissionRequest(PermissionRequest r) {
    runOnUiThread(()->{
     if(!ownOrigin(r.getOrigin()) || !Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE) || pendingMic!=null) { r.deny(); return; }
     pendingMic=r;
     new AlertDialog.Builder(MainActivity.this).setTitle("Разрешить микрофон?").setMessage("Только для разговора в комнате на "+r.getOrigin()).setNegativeButton("Нет",(d,w)->finishMic(false)).setOnCancelListener(d->finishMic(false)).setPositiveButton("Разрешить",(d,w)->{ if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED) finishMic(true); else requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 7); }).show();
    });
   }
   @Override public void onPermissionRequestCanceled(PermissionRequest r) { if(pendingMic==r) pendingMic=null; }
   @Override public void onShowCustomView(View view,CustomViewCallback callback) { if(fullscreen!=null){callback.onCustomViewHidden();return;} fullscreen=view;fullscreenCallback=callback; ((android.widget.FrameLayout)getWindow().getDecorView()).addView(view,new android.widget.FrameLayout.LayoutParams(-1,-1)); web.setVisibility(View.GONE); }
   @Override public void onHideCustomView() { closeFullscreen(); }
  });
  server=getSharedPreferences(PREF,MODE_PRIVATE).getString("server","");
  if(validate(server)==null) setup(); else web.loadUrl(server);
 }
 private void finishMic(boolean allow) { if(pendingMic!=null) { if(allow && ownOrigin(pendingMic.getOrigin())) pendingMic.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE}); else pendingMic.deny(); pendingMic=null; } }
 @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results) { super.onRequestPermissionsResult(code,permissions,results); if(code==7) finishMic(results.length>0 && results[0]==PackageManager.PERMISSION_GRANTED); }
 private void closeFullscreen() { if(fullscreen!=null){((android.widget.FrameLayout)getWindow().getDecorView()).removeView(fullscreen);fullscreen=null;web.setVisibility(View.VISIBLE); if(fullscreenCallback!=null)fullscreenCallback.onCustomViewHidden();fullscreenCallback=null;} }
 private void setup() {
  LinearLayout layout=new LinearLayout(this);layout.setOrientation(LinearLayout.VERTICAL);layout.setPadding(32,48,32,32);
  TextView label=new TextView(this);label.setText("wwatcher\n\nАдрес вашего HTTPS-сервера или комнаты");label.setTextSize(22);layout.addView(label);
  EditText input=new EditText(this);input.setSingleLine();input.setInputType(17);input.setHint("Вставьте HTTPS-адрес");input.setText(server);layout.addView(input);
  AlertDialog dialog=new AlertDialog.Builder(this).setView(layout).setPositiveButton("подключиться",null).setNegativeButton("Отмена",(d,w)->{if(validate(server)==null)finish();}).setCancelable(false).create();
  dialog.setOnShowListener(d->dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{String url=validate(input.getText().toString());if(url==null){input.setError("Нужен HTTPS-адрес");return;}server=url;getSharedPreferences(PREF,MODE_PRIVATE).edit().putString("server",url).apply();web.loadUrl(url);dialog.dismiss();}));dialog.show();
 }
 @Override public boolean onCreateOptionsMenu(Menu menu) { menu.add("Сменить сервер");return true; }
 @Override public boolean onOptionsItemSelected(MenuItem item) {setup();return true;}
 @Override public void onBackPressed() { if(fullscreen!=null)closeFullscreen();else if(web.canGoBack())web.goBack();else new AlertDialog.Builder(this).setItems(new String[]{"Продолжить просмотр","Сменить сервер","Закрыть"},(d,n)->{if(n==1)setup();if(n==2)finish();}).show(); }
 @Override protected void onDestroy() {finishMic(false);web.destroy();super.onDestroy();}
}
