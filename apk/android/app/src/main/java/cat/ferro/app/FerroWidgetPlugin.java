package cat.ferro.app;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/* L'app web envia aquí les dades del widget (text ja traduït) */
@CapacitorPlugin(name = "FerroWidget")
public class FerroWidgetPlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences.Editor e = ctx.getSharedPreferences(FerroWidget.PREFS, Context.MODE_PRIVATE).edit();
        String[] keys = {"week", "weekLbl", "streak", "next"};
        for (String k : keys) {
            String s = call.getString(k);
            if (s != null) e.putString(k, s.length() > 60 ? s.substring(0, 60) : s);
        }
        e.apply();
        FerroWidget.updateAll(ctx);
        call.resolve();
    }
}
