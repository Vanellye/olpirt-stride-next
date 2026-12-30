package org.olpirt.protectedskin;

import android.app.Activity;
import android.os.Bundle;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

public final class MainActivity extends Activity {
    private static final int BG = Color.rgb(8, 13, 24);
    private static final int PANEL = Color.rgb(18, 27, 43);
    private static final int MINT = Color.rgb(107, 220, 195);
    private static final int MUTED = Color.rgb(185, 197, 211);
    private TextView status;
    private TextView previewNote;
    private boolean previewOpen;

    private int dp(float value) {
        return (int) (value * getResources().getDisplayMetrics().density + 0.5f);
    }

    private TextView text(String value, int size, int color) {
        TextView view = new TextView(this);
        view.setText(value);
        view.setTextSize(size);
        view.setTextColor(color);
        view.setPadding(dp(2), dp(5), dp(2), dp(5));
        view.setLineSpacing(dp(2), 1.0f);
        return view;
    }

    private GradientDrawable shape(int color, int radius) {
        GradientDrawable drawable = new GradientDrawable();
        drawable.setColor(color);
        drawable.setCornerRadius(dp(radius));
        return drawable;
    }

    private LinearLayout panel() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(16), dp(13), dp(16), dp(13));
        box.setBackground(shape(PANEL, 18));
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        params.bottomMargin = dp(12);
        box.setLayoutParams(params);
        return box;
    }

    private Button button(String label, Runnable action) {
        Button button = new Button(this);
        button.setText(label);
        button.setAllCaps(false);
        button.setTextSize(15);
        button.setMinHeight(dp(50));
        button.setOnClickListener(view -> {
            try {
                action.run();
            } catch (RuntimeException error) {
                status.setText("SAFE / ACTION NOT COMPLETED");
                previewNote.setText("The action was stopped safely. No network or background service was started.");
            }
        });
        return button;
    }

    private void setPreview(boolean open) {
        previewOpen = open;
        status.setText(open ? "PREVIEW OPEN  /  LOCAL ONLY" : "CLOSED  /  PREVIEW ONLY");
        status.setTextColor(open ? MINT : Color.rgb(255, 202, 110));
        previewNote.setText(open
                ? "Preview is open on this device. This is a demonstration state only; no protection service or connection has been activated."
                : "Your dashboard is closed. No protection service is running.");
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        try {
            getWindow().setStatusBarColor(BG);
            getWindow().setNavigationBarColor(BG);

            ScrollView scroll = new ScrollView(this);
            scroll.setFillViewport(true);
            scroll.setBackgroundColor(BG);
            scroll.setClipToPadding(false);

            LinearLayout root = new LinearLayout(this);
            root.setOrientation(LinearLayout.VERTICAL);
            root.setPadding(dp(20), dp(22), dp(20), dp(24));
            scroll.addView(root, new ScrollView.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

            TextView brand = text("PROTECTED SKIN", 27, Color.WHITE);
            brand.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
            root.addView(brand);
            root.addView(text("PRIVATE BY DEFAULT  •  LOCAL CONTROL", 11, MINT));
            root.addView(text("A calmer place to protect what matters.", 17, MUTED));

            LinearLayout statePanel = panel();
            statePanel.addView(text("CURRENT STATE", 11, MINT));
            status = text("CLOSED  /  PREVIEW ONLY", 16, Color.rgb(255, 202, 110));
            status.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
            statePanel.addView(status);
            previewNote = text("Your dashboard is closed. No protection service is running.", 13, MUTED);
            statePanel.addView(previewNote);
            root.addView(statePanel);

            LinearLayout controls = panel();
            controls.addView(text("CONTROL", 11, MINT));
            controls.addView(button("Open local preview", () -> setPreview(true)));
            controls.addView(button("Close preview", () -> setPreview(false)));
            root.addView(controls);

            LinearLayout principles = panel();
            principles.addView(text("BUILT AROUND TRUST", 11, MINT));
            principles.addView(text(
                    "• Your data stays local in this preview.\n" +
                    "• No location, microphone, or network permission is requested.\n" +
                    "• No background listener or automatic connection.\n" +
                    "• Nothing is silently activated.\n" +
                    "• Real protection features require separate testing and consent.",
                    14, Color.WHITE));
            root.addView(principles);

            LinearLayout continuity = panel();
            continuity.addView(text("SOURCE CONTINUITY", 11, MINT));
            try {
                ContinuityVault vault = new ContinuityVault(getApplicationContext());
                int count = vault.list().size();
                continuity.addView(text("Local snapshots: " + count, 15, Color.WHITE));
                continuity.addView(text(
                        "Archived source is kept as a separate record and checked with SHA-256 before recovery. " +
                        "Recovery does not overwrite live project files.",
                        13, MUTED));
            } catch (Exception error) {
                continuity.addView(text(
                        "Vault status unavailable. The dashboard remains usable; no source data was changed.",
                        13, Color.rgb(255, 180, 150)));
            }
            root.addView(continuity);

            LinearLayout footer = panel();
            footer.addView(text("A NOTE ON PROTECTION", 11, MINT));
            footer.addView(text(
                    "This release is a local dashboard prototype. It is not a VPN, does not hide your network identity, " +
                    "and does not yet provide active traffic protection.",
                    12, MUTED));
            footer.addView(text("Protected Skin 0.1.1  •  Made with care", 11, MINT));
            root.addView(footer);

            setContentView(scroll);
            if (state != null) setPreview(state.getBoolean("preview_open", false));
        } catch (RuntimeException error) {
            TextView fallback = text(
                    "Protected Skin\n\nThe dashboard could not finish loading. Please update to the latest build and try again.",
                    17, Color.WHITE);
            fallback.setPadding(dp(24), dp(32), dp(24), dp(32));
            fallback.setBackgroundColor(BG);
            setContentView(fallback);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        outState.putBoolean("preview_open", previewOpen);
        super.onSaveInstanceState(outState);
    }
}
