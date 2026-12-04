package com.thunderstudy.lofistudy;

import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.io.InputStream;

/**
 * Floating Tiny sticker + timer bubble that stays on top of other apps.
 */
public class FloatingTimerService extends Service {
    public static final String ACTION_STOP = "com.thunderstudy.lofistudy.STOP_OVERLAY";
    private static volatile boolean running = false;

    private WindowManager wm;
    private View root;
    private WindowManager.LayoutParams params;
    private TextView timeView;
    private TextView msgView;
    private ImageView tinyView;
    private String lastMood = "";
    private final Handler handler = new Handler(Looper.getMainLooper());

    public static boolean isRunning() {
        return running;
    }

    private int dp(int v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()));
    }

    private final Runnable ticker = new Runnable() {
        @Override
        public void run() {
            if (!running) return;
            refreshView();
            handler.postDelayed(this, 1000);
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        running = true;
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);

        int type = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                : WindowManager.LayoutParams.TYPE_PHONE;

        params = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.WRAP_CONTENT,
                type,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                PixelFormat.TRANSLUCENT
        );
        params.gravity = Gravity.TOP | Gravity.END;
        params.x = dp(14);
        params.y = dp(90);

        LinearLayout container = new LinearLayout(this);
        container.setOrientation(LinearLayout.VERTICAL);
        container.setGravity(Gravity.CENTER_HORIZONTAL);

        // Speech bubble with timer and close button
        LinearLayout bubble = new LinearLayout(this);
        bubble.setOrientation(LinearLayout.VERTICAL);
        bubble.setGravity(Gravity.CENTER_HORIZONTAL);
        bubble.setPadding(dp(12), dp(6), dp(12), dp(7));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor("#EE1C2036"));
        bg.setCornerRadius(dp(16));
        bg.setStroke(dp(1), Color.parseColor("#557F90FF"));
        bubble.setBackground(bg);

        LinearLayout topRow = new LinearLayout(this);
        topRow.setOrientation(LinearLayout.HORIZONTAL);
        topRow.setGravity(Gravity.CENTER_VERTICAL);

        timeView = new TextView(this);
        timeView.setTextColor(Color.WHITE);
        timeView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        timeView.setTypeface(null, android.graphics.Typeface.BOLD);
        timeView.setText("25:00");
        topRow.addView(timeView);

        TextView closeBtn = new TextView(this);
        closeBtn.setText("  ×");
        closeBtn.setTextColor(Color.parseColor("#AAB2D5"));
        closeBtn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        closeBtn.setOnClickListener(v -> stopSelf());
        topRow.addView(closeBtn);

        bubble.addView(topRow);

        msgView = new TextView(this);
        msgView.setTextColor(Color.parseColor("#CBD3F5"));
        msgView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10);
        msgView.setMaxWidth(dp(130));
        msgView.setSingleLine(true);
        msgView.setText("Lofi Study");
        bubble.addView(msgView);

        container.addView(bubble);

        tinyView = new ImageView(this);
        LinearLayout.LayoutParams imgLp = new LinearLayout.LayoutParams(dp(64), dp(64));
        imgLp.topMargin = dp(2);
        tinyView.setLayoutParams(imgLp);
        tinyView.setScaleType(ImageView.ScaleType.FIT_CENTER);
        container.addView(tinyView);

        // Drag to move, tap to open app
        container.setOnTouchListener(new View.OnTouchListener() {
            int ix, iy;
            float tx, ty;
            boolean moved;

            @Override
            public boolean onTouch(View v, MotionEvent e) {
                switch (e.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        ix = params.x;
                        iy = params.y;
                        tx = e.getRawX();
                        ty = e.getRawY();
                        moved = false;
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        float dx = e.getRawX() - tx;
                        float dy = e.getRawY() - ty;
                        if (Math.hypot(dx, dy) > 10) moved = true;
                        params.x = Math.max(0, ix - Math.round(dx));
                        params.y = Math.max(0, iy + Math.round(dy));
                        if (wm != null && root != null) wm.updateViewLayout(root, params);
                        return true;
                    case MotionEvent.ACTION_UP:
                        if (!moved) {
                            Intent launch = getPackageManager().getLaunchIntentForPackage(getPackageName());
                            if (launch != null) {
                                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                startActivity(launch);
                            }
                        }
                        return true;
                }
                return false;
            }
        });

        root = container;
        wm.addView(root, params);
        refreshView();
        handler.postDelayed(ticker, 1000);
    }

    private void refreshView() {
        SharedPreferences p = getSharedPreferences("lofi_widget", MODE_PRIVATE);
        boolean run = p.getBoolean("run", false);
        long end = p.getLong("endAt", 0);
        long rem = p.getLong("rem", 25 * 60);
        long now = System.currentTimeMillis();
        long sec = run && end > now ? Math.max(0, (end - now + 999) / 1000) : (run ? 0 : rem);
        timeView.setText(String.format("%02d:%02d", sec / 60, sec % 60));

        String bubble = p.getString("bubble", "");
        String label = p.getString("label", "Lofi Study");
        msgView.setText(!bubble.isEmpty() ? bubble : label);

        String mood = p.getString("mood", "wave");
        if (!mood.equals(lastMood)) {
            lastMood = mood;
            loadSticker(this, mood, tinyView);
        }
    }

    private void loadSticker(Context c, String mood, ImageView iv) {
        String safe = mood.replaceAll("[^a-z0-9_-]", "");
        if (safe.isEmpty()) safe = "wave";
        try (InputStream is = c.getAssets().open("public/sticker/tiny-" + safe + ".webp")) {
            Bitmap bmp = BitmapFactory.decodeStream(is);
            if (bmp != null) { iv.setImageBitmap(bmp); return; }
        } catch (Exception ignored) {}
        iv.setImageResource(R.drawable.ic_stat_timer);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            stopSelf();
            return START_NOT_STICKY;
        }
        refreshView();
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        running = false;
        handler.removeCallbacks(ticker);
        if (wm != null && root != null) {
            try { wm.removeView(root); } catch (Exception ignored) {}
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
