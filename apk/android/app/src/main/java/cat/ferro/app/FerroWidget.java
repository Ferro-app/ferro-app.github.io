package cat.ferro.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.widget.RemoteViews;

/* Widget de la pantalla d'inici: entrenaments d'aquesta setmana, ratxa i el que toca avui.
   Les dades les escriu l'app (FerroWidgetPlugin) cada vegada que canvien. */
public class FerroWidget extends AppWidgetProvider {

    static final String PREFS = "ferro_widget";

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, build(ctx));
    }

    static RemoteViews build(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_ferro);
        v.setTextViewText(R.id.w_week, p.getString("week", "0/3"));
        v.setTextViewText(R.id.w_week_lbl, p.getString("weekLbl", "aquesta setmana"));
        v.setTextViewText(R.id.w_streak, p.getString("streak", ""));
        v.setTextViewText(R.id.w_next, p.getString("next", "Obre Ferro"));
        Intent open = new Intent(Intent.ACTION_VIEW, Uri.parse("ferro://go/home"), ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.w_root, pi);
        return v;
    }

    static void updateAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, FerroWidget.class));
        if (ids == null || ids.length == 0) return;
        RemoteViews v = build(ctx);
        for (int id : ids) mgr.updateAppWidget(id, v);
    }
}
