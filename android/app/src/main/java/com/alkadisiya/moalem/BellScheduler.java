package com.alkadisiya.moalem;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.util.Log;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;

public final class BellScheduler {
    private static final String PREFS = "lesson_bells";
    private static final String KEY = "schedule_json";
    private BellScheduler() { }

    public static void sync(Context context, String json) {
        try {
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, json).apply();
            schedule(context, json);
        } catch (RuntimeException error) {
            Log.e("BellScheduler", "Could not persist or sync lesson bells", error);
        }
    }

    public static void restore(Context context) {
        schedule(context, context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "[]"));
    }

    private static void schedule(Context context, String json) {
        try {
            AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (manager == null) return;
            for (int i=1;i<=160;i++) {
                try {
                    manager.cancel(pending(context, i, null));
                } catch (RuntimeException error) {
                    Log.w("BellScheduler", "Could not cancel previous lesson alarm " + i, error);
                }
            }
            JSONArray rows = new JSONArray(json == null || json.trim().isEmpty() ? "[]" : json);
            for (int i=0;i<rows.length();i++) {
                try {
                    scheduleOne(context, manager, rows.getJSONObject(i));
                } catch (Exception error) {
                    Log.e("BellScheduler", "Could not schedule lesson alarm at row " + i, error);
                }
            }
        } catch (Exception error) {
            Log.e("BellScheduler", "Lesson alarm schedule failed", error);
        }
    }

    private static void scheduleOne(Context context, AlarmManager manager, JSONObject row) throws Exception {
        int id=row.getInt("id"), weekday=row.getInt("weekday"), hour=row.getInt("hour"), minute=row.getInt("minute");
        Calendar next=Calendar.getInstance();
        next.set(Calendar.DAY_OF_WEEK, Calendar.SUNDAY + weekday - 1);
        next.set(Calendar.HOUR_OF_DAY, hour); next.set(Calendar.MINUTE, minute); next.set(Calendar.SECOND, 0); next.set(Calendar.MILLISECOND, 0);
        if (next.getTimeInMillis() <= System.currentTimeMillis()) next.add(Calendar.WEEK_OF_YEAR, 1);
        String skipped=row.optString("skipDates","");
        if(!skipped.isEmpty()){
            SimpleDateFormat formatter=new SimpleDateFormat("yyyy-MM-dd",Locale.US);
            int guard=0;
            while((","+skipped+",").contains(","+formatter.format(next.getTime())+",")&&guard++<54)next.add(Calendar.WEEK_OF_YEAR,1);
        }
        Intent intent=new Intent(context, AlarmReceiver.class);
        intent.putExtra("id",id); intent.putExtra("title",row.optString("title","مساعد المعلم")); intent.putExtra("message",row.optString("message","موعد الحصة"));
        PendingIntent operation=pending(context,id,intent);
        if (Build.VERSION.SDK_INT >= 31 && !manager.canScheduleExactAlarms()) manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next.getTimeInMillis(),operation);
        else if (Build.VERSION.SDK_INT >= 23) manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next.getTimeInMillis(),operation);
        else manager.setExact(AlarmManager.RTC_WAKEUP,next.getTimeInMillis(),operation);
    }

    private static PendingIntent pending(Context context, int id, Intent source) {
        Intent intent=source==null?new Intent(context, AlarmReceiver.class):source;
        return PendingIntent.getBroadcast(context,10000+id,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
}

