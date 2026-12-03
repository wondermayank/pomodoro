package com.thunderstudy.lofistudy;

import android.content.SharedPreferences;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Receives timer state from the web app and refreshes the home screen widget. */
@CapacitorPlugin(name = "LofiWidget")
public class WidgetPlugin extends Plugin {
    @PluginMethod
    public void update(PluginCall call) {
        SharedPreferences.Editor e = getContext().getSharedPreferences("lofi_widget", 0).edit();
        e.putString("state", call.getString("state", "idle"));
        e.putString("label", call.getString("label", "Lofi Study Timer"));
        e.putString("sub", call.getString("sub", ""));
        e.putString("foot", call.getString("foot", ""));
        e.putBoolean("run", Boolean.TRUE.equals(call.getBoolean("run", false)));
        e.putLong("endAt", call.getData().optLong("endAt", 0));
        e.putLong("rem", call.getData().optLong("rem", 0));
        e.apply();
        TimerWidget.refresh(getContext());
        call.resolve();
    }
}
