package com.thunderstudy.lofistudy;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;

public class TimerWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) m.updateAppWidget(id, build(c));
    }

    public static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, TimerWidget.class));
        for (int id : ids) m.updateAppWidget(id, build(c));
    }

    static String fmt(long s) {
        return String.format("%02d:%02d", s / 60, s % 60);
    }

    static RemoteViews build(Context c) {
        SharedPreferences p = c.getSharedPreferences("lofi_widget", 0);
        String label = p.getString("label", "Lofi Study Timer");
        String sub = p.getString("sub", "Tap to start studying");
        String foot = p.getString("foot", "");
        long end = p.getLong("endAt", 0), rem = p.getLong("rem", 25 * 60), now = System.currentTimeMillis();
        boolean live = p.getBoolean("run", false) && end > now;
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_timer);
        if (live) {
            v.setViewVisibility(R.id.wchrono, View.VISIBLE);
            v.setViewVisibility(R.id.wtext, View.GONE);
            v.setChronometerCountDown(R.id.wchrono, true);
            v.setChronometer(R.id.wchrono, SystemClock.elapsedRealtime() + (end - now), null, true);
        } else {
            boolean over = p.getBoolean("run", false);
            v.setViewVisibility(R.id.wchrono, View.GONE);
            v.setViewVisibility(R.id.wtext, View.VISIBLE);
            v.setTextViewText(R.id.wtext, over ? "00:00" : fmt(rem));
            if (over) sub = "Open the app to continue";
        }
        v.setTextViewText(R.id.wlabel, label);
        v.setTextViewText(R.id.wsub, sub);
        v.setTextViewText(R.id.wfoot, foot);
        Intent i = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        if (i != null) {
            PendingIntent pi = PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            v.setOnClickPendingIntent(R.id.wroot, pi);
        }
        return v;
    }
}
