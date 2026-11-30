package fr.tiktakboost.mia;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.PixelFormat;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.media.Image;
import android.media.ImageReader;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.util.DisplayMetrics;
import android.view.WindowManager;
import java.io.File;
import java.io.FileOutputStream;

/** Single, user-approved screen capture. No network upload or automatic sharing. */
public class MiaScreenCaptureService extends Service {
 public static final String ACTION_CAPTURE = "fr.tiktakboost.mia.CAPTURE";
 public static final String EXTRA_RESULT = "capture_result";
 public static final String EXTRA_DATA = "capture_data";
 private static final String CHANNEL = "mia_capture";
 private MediaProjection projection;
 private VirtualDisplay display;
 private ImageReader reader;
 private final Handler handler = new Handler(Looper.getMainLooper());
 private boolean saved;
 @Override public int onStartCommand(Intent intent, int flags, int startId) {
  if (intent == null || !ACTION_CAPTURE.equals(intent.getAction())) { stopSelf(); return START_NOT_STICKY; }
  NotificationManager nm = (NotificationManager)getSystemService(Context.NOTIFICATION_SERVICE);
  nm.createNotificationChannel(new NotificationChannel(CHANNEL, "Capture d'écran Mia", NotificationManager.IMPORTANCE_LOW));
  Notification notification = new Notification.Builder(this, CHANNEL)
      .setContentTitle("Mia : capture d'écran autorisée")
      .setContentText("Capture unique en cours")
      .setSmallIcon(android.R.drawable.ic_menu_camera).setOngoing(true).build();
  startForeground(62, notification);
  int result = intent.getIntExtra(EXTRA_RESULT, 0);
  Intent data = Build.VERSION.SDK_INT >= 33
      ? intent.getParcelableExtra(EXTRA_DATA, Intent.class)
      : (Intent)intent.getParcelableExtra(EXTRA_DATA);
  if (data == null) { stopSelf(); return START_NOT_STICKY; }
  try {
   MediaProjectionManager manager = (MediaProjectionManager)getSystemService(Context.MEDIA_PROJECTION_SERVICE);
   projection = manager.getMediaProjection(result, data);
   if (projection == null) { stopSelf(); return START_NOT_STICKY; }
   projection.registerCallback(new MediaProjection.Callback() {
    @Override public void onStop() { stopSelf(); }
   }, handler);
   DisplayMetrics metrics = new DisplayMetrics();
   ((WindowManager)getSystemService(WINDOW_SERVICE)).getDefaultDisplay().getRealMetrics(metrics);
   int width=metrics.widthPixels, height=metrics.heightPixels;
   reader = ImageReader.newInstance(width, height, PixelFormat.RGBA_8888, 2);
   reader.setOnImageAvailableListener(source -> {
    if (saved) return;
    Image image = source.acquireLatestImage();
    if (image == null) return;
    try {
     Image.Plane plane = image.getPlanes()[0];
     int stride=plane.getRowStride(), pixelStride=plane.getPixelStride();
     Bitmap padded=Bitmap.createBitmap(width+(stride-pixelStride*width)/pixelStride,height,Bitmap.Config.ARGB_8888);
     padded.copyPixelsFromBuffer(plane.getBuffer());
     Bitmap cropped=Bitmap.createBitmap(padded,0,0,width,height);
     padded.recycle();
     File folder=new File(getFilesDir(),"screenshots");
     if (!folder.exists() && !folder.mkdirs()) throw new IllegalStateException("Cannot create screenshot directory");
     File target=new File(folder,"mia-capture-"+System.currentTimeMillis()+".png");
     try (FileOutputStream stream=new FileOutputStream(target)) {
      if (!cropped.compress(Bitmap.CompressFormat.PNG,100,stream)) throw new IllegalStateException("PNG encoding failed");
     }
     cropped.recycle();
     saved=true;
     sendBroadcast(new Intent("fr.tiktakboost.mia.CAPTURE_SAVED").setPackage(getPackageName()));
     stopSelf();
    } catch (Exception ignored) { stopSelf(); }
    finally { image.close(); }
   }, handler);
   display=projection.createVirtualDisplay("MiaCapture",width,height,metrics.densityDpi,
       DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,reader.getSurface(),null,handler);
   handler.postDelayed(this::stopSelf,10000);
  } catch (Exception ignored) { stopSelf(); }
  return START_NOT_STICKY;
 }
 @Override public void onDestroy() {
  handler.removeCallbacksAndMessages(null);
  if (display != null) { display.release(); display=null; }
  if (reader != null) { reader.close(); reader=null; }
  if (projection != null) { MediaProjection p=projection; projection=null; p.stop(); }
  super.onDestroy();
 }
 @Override public IBinder onBind(Intent intent) { return null; }
}
