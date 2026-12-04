package org.genesis38.companion;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.os.Build;
import android.os.IBinder;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class FloatingAgentService extends Service {
    private static final String CHANNEL="genesis38-floating-agents";
    private WindowManager windows;
    private final Map<String,View> tags=new HashMap<>();
    private final Map<String,WindowManager.LayoutParams> layouts=new HashMap<>();
    private final Map<String,View> panels=new HashMap<>();
    private final ExecutorService inference=Executors.newFixedThreadPool(3);

    @Override public void onCreate(){
        super.onCreate();
        windows=(WindowManager)getSystemService(WINDOW_SERVICE);
        NotificationManager nm=(NotificationManager)getSystemService(NOTIFICATION_SERVICE);
        if(Build.VERSION.SDK_INT>=26)nm.createNotificationChannel(new NotificationChannel(CHANNEL,"Floating companions",NotificationManager.IMPORTANCE_LOW));
        Intent open=new Intent(this,MainActivity.class);
        PendingIntent pi=PendingIntent.getActivity(this,0,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,CHANNEL):new Notification.Builder(this);
        startForeground(3801,b.setContentTitle("Genesis38 companions active").setContentText("Floating animal tags and local chat are available over other apps.").setSmallIcon(android.R.drawable.ic_menu_info_details).setContentIntent(pi).setOngoing(true).build());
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
        tag.setTextColor(Color.WHITE);
        tag.setContentDescription("Open local chat with "+name);
        tag.setOnClickListener(v->toggleChat(id,name,icon));
        final int[] start={0,0,0,0,0};
        tag.setOnTouchListener((v,e)->{
            WindowManager.LayoutParams current=layouts.get(id);
            if(current==null)return false;
            if(e.getAction()==MotionEvent.ACTION_DOWN){start[0]=(int)e.getRawX();start[1]=(int)e.getRawY();start[2]=current.x;start[3]=current.y;start[4]=0;return true;}
            if(e.getAction()==MotionEvent.ACTION_MOVE){int dx=(int)e.getRawX()-start[0],dy=(int)e.getRawY()-start[1];if(Math.abs(dx)+Math.abs(dy)>10)start[4]=1;current.x=start[2]-dx;current.y=start[3]+dy;try{windows.updateViewLayout(tag,current);}catch(Exception ignored){}return true;}
            if(e.getAction()==MotionEvent.ACTION_UP){if(start[4]==0)tag.performClick();return true;}
            return true;
        });
        int index=tags.size();
        WindowManager.LayoutParams lp=new WindowManager.LayoutParams(WindowManager.LayoutParams.WRAP_CONTENT,WindowManager.LayoutParams.WRAP_CONTENT,WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE|WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,PixelFormat.TRANSLUCENT);
        lp.gravity=Gravity.TOP|Gravity.RIGHT;lp.x=12;lp.y=180+index*64;
        try{windows.addView(tag,lp);tags.put(id,tag);layouts.put(id,lp);}catch(Exception ignored){}
    }

    private void toggleChat(String id,String name,String icon){
        if(panels.containsKey(id)){View old=panels.remove(id);try{windows.removeView(old);}catch(Exception ignored){}return;}
        android.content.SharedPreferences prefs=getSharedPreferences("genesis38-floating",MODE_PRIVATE);
        String endpoint=prefs.getString("endpoint","http://127.0.0.1:11434/v1/chat/completions");
        String model=prefs.getString("model","llama3.2");
        LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setPadding(16,14,16,14);root.setBackgroundColor(0xff192334);
        TextView title=new TextView(this);title.setText(icon+" "+name+" · local subagent");title.setTextColor(Color.WHITE);title.setTextSize(17);root.addView(title);
        ScrollView scroll=new ScrollView(this);TextView transcript=new TextView(this);transcript.setTextColor(0xffe7eaf2);transcript.setTextSize(14);transcript.setPadding(4,12,4,12);scroll.addView(transcript);
        LinearLayout.LayoutParams scrollParams=new LinearLayout.LayoutParams(WindowManager.LayoutParams.MATCH_PARENT,0,1);scrollParams.topMargin=8;root.addView(scroll,scrollParams);
        String saved=prefs.getString("thread_"+id,"[]");JSONArray history;try{history=new JSONArray(saved);}catch(Exception e){history=new JSONArray();}final JSONArray[] conversation={history};
        for(int i=0;i<history.length();i++){JSONObject m=history.optJSONObject(i);if(m!=null)transcript.append(("user".equals(m.optString("role"))?"You: ":""+name+": ")+m.optString("content")+"\n\n");}
        EditText input=new EditText(this);input.setSingleLine(false);input.setMinLines(1);input.setMaxLines(3);input.setHint("Message "+name+"…");root.addView(input);
        LinearLayout actions=new LinearLayout(this);actions.setOrientation(LinearLayout.HORIZONTAL);
        Button send=new Button(this);send.setText("Send locally");Button close=new Button(this);close.setText("Close");
        actions.addView(send,new LinearLayout.LayoutParams(0,WindowManager.LayoutParams.WRAP_CONTENT,1));actions.addView(close,new LinearLayout.LayoutParams(0,WindowManager.LayoutParams.WRAP_CONTENT,1));root.addView(actions);
        WindowManager.LayoutParams lp=new WindowManager.LayoutParams(WindowManager.LayoutParams.MATCH_PARENT,Math.min((int)(getResources().getDisplayMetrics().heightPixels*.62),720),WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN|WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,PixelFormat.TRANSLUCENT);
        lp.gravity=Gravity.TOP|Gravity.CENTER_HORIZONTAL;lp.y=120;
        try{windows.addView(root,lp);panels.put(id,root);}catch(Exception e){return;}
        close.setOnClickListener(v->{panels.remove(id);try{windows.removeView(root);}catch(Exception ignored){}});
        send.setOnClickListener(v->{String q=input.getText().toString().trim();if(q.isEmpty())return;input.setText("");transcript.append("You: "+q+"\n\n");scroll.post(()->scroll.fullScroll(View.FOCUS_DOWN));send.setEnabled(false);JSONArray requestHistory;try{requestHistory=new JSONArray(conversation[0].toString());}catch(Exception copyError){requestHistory=new JSONArray();}try{requestHistory.put(new JSONObject().put("role","user").put("content",q));}catch(Exception ignored){}final JSONArray captured=requestHistory;inference.execute(()->{String answer=null,error=null;HttpURLConnection conn=null;try{URL url=new URL(endpoint);boolean loopback="localhost".equalsIgnoreCase(url.getHost())||"127.0.0.1".equals(url.getHost())||"::1".equals(url.getHost());if(!"https".equalsIgnoreCase(url.getProtocol())&&!("http".equalsIgnoreCase(url.getProtocol())&&loopback))throw new IllegalArgumentException("Use localhost HTTP or an HTTPS model endpoint.");JSONArray messages=new JSONArray();String system=prefs.getString("systemPrompt_"+id,"You are "+name+", an independent companion software subagent. Be honest and useful; do not claim sentience.");messages.put(new JSONObject().put("role","system").put("content",system));for(int i=Math.max(0,captured.length()-30);i<captured.length();i++)messages.put(captured.getJSONObject(i));JSONObject body=new JSONObject().put("model",model).put("stream",false).put("messages",messages);conn=(HttpURLConnection)url.openConnection();conn.setRequestMethod("POST");conn.setConnectTimeout(15000);conn.setReadTimeout(90000);conn.setDoOutput(true);conn.setRequestProperty("Content-Type","application/json");try(OutputStream out=conn.getOutputStream()){out.write(body.toString().getBytes(StandardCharsets.UTF_8));}int status=conn.getResponseCode();InputStream stream=status>=200&&status<300?conn.getInputStream():conn.getErrorStream();ByteArrayOutputStream bytes=new ByteArrayOutputStream();byte[] buf=new byte[4096];int n;while(stream!=null&&(n=stream.read(buf))!=-1)bytes.write(buf,0,n);String raw=bytes.toString("UTF-8");if(status<200||status>=300)throw new IllegalStateException("Model HTTP "+status+": "+raw);JSONObject result=new JSONObject(raw);JSONArray choices=result.optJSONArray("choices");if(choices!=null&&choices.length()>0)answer=choices.getJSONObject(0).optJSONObject("message").optString("content","");if(answer==null||answer.isEmpty())answer=result.optJSONObject("message")!=null?result.getJSONObject("message").optString("content",""):null;if(answer==null||answer.isEmpty())throw new IllegalStateException("Model returned no message.");captured.put(new JSONObject().put("role","assistant").put("content",answer));prefs.edit().putString("thread_"+id,captured.toString()).apply();conversation[0]=captured;}catch(Exception ex){error=ex.getMessage()==null?"Local model request failed.":ex.getMessage();}finally{if(conn!=null)conn.disconnect();}String reply=answer,problem=error;root.post(()->{send.setEnabled(true);transcript.append(reply!=null?name+": "+reply+"\n\n":"Connection issue: "+problem+"\n\n");scroll.post(()->scroll.fullScroll(View.FOCUS_DOWN));});});});
    }

    private void removeTag(String id){if(id==null)return;View panel=panels.remove(id);if(panel!=null)try{windows.removeView(panel);}catch(Exception ignored){}View v=tags.remove(id);layouts.remove(id);if(v!=null)try{windows.removeView(v);}catch(Exception ignored){}}
    @Override public void onDestroy(){for(String id:tags.keySet().toArray(new String[0]))removeTag(id);inference.shutdownNow();super.onDestroy();}
    @Override public IBinder onBind(Intent intent){return null;}
}