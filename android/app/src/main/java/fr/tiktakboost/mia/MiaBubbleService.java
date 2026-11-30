package fr.tiktakboost.mia;

import android.app.Service;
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
 private WindowManager manager;
 private View bubble;
 private WindowManager.LayoutParams params;
 @Override public int onStartCommand(Intent intent, int flags, int startId) {
  if (Build.VERSION.SDK_INT < 23 || !Settings.canDrawOverlays(this)) { stopSelf(); return START_NOT_STICKY; }
  if (bubble != null) return START_STICKY;
  manager = (WindowManager) getSystemService(WINDOW_SERVICE);
  TextView view = new TextView(this);
  view.setText("Mia");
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
   float downX, downY; int startX, startY; boolean moved;
   @Override public boolean onTouch(View v, MotionEvent e) {
    switch (e.getAction()) {
     case MotionEvent.ACTION_DOWN:
      downX=e.getRawX(); downY=e.getRawY(); startX=params.x; startY=params.y; moved=false; return true;
     case MotionEvent.ACTION_MOVE:
      if (Math.abs(e.getRawX()-downX)>12 || Math.abs(e.getRawY()-downY)>12) moved=true;
      params.x=startX+(int)(e.getRawX()-downX);
      params.y=startY+(int)(e.getRawY()-downY);
      manager.updateViewLayout(bubble,params); return true;
     case MotionEvent.ACTION_UP:
      if (!moved) {
       Intent open=new Intent(MiaBubbleService.this,MainActivity.class);
       open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
       startActivity(open);
      }
      return true;
    }
    return false;
   }
  });
  bubble=view;
  manager.addView(bubble,params);
  return START_STICKY;
 }
 @Override public void onDestroy() {
  if (bubble != null && manager != null) manager.removeView(bubble);
  bubble=null; super.onDestroy();
 }
 @Override public IBinder onBind(Intent intent) { return null; }
}
