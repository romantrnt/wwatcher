package io.github.romantrnt.wwatcher;

import android.content.Context;
import android.content.res.Configuration;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.webkit.WebView;

/** Native top bar. The web player stays in its own view and does not own app navigation. */
final class StudioChrome extends LinearLayout {
    final boolean light;
    final int base, panel, ink, line;
    private final int density;
    StudioChrome(Context context, WebView player, Runnable settings) {
        super(context);
        light=(getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)!=Configuration.UI_MODE_NIGHT_YES;
        base=Color.parseColor(light ? "#EEECE5" : "#16151A");
        panel=Color.parseColor(light ? "#FCFAF4" : "#201F25");
        ink=Color.parseColor(light ? "#242129" : "#F7F2EC");
        line=Color.parseColor(light ? "#D0CAC7" : "#44414A");
        density=Math.round(getResources().getDisplayMetrics().density*1000);
        setOrientation(VERTICAL);
        setBackgroundColor(base);
        LinearLayout bar=new LinearLayout(context);
        bar.setPadding(dp(16),0,dp(12),0);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(panel);
        addView(bar,new LayoutParams(-1,dp(54)));
        TextView mark=new TextView(context);
        mark.setText("wwatcher 🍿"); mark.setTextColor(ink); mark.setTextSize(15);mark.setTypeface(Typeface.DEFAULT,Typeface.BOLD);
        bar.addView(mark,new LayoutParams(0,-2,1));
        Button options=new Button(context);
        options.setAllCaps(false);options.setPadding(0,0,0,0);
        options.setText("⋯");
        options.setTextSize(24);
        options.setTextColor(ink);
        options.setGravity(Gravity.CENTER);
        options.setContentDescription("Настройки приложения");
        options.setFocusable(true);
        GradientDrawable button=new GradientDrawable();
        button.setColor(base);button.setCornerRadius(dp(9));button.setStroke(dp(1),line);
        options.setBackground(new RippleDrawable(ColorStateList.valueOf(0x386C6972),button,null));
        options.setOnClickListener(view->settings.run());
        bar.addView(options,new LayoutParams(dp(52),dp(48)));
        View divider=new View(context);
        divider.setBackgroundColor(line);
        addView(divider,new LayoutParams(-1,dp(1)));
        FrameLayout slot=new FrameLayout(context);
        slot.addView(player,new FrameLayout.LayoutParams(-1,-1));
        addView(slot,new LayoutParams(-1,0,1));
    }
    private int dp(float value) { return Math.round(value*density/1000f); }
}
