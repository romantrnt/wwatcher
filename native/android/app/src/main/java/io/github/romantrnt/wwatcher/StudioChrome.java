package io.github.romantrnt.wwatcher;
import android.content.Context;
import android.content.res.Configuration;
import android.view.Gravity;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.webkit.WebView;

/** Native app bar with a real app-settings entry; the room uses its own compact touch layout. */
final class StudioChrome extends LinearLayout {
 final boolean light;final int base,panel,ink,line;
 private final ImageButton options;
 StudioChrome(Context source,WebView player,Runnable settings){
  super(NativeUi.themed(source));Context c=getContext();
  light=(getResources().getConfiguration().uiMode&Configuration.UI_MODE_NIGHT_MASK)!=Configuration.UI_MODE_NIGHT_YES;
  base=NativeUi.color(c,R.color.ww_surface);panel=base;ink=NativeUi.color(c,R.color.ww_on_surface);line=NativeUi.color(c,R.color.ww_outline);
  setOrientation(VERTICAL);setBackgroundColor(base);
  LinearLayout bar=new LinearLayout(c);bar.setGravity(Gravity.CENTER_VERTICAL);bar.setPadding(dp(16),0,dp(8),0);addView(bar,new LayoutParams(-1,dp(60)));
  ImageView wordmark=NativeUi.wordmark(c);LinearLayout.LayoutParams brand=new LayoutParams(0,dp(24),1);wordmark.setScaleType(ImageView.ScaleType.FIT_START);bar.addView(wordmark,brand);
  options=NativeUi.iconButton(c,R.drawable.ic_settings_24,"Настройки приложения",view->settings.run());bar.addView(options,new LayoutParams(dp(48),dp(48)));
  FrameLayout slot=new FrameLayout(c);slot.addView(player,new FrameLayout.LayoutParams(-1,-1));addView(slot,new LayoutParams(-1,0,1));
 }
 void refreshLanguage(){options.setContentDescription(NativeUi.tr(getContext(),"Настройки приложения"));}
 private int dp(float v){return NativeUi.dp(getContext(),v);}
}
