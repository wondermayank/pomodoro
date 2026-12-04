package com.thunderstudy.lofistudy;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Receives timer state from the web app, refreshes the home screen widget and floating overlay. */
@CapacitorPlugin(name = "LofiWidget")
public class WidgetPlugin extends Plugin {
    @PluginMethod
    public void update(PluginCall call) {
        SharedPreferences.Editor e = getContext().getSharedPreferences("lofi_widget", 0).edit();
        e.putString("state", call.getString("state", "idle"));
        e.putString("label", call.getString("label", "Lofi Study Timer"));
        e.putString("sub", call.getString("sub", ""));
        e.putString("foot", call.getString("foot", ""));
        e.putString("mood", call.getString("mood", "wave"));
        e.putString("bubble", call.getString("bubble", ""));
        e.putBoolean("run", Boolean.TRUE.equals(call.getBoolean("run", false)));
        e.putLong("endAt", call.getData().optLong("endAt", 0));
        e.putLong("rem", call.getData().optLong("rem", 0));
        e.apply();
        TimerWidget.refresh(getContext());
        if (FloatingTimerService.isRunning()) {
            getContext().startService(new Intent(getContext(), FloatingTimerService.class));
        }
        call.resolve();
    }

    @PluginMethod
    public void toggleOverlay(PluginCall call) {
        JSObject ret = new JSObject();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(getContext())) {
            Intent intent = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            ret.put("enabled", false);
            ret.put("needsPermission", true);
            call.resolve(ret);
            return;
        }
        Intent svc = new Intent(getContext(), FloatingTimerService.class);
        if (FloatingTimerService.isRunning()) {
            getContext().stopService(svc);
            ret.put("enabled", false);
        } else {
            getContext().startService(svc);
            ret.put("enabled", true);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void getOverlayStatus(PluginCall call) {
        JSObject ret = new JSObject();
        boolean permitted = Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(getContext());
        ret.put("enabled", FloatingTimerService.isRunning());
        ret.put("permitted", permitted);
        call.resolve(ret);
    }

    @PluginMethod
    public void pinWidget(PluginCall call) {
        JSObject ret = new JSObject();
        boolean pinned = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            AppWidgetManager awm = AppWidgetManager.getInstance(getContext());
            if (awm != null && awm.isRequestPinAppWidgetSupported()) {
                pinned = awm.requestPinAppWidget(new ComponentName(getContext(), TimerWidget.class), null, null);
            }
        }
        ret.put("pinned", pinned);
        call.resolve(ret);
    }
}
