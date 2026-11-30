package fr.tiktakboost.mia;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.media.MediaRecorder;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.util.DisplayMetrics;
import android.view.WindowManager;
import java.io.File;

/** User-approved, time-limited screen-only recording. No audio or network upload. */
public class MiaScreenRecordService extends Service {
 public static final String START="fr.tiktakboost.mia.RECORD_START";
 public static final String STOP="fr.tiktakboost.mia.RECORD_STOP";
 public static final String RESULT="record_result";
 public static final String DATA="record_data";
 private static final String CHANNEL="mia_screen_record";
 private final Handler handler=new Handler(Looper.getMainLooper());
 private MediaProjection projection;
 private MediaRecorder recorder;
 private VirtualDisplay display;
 private boolean recording;
 private File output;
 @Override public int onStartCommand(Intent intent,int flags,int startId) {
  if(intent==null) { stopSelf(); return START_NOT_STICKY; }
  if(STOP.equals(intent.getAction())) { stopSelf(); return START_NOT_STICKY; }
  if(!START.equals(intent.getAction()) || recording) return START_NOT_STICKY;
  NotificationManager nm=(NotificationManager)getSystemService(Context.NOTIFICATION_SERVICE);
  nm.createNotificationChannel(new NotificationChannel(CHANNEL,"Enregistrement écran Mia",NotificationManager.IMPORTANCE_LOW));
  Intent stop=new Intent(this,MiaScreenRecordService.class).setAction(STOP);
  PendingIntent stopAction=PendingIntent.getService(this,12,stop,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  Notification note=new Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.presence_video_online)
      .setContentTitle("Mia enregistre l'écran").setContentText("Vidéo locale, sans microphone. Durée maximum : 60 secondes.")
      .addAction(android.R.drawable.ic_media_pause,"Arrêter",stopAction).setOngoing(true).build();
  startForeground(63,note);
  try {
   Intent data=Build.VERSION.SDK_INT>=33?intent.getParcelableExtra(DATA,Intent.class):(Intent)intent.getParcelableExtra(DATA);
   if(data==null) throw new IllegalStateException("Missing screen consent");
   MediaProjectionManager manager=(MediaProjectionManager)getSystemService(Context.MEDIA_PROJECTION_SERVICE);
   projection=manager.getMediaProjection(intent.getIntExtra(RESULT,0),data);
   if(projection==null) throw new IllegalStateException("Screen capture not authorized");
   projection.registerCallback(new MediaProjection.Callback() {
    @Override public void onStop(){stopSelf();}
   },handler);
   DisplayMetrics metrics=new DisplayMetrics();
   ((WindowManager)getSystemService(WINDOW_SERVICE)).getDefaultDisplay().getRealMetrics(metrics);
   int width=Math.max(2,(metrics.widthPixels/2)*2),height=Math.max(2,(metrics.heightPixels/2)*2);
   File folder=new File(getFilesDir(),"recordings");
   if(!folder.exists()&&!folder.mkdirs()) throw new IllegalStateException("Storage unavailable");
   output=new File(folder,"mia-video-"+System.currentTimeMillis()+".mp4");
   recorder=new MediaRecorder();
   recorder.setVideoSource(MediaRecorder.VideoSource.SURFACE);
   recorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
   recorder.setVideoEncoder(MediaRecorder.VideoEncoder.H264);
   recorder.setVideoSize(width,height);
   recorder.setVideoFrameRate(24);
   recorder.setVideoEncodingBitRate(3000000);
   recorder.setOutputFile(output.getAbsolutePath());
   recorder.prepare();
   display=projection.createVirtualDisplay("MiaVideo",width,height,metrics.densityDpi,
       DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,recorder.getSurface(),null,handler);
   recorder.start();
   recording=true;
   handler.postDelayed(this::stopSelf,60000);
  } catch(Exception error){stopSelf();}
  return START_NOT_STICKY;
 }
 @Override public void onDestroy(){
  handler.removeCallbacksAndMessages(null);
  if(recording && recorder!=null){
   try {recorder.stop();}catch(RuntimeException error){if(output!=null)output.delete();}
  }
  recording=false;
  if(display!=null){display.release();display=null;}
  if(recorder!=null){recorder.reset();recorder.release();recorder=null;}
  if(projection!=null){MediaProjection p=projection;projection=null;p.stop();}
  super.onDestroy();
 }
 @Override public IBinder onBind(Intent intent){return null;}
}
