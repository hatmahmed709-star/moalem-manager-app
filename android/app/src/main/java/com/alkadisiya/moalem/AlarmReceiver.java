package com.alkadisiya.moalem;

import android.app.NotificationChannel;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import java.util.Locale;

public class AlarmReceiver extends BroadcastReceiver {
    private static final String CHANNEL = "lesson_bells";
    @Override public void onReceive(Context context, Intent intent) {
        NotificationManager manager=(NotificationManager)context.getSystemService(Context.NOTIFICATION_SERVICE);
        if(manager==null)return;
        if(Build.VERSION.SDK_INT>=26){NotificationChannel channel=new NotificationChannel(CHANNEL,"تنبيهات الحصص",NotificationManager.IMPORTANCE_HIGH);channel.setDescription("بداية ونهاية الحصص الدراسية");manager.createNotificationChannel(channel);}
        Intent launch=context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        PendingIntent content=PendingIntent.getActivity(context,0,launch,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        String title=intent.getStringExtra("title"),message=intent.getStringExtra("message");
        Notification.Builder note=Build.VERSION.SDK_INT>=26?new Notification.Builder(context,CHANNEL):new Notification.Builder(context);
        note.setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle(title).setContentText(message).setPriority(Notification.PRIORITY_HIGH).setAutoCancel(true).setContentIntent(content).setDefaults(Notification.DEFAULT_ALL);
        try { manager.notify(intent.getIntExtra("id",1),note.build()); }
        catch (SecurityException ignored) { }
        if(title!=null&&title.startsWith("بدء")){
            Notification.Builder ongoing=Build.VERSION.SDK_INT>=26?new Notification.Builder(context,CHANNEL):new Notification.Builder(context);
            ongoing.setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle(title.replace("بدء","").trim()+" جارية الآن").setContentText(message).setOngoing(true).setContentIntent(content).setPriority(Notification.PRIORITY_DEFAULT);
            try{manager.notify(500,ongoing.build());}catch(SecurityException ignored){}
        }else if(title!=null&&title.startsWith("انتهاء"))manager.cancel(500);
        speakArabic(context,title);
        BellScheduler.restore(context);
    }

    private void speakArabic(Context context,String text){
        if(text==null||text.isEmpty())return;
        final TextToSpeech[] holder=new TextToSpeech[1];
        holder[0]=new TextToSpeech(context.getApplicationContext(),status->{
            TextToSpeech tts=holder[0];if(status==TextToSpeech.SUCCESS){tts.setLanguage(new Locale("ar"));tts.setSpeechRate(0.9f);tts.speak(text,TextToSpeech.QUEUE_FLUSH,null,"lesson-bell");}
            new Handler(Looper.getMainLooper()).postDelayed(()->{try{tts.shutdown();}catch(Exception ignored){}},8000);
        });
    }
}

