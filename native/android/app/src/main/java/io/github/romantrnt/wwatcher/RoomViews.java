package io.github.romantrnt.wwatcher;

import android.animation.ValueAnimator;
import android.content.Context;
import android.content.res.Configuration;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Matrix;
import android.graphics.SurfaceTexture;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.MediaPlayer;
import android.view.Gravity;
import android.view.Surface;
import android.view.TextureView;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import com.google.android.material.button.MaterialButton;
import com.google.android.material.textfield.TextInputLayout;
import com.google.android.material.textfield.TextInputEditText;
import java.io.InputStream;

/** Native presentation primitives. Never owns or configures the room's WebView. */
final class RoomViews {
 static int dp(Context c,float n){return NativeUi.dp(c,n);}
 static Context context(Context source,String theme){Configuration config=new Configuration(source.getResources().getConfiguration());config.uiMode=(config.uiMode&~Configuration.UI_MODE_NIGHT_MASK)|("light".equals(theme)?Configuration.UI_MODE_NIGHT_NO:Configuration.UI_MODE_NIGHT_YES);android.view.ContextThemeWrapper wrapper=new android.view.ContextThemeWrapper(source,R.style.Theme_Wwatcher_Native);wrapper.applyOverrideConfiguration(config);return wrapper;}
 static int color(Context c,int resource){return NativeUi.color(c,resource);}
 static Typeface font(Context c,String language,int weight){Typeface base="zh".equals(language)?Typeface.create("sans-serif",Typeface.NORMAL):c.getResources().getFont(R.font.onest);return android.os.Build.VERSION.SDK_INT>=28?Typeface.create(base,weight,false):Typeface.create(base,weight>=600?Typeface.BOLD:Typeface.NORMAL);}
 static LinearLayout column(Context c){LinearLayout v=new LinearLayout(c);v.setOrientation(LinearLayout.VERTICAL);return v;}
 static LinearLayout row(Context c){LinearLayout v=new LinearLayout(c);v.setGravity(Gravity.CENTER_VERTICAL);return v;}
 static GradientDrawable surface(Context c,boolean translucent){GradientDrawable d=new GradientDrawable();int base=color(c,R.color.ww_surface);d.setColor(translucent?(base&0x00FFFFFF)|0xDF000000:base);d.setCornerRadius(dp(c,16));return d;}
 static TextView text(Context c,String language,String text,int sp,boolean secondary){TextView v=new TextView(c);v.setText(text);v.setTextSize(sp);v.setTextColor(color(c,secondary?R.color.ww_secondary:R.color.ww_on_surface));v.setTypeface(font(c,language,sp>=20?600:400));v.setLineSpacing(dp(c,2),1);return v;}
 static MaterialButton action(Context c,String language,String text,int icon,View.OnClickListener listener){MaterialButton v=NativeUi.button(c,text,listener);v.setText(text);v.setTypeface(font(c,language,500));if(icon!=0){v.setIconResource(icon);v.setIconTint(ColorStateList.valueOf(color(c,R.color.ww_on_surface)));v.setIconSize(dp(c,20));v.setIconPadding(dp(c,8));}return v;}
 static TextInputLayout input(Context c,String language,String hint,boolean multiline){TextInputLayout field=new TextInputLayout(c);field.setHint(hint);field.setBoxBackgroundMode(TextInputLayout.BOX_BACKGROUND_OUTLINE);field.setBoxCornerRadii(dp(c,12),dp(c,12),dp(c,12),dp(c,12));field.setBoxStrokeColor(color(c,R.color.ww_outline));field.setDefaultHintTextColor(ColorStateList.valueOf(color(c,R.color.ww_secondary)));TextInputEditText edit=new TextInputEditText(c);edit.setBackground(null);edit.setTextColor(color(c,R.color.ww_on_surface));edit.setHintTextColor(color(c,R.color.ww_secondary));edit.setTypeface(font(c,language,400));edit.setTextSize(16);edit.setMinHeight(dp(c,56));edit.setPadding(dp(c,16),dp(c,12),dp(c,16),dp(c,12));edit.setSingleLine(!multiline);if(multiline){edit.setMaxLines(4);edit.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_FLAG_CAP_SENTENCES|android.text.InputType.TYPE_TEXT_FLAG_MULTI_LINE);}field.addView(edit,new TextInputLayout.LayoutParams(-1,-2));return field;}
 /** Exact supplied fish films, decoded locally into a decorative native TextureView. */
 static final class AmbientLayer extends FrameLayout implements TextureView.SurfaceTextureListener {
  final Context c;final String theme;final TextureView texture;final ImageView poster;MediaPlayer media;Surface surface;boolean active=true;
  AmbientLayer(Context context,String mode){super(context);c=context;theme=mode;setBackgroundColor(color(c,R.color.ww_surface));setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);poster=new ImageView(c);poster.setScaleType(ImageView.ScaleType.CENTER_CROP);try(InputStream in=c.getAssets().open("ambient/"+theme+".webp")){poster.setImageDrawable(android.graphics.drawable.Drawable.createFromStream(in,null));}catch(Exception ignored){}poster.setAlpha("light".equals(theme)?.24f:.18f);addView(poster,new LayoutParams(-1,-1));texture=new TextureView(c);texture.setOpaque(false);texture.setAlpha(poster.getAlpha());texture.setSurfaceTextureListener(this);addView(texture,new LayoutParams(-1,-1));}
  void transform(){if(media==null||texture.getWidth()==0||texture.getHeight()==0)return;try{int vw=media.getVideoWidth(),vh=media.getVideoHeight();if(vw<=0||vh<=0)return;float w=texture.getWidth(),h=texture.getHeight(),scale=Math.max(w/vw,h/vh);Matrix matrix=new Matrix();matrix.setScale(vw*scale/w,vh*scale/h,w/2,h/2);texture.setTransform(matrix);}catch(Exception ignored){}}
  public void onSurfaceTextureAvailable(SurfaceTexture available,int width,int height){try{media=new MediaPlayer();surface=new Surface(available);media.setSurface(surface);media.setVolume(0,0);media.setLooping(true);android.content.res.AssetFileDescriptor file=c.getAssets().openFd("ambient/"+theme+".mp4");media.setDataSource(file.getFileDescriptor(),file.getStartOffset(),file.getLength());file.close();media.setOnVideoSizeChangedListener((p,w,h)->transform());media.setOnPreparedListener(p->{if(media!=p)return;try{transform();if(active&&ValueAnimator.areAnimatorsEnabled()&&getWindowVisibility()==VISIBLE)p.start();else p.seekTo(1);}catch(Exception ignored){poster.setVisibility(VISIBLE);}});media.setOnInfoListener((p,what,extra)->{if(what==MediaPlayer.MEDIA_INFO_VIDEO_RENDERING_START)poster.setVisibility(GONE);return false;});media.setOnErrorListener((p,what,extra)->{poster.setVisibility(VISIBLE);return true;});media.prepareAsync();}catch(Exception ignored){poster.setVisibility(VISIBLE);release();}}
  public void onSurfaceTextureSizeChanged(SurfaceTexture s,int w,int h){transform();}public boolean onSurfaceTextureDestroyed(SurfaceTexture s){release();return true;}public void onSurfaceTextureUpdated(SurfaceTexture s){}
  protected void onWindowVisibilityChanged(int visibility){super.onWindowVisibilityChanged(visibility);if(media!=null)try{if(active&&visibility==VISIBLE&&ValueAnimator.areAnimatorsEnabled())media.start();else media.pause();}catch(Exception ignored){}}
  void setActive(boolean value){if(active==value)return;active=value;if(media!=null)try{if(active&&getWindowVisibility()==VISIBLE&&ValueAnimator.areAnimatorsEnabled())media.start();else media.pause();}catch(Exception ignored){}}
  void release(){if(media!=null){try{media.release();}catch(Exception ignored){}media=null;}if(surface!=null){surface.release();surface=null;}}
  protected void onDetachedFromWindow(){release();super.onDetachedFromWindow();}
 }
}
