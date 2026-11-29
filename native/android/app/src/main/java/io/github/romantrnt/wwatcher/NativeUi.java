package io.github.romantrnt.wwatcher;

import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.os.Build;
import android.view.ContextThemeWrapper;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.view.WindowInsetsController;
import android.widget.EditText;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.TextView;
import java.util.function.Consumer;
import com.google.android.material.textfield.TextInputLayout;
import com.google.android.material.textfield.MaterialAutoCompleteTextView;
import com.google.android.material.button.MaterialButton;

/** App-owned presentation only; connection, media and update actions remain in MainActivity. */
final class NativeUi {
 /** Keep system glyphs readable against the app-owned inset surface, including Android 35 edge-to-edge. */
 static void systemBars(Window window,Context c){
  if(window==null)return;
  boolean light=c.getResources().getBoolean(R.bool.ww_light_system_bars);
  int mask=View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
  View decor=window.getDecorView();
  decor.setSystemUiVisibility((decor.getSystemUiVisibility()&~mask)|(light?mask:0));
  if(Build.VERSION.SDK_INT>=30){
   WindowInsetsController controller=window.getInsetsController();
   int appearance=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
   if(controller!=null)controller.setSystemBarsAppearance(light?appearance:0,appearance);
  }
  if(Build.VERSION.SDK_INT<35){window.setStatusBarColor(color(c,R.color.ww_surface));window.setNavigationBarColor(color(c,R.color.ww_surface));}
 }
 static String language(Context c){String code=c.getSharedPreferences("wwatcher",Context.MODE_PRIVATE).getString("ui_language","ru");return supportedLanguage(code)?code:"ru";}
 static boolean supportedLanguage(String code){return "ru".equals(code)||"en".equals(code)||"zh".equals(code);}
 static boolean setLanguage(Context c,String code){if(!supportedLanguage(code))return false;c.getSharedPreferences("wwatcher",Context.MODE_PRIVATE).edit().putString("ui_language",code).apply();return true;}
 static String tr(Context c,String value){return NativeStrings.translate(value,language(c));}
 static View languageControl(Context source,Consumer<String> change){
  Context c=themed(source);String[] codes={"ru","en","zh"},labels={"Русский","English","中文"};
  TextInputLayout field=new TextInputLayout(c);field.setHint(tr(c,"Язык"));field.setBoxBackgroundMode(TextInputLayout.BOX_BACKGROUND_OUTLINE);field.setBoxCornerRadii(dp(c,12),dp(c,12),dp(c,12),dp(c,12));field.setEndIconMode(TextInputLayout.END_ICON_DROPDOWN_MENU);
  MaterialAutoCompleteTextView select=new MaterialAutoCompleteTextView(c);select.setInputType(0);select.setSingleLine(true);select.setTypeface(font(c,400));select.setTextColor(color(c,R.color.ww_on_surface));select.setSimpleItems(labels);select.setDropDownBackgroundTint(color(c,R.color.ww_popup));select.setSimpleItemSelectedColor(color(c,R.color.ww_selection));select.setSimpleItemSelectedRippleColor(ColorStateList.valueOf(color(c,R.color.ww_ripple)));int at=java.util.Arrays.asList(codes).indexOf(language(c));select.setText(labels[Math.max(0,at)],false);select.setMinHeight(dp(c,56));select.setOnItemClickListener((parent,view,position,id)->change.accept(codes[position]));field.addView(select,new TextInputLayout.LayoutParams(-1,-2));field.setEndIconContentDescription(tr(c,"Выбрать язык"));return field;
 }
 static Context themed(Context c){return new ContextThemeWrapper(c,R.style.Theme_Wwatcher_Native);}
 static int dp(Context c,float value){return Math.round(value*c.getResources().getDisplayMetrics().density);}
 static int color(Context c,int resource){return c.getResources().getColor(resource,c.getTheme());}
 static Typeface font(Context c,int weight){Typeface base="zh".equals(language(c))?Typeface.create("sans-serif",Typeface.NORMAL):c.getResources().getFont(R.font.onest);return Build.VERSION.SDK_INT>=28?Typeface.create(base,weight,false):Typeface.create(base,weight>=600?Typeface.BOLD:Typeface.NORMAL);}
 static String title(String text){return text.isEmpty()?text:Character.toUpperCase(text.charAt(0))+text.substring(1);}
 static TextView text(Context source,String text,int size){Context c=themed(source);TextView t=new TextView(c);t.setText(title(tr(c,text)));t.setTextSize(size);t.setTextColor(color(c,R.color.ww_on_surface));t.setTypeface(font(c,size>=20?600:400));t.setPadding(0,dp(c,10),0,dp(c,6));t.setLineSpacing(dp(c,3),1);return t;}
 static MaterialButton button(Context source,String label,View.OnClickListener action){Context c=themed(source);MaterialButton b=new MaterialButton(c,null,com.google.android.material.R.attr.materialButtonOutlinedStyle);b.setAllCaps(false);b.setText(title(tr(c,label)));b.setTypeface(font(c,500));b.setTextSize(14);b.setMinHeight(dp(c,48));b.setMinimumHeight(dp(c,48));b.setCornerRadius(dp(c,12));b.setStrokeWidth(dp(c,1));b.setStrokeColor(ColorStateList.valueOf(color(c,R.color.ww_outline)));b.setTextColor(color(c,R.color.ww_on_surface));b.setOnClickListener(action);return b;}
 static EditText input(Context source){Context c=themed(source);EditText e=new EditText(c);e.setTypeface(font(c,400));e.setTextSize(15);e.setTextColor(color(c,R.color.ww_on_surface));e.setHintTextColor(color(c,R.color.ww_secondary));e.setPadding(dp(c,16),dp(c,12),dp(c,16),dp(c,12));e.setMinHeight(dp(c,52));GradientDrawable fill=new GradientDrawable();fill.setColor(color(c,R.color.ww_field));fill.setCornerRadius(dp(c,12));fill.setStroke(dp(c,1),color(c,R.color.ww_outline));e.setBackground(fill);return e;}
 static ImageView wordmark(Context source){Context c=themed(source);ImageView mark=new ImageView(c);boolean night=(c.getResources().getConfiguration().uiMode&android.content.res.Configuration.UI_MODE_NIGHT_MASK)==android.content.res.Configuration.UI_MODE_NIGHT_YES;mark.setImageResource(night?R.drawable.wordmark_white:R.drawable.wordmark_black);mark.setScaleType(ImageView.ScaleType.FIT_CENTER);mark.setContentDescription("wwatcher");return mark;}
 static ImageButton iconButton(Context source,int drawable,String label,View.OnClickListener action){Context c=themed(source);ImageButton b=new ImageButton(c);b.setImageResource(drawable);b.setImageTintList(ColorStateList.valueOf(color(c,R.color.ww_on_surface)));b.setContentDescription(tr(c,label));b.setPadding(dp(c,12),dp(c,12),dp(c,12),dp(c,12));GradientDrawable fill=new GradientDrawable();fill.setColor(color(c,R.color.ww_field));fill.setCornerRadius(dp(c,14));b.setBackground(new RippleDrawable(ColorStateList.valueOf(color(c,R.color.ww_outline)),fill,null));b.setOnClickListener(action);return b;}
}
