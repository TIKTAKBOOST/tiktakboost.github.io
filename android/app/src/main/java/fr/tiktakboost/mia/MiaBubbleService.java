package fr.tiktakboost.mia;

import android.app.Service;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.content.Intent;
import android.graphics.PixelFormat;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.IBinder;
import android.provider.Settings;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.TextView;

/** User-enabled, movable overlay. Never reads the content of other apps. */
public class MiaBubbleService extends Service {
 private static final String CHANNEL = "mia_presence";
 private final Handler handler = new Handler(Looper.getMainLooper());
 private WindowManager manager;
 private View bubble;
 private WindowManager.LayoutParams params;
 @Override public int onStartCommand(Intent intent, int flags, int startId) {
  if (Build.VERSION.SDK_INT < 23 || !Settings.canDrawOverlays(this)) { stopSelf(); return START_NOT_STICKY; }
  if (bubble != null) return START_STICKY;
  startPresenceNotification();
  manager = (WindowManager) getSystemService(WINDOW_SERVICE);
  TextView view = new TextView(this);
  updateLabel(view);
  view.setTextColor(Color.WHITE);
  view.setTextSize(15);
  view.setGravity(Gravity.CENTER);
  GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
      new int[]{0xff5143a8, 0xff187e99});
  bg.setCornerRadius(100);
  view.setBackground(bg);
  int size = (int)(64 * getResources().getDisplayMetrics().density);
  params = new WindowManager.LayoutParams(size, size,
      Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
      PixelFormat.TRANSLUCENT);
  params.gravity = Gravity.TOP | Gravity.START;
  params.x = 20; params.y = 220;
  view.setOnTouchListener(new View.OnTouchListener() {
   float downX, downY; int startX, startY; boolean moved; boolean held;
   Runnable hold = () -> { held=true; toggleMute(view); };
   @Override public boolean onTouch(View v, MotionEvent e) {
    switch (e.getAction()) {
     case MotionEvent.ACTION_DOWN:
      downX=e.getRawX(); downY=e.getRawY(); startX=params.x; startY=params.y; moved=false; held=false;
      handler.postDelayed(hold, 650); return true;
     case MotionEvent.ACTION_MOVE:
      if (Math.abs(e.getRawX()-downX)>12 || Math.abs(e.getRawY()-downY)>12) { moved=true; handler.removeCallbacks(hold); }
      params.x=startX+(int)(e.getRawX()-downX);
      params.y=startY+(int)(e.getRawY()-downY);
      manager.updateViewLayout(bubble,params); return true;
     case MotionEvent.ACTION_UP:
      handler.removeCallbacks(hold);
      if (!moved && !held) {
       Intent open=new Intent(MiaBubbleService.this,MainActivity.class);
       open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
       startActivity(open);
      }
      return true;
    }
    if (e.getAction() == MotionEvent.ACTION_CANCEL) { handler.removeCallbacks(hold); return true; }
    return false;
   }
  });
  bubble=view;
  manager.addView(bubble,params);
  return START_STICKY;
 }
 private void updateLabel(TextView view) {
  view.setText(getSharedPreferences("mia_controls", MODE_PRIVATE).getBoolean("muted", false) ? "Muet" : "Mia");
 }
 private void toggleMute(TextView view) {
  boolean muted = !getSharedPreferences("mia_controls", MODE_PRIVATE).getBoolean("muted", false);
  getSharedPreferences("mia_controls", MODE_PRIVATE).edit().putBoolean("muted", muted).apply();
  updateLabel(view);
  sendBroadcast(new Intent("fr.tiktakboost.mia.MUTE_CHANGED").setPackage(getPackageName()));
 }
 private void startPresenceNotification() {
  NotificationManager nm = (NotificationManager)getSystemService(Context.NOTIFICATION_SERVICE);
  nm.createNotificationChannel(new NotificationChannel(CHANNEL, "Présence Mia", NotificationManager.IMPORTANCE_LOW));
  Intent open = new Intent(this, MainActivity.class);
  PendingIntent pending = PendingIntent.getActivity(this, 0, open,
      PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  Notification notification = new Notification.Builder(this, CHANNEL)
      .setContentTitle("Mia est disponible")
      .setContentText("Appui long sur la bulle : sourdine / réactivation")
      .setSmallIcon(android.R.drawable.ic_dialog_info)
      .setContentIntent(pending).setOngoing(true).build();
  startForeground(61, notification);
 }
 @Override public void onDestroy() {
  if (bubble != null && manager != null) manager.removeView(bubble);
  bubble=null; super.onDestroy();
 }
 @Override public IBinder onBind(Intent intent) { return null; }
}
