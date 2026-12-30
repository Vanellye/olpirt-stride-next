package org.olpirt.protectedskin;

import android.app.Activity;
import android.os.Bundle;
import android.graphics.Color;
import android.graphics.Typeface;
import android.view.Gravity;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Button;

public final class MainActivity extends Activity {
  private TextView status;
  private boolean preview = false;
  private int dp(float v) { return (int)(v * getResources().getDisplayMetrics().density + .5f); }
  private TextView text(String value, int size, int color) {
    TextView t = new TextView(this); t.setText(value); t.setTextSize(size);
    t.setTextColor(color); t.setPadding(dp(4),dp(8),dp(4),dp(8)); return t;
  }
  private Button button(String value, Runnable action) {
    Button b = new Button(this); b.setText(value); b.setOnClickListener(v -> action.run()); return b;
  }
  @Override public void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().setStatusBarColor(Color.rgb(8,13,24));
    getWindow().setNavigationBarColor(Color.rgb(8,13,24));
    LinearLayout root = new LinearLayout(this); root.setOrientation(1);
    root.setPadding(dp(22),dp(34),dp(22),dp(20)); root.setBackgroundColor(Color.rgb(8,13,24));
    root.addView(text("PROTECTED SKIN",26,Color.WHITE));
    root.addView(text("PRIVATE BY DEFAULT  •  LOCAL CONTROL",11,Color.rgb(107,220,195)));
    root.addView(text("Your protection dashboard",18,Color.LTGRAY));
    status = text("CLOSED  /  PREVIEW ONLY",16,Color.rgb(255,202,110));
    status.setTypeface(Typeface.DEFAULT_BOLD); root.addView(status);
    root.addView(text("No VPN, traffic interception, location collection, or network listener is active in this preview build.",14,Color.LTGRAY));
    root.addView(text("CONTROL",12,Color.rgb(107,220,195)));
    root.addView(button("Open local preview", () -> { preview=true; status.setText("PREVIEW  /  LOCAL ONLY"); }));
    root.addView(button("Close preview", () -> { preview=false; status.setText("CLOSED  /  PREVIEW ONLY"); }));
    root.addView(text("SECURITY PRINCIPLES",12,Color.rgb(107,220,195)));
    root.addView(text("• No precise location permission requested\n• No network permission requested\n• No background listener\n• No automatic connection or data sharing\n• Activation requires a later verified platform build",14,Color.WHITE));
    root.addView(text("SOURCE CONTINUITY",12,Color.rgb(107,220,195)));
    try {
      ContinuityVault vault = new ContinuityVault(this);
      int snapshots = vault.list().size();
      root.addView(text("Local source snapshots: " + snapshots +
          "\\nSnapshots are append-only and SHA-256 checked before recovery. " +
          "Recovery returns source bytes for review; it never overwrites live project files.",
          13, Color.WHITE));
    } catch (java.io.IOException e) {
      root.addView(text("Continuity vault unavailable: " + e.getMessage(), 13, Color.rgb(255,160,130)));
    }
    root.addView(text("BUILD STATUS",12,Color.rgb(107,220,195)));
    root.addView(text("Interface prototype • protection services not installed • not a VPN or anonymity guarantee",12,Color.LTGRAY));
    root.addView(text("Protected Skin 0.1.0",11,Color.GRAY));
    setContentView(root);
  }
}
