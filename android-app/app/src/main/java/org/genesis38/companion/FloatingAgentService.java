package org.genesis38.companion;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.graphics.PixelFormat;
import android.os.Build;
import android.os.IBinder;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import java.util.HashMap;
import java.util.Map;

public final class FloatingAgentService extends Service {
    private static final String CHANNEL="genesis38-floating-agents";
    private WindowManager windows;
    private final Map<String,View> tags=new HashMap<>();
    private final Map<String,WindowManager.LayoutParams> layouts=new HashMap<>();

    @Override public void onCreate(){
        super.onCreate();
        windows=(WindowManager)getSystemService(WINDOW_SERVICE);
        NotificationManager nm=(NotificationManager)getSystemService(NOTIFICATION_SERVICE);
        if(Build.VERSION.SDK_INT>=26)nm.createNotificationChannel(new NotificationChannel(CHANNEL,"Floating companions",NotificationManager.IMPORTANCE_LOW));
        Intent open=new Intent(this,MainActivity.class);
        PendingIntent pi=PendingIntent.getActivity(this,0,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,CHANNEL):new Notification.Builder(this);
        startForeground(3801,b.setContentTitle("Genesis38 companions active").setContentText("Your floating animal tags are available over other apps.").setSmallIcon(android.R.drawable.ic_menu_info_details).setContentIntent(pi).setOngoing(true).build());
    }

    @Override public int onStartCommand(Intent intent,int flags,int startId){
        if(intent==null)return START_STICKY;
        String action=intent.getAction();
        if("REMOVE".equals(action)){String id=intent.getStringExtra("petId");removeTag(id);if(tags.isEmpty())stopSelf();return START_STICKY;}
        if("STOP".equals(action)){for(String id:tags.keySet().toArray(new String[0]))removeTag(id);stopSelf();return START_NOT_STICKY;}
        String id=intent.getStringExtra("petId"),name=intent.getStringExtra("petName"),icon=intent.getStringExtra("petIcon");
        if(id!=null&&name!=null&&icon!=null)addTag(id,name,icon);
        return START_STICKY;
    }

    private void addTag(String id,String name,String icon){
        if(tags.containsKey(id))return;
        Button tag=new Button(this);
        tag.setText(icon+" "+name);
        tag.setTextSize(13);
        tag.setAllCaps(false);
        tag.setPadding(14,8,14,8);
        tag.setBackgroundTintList(android.content.res.ColorStateList.valueOf(0xff554174));
        tag.setTextColor(0xffffffff);
        tag.setOnClickListener(v->{Intent open=new Intent(this,MainActivity.class);open.putExtra(MainActivity.EXTRA_PET_ID,id);open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_SINGLE_TOP);startActivity(open);});
        final int[] start={0,0,0,0};
        tag.setOnTouchListener((v,e)->{
            WindowManager.LayoutParams lp=layouts.get(id);
            if(lp==null)return false;
            if(e.getAction()==MotionEvent.ACTION_DOWN){start[0]=(int)e.getRawX();start[1]=(int)e.getRawY();start[2]=lp.x;start[3]=lp.y;return false;}
            if(e.getAction()==MotionEvent.ACTION_MOVE){lp.x=start[2]+start[0]-(int)e.getRawX();lp.y=start[3]+(int)e.getRawY()-start[1];try{windows.updateViewLayout(tag,lp);}catch(Exception ignored){}return true;}
            return false;
        });
        int index=tags.size();
        WindowManager.LayoutParams lp=new WindowManager.LayoutParams(WindowManager.LayoutParams.WRAP_CONTENT,WindowManager.LayoutParams.WRAP_CONTENT,Build.VERSION.SDK_INT>=26?WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY:WindowManager.LayoutParams.TYPE_PHONE,WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE|WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,PixelFormat.TRANSLUCENT);
        lp.gravity=Gravity.TOP|Gravity.RIGHT;lp.x=12;lp.y=180+index*64;
        try{windows.addView(tag,lp);tags.put(id,tag);layouts.put(id,lp);}catch(Exception ignored){}
    }

    private void removeTag(String id){if(id==null)return;View v=tags.remove(id);layouts.remove(id);if(v!=null)try{windows.removeView(v);}catch(Exception ignored){}}
    @Override public void onDestroy(){for(String id:tags.keySet().toArray(new String[0]))removeTag(id);super.onDestroy();}
    @Override public IBinder onBind(Intent intent){return null;}
}