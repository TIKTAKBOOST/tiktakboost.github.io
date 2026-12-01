package fr.tiktakboost.mia;
import android.Manifest;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.PermissionRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.content.pm.PackageManager;
import android.os.Build;
public class MainActivity extends Activity {
 private WebView web;
 private LearningMemory learningMemory;
 private InternetResearch internetResearch;
 @Override public void onCreate(Bundle state) {
  super.onCreate(state);
  learningMemory = new LearningMemory(this);
  internetResearch = new InternetResearch();
  if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED)
    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 101);
  web = new WebView(this);
  web.getSettings().setJavaScriptEnabled(true);
  web.getSettings().setDomStorageEnabled(true);
  web.getSettings().setMediaPlaybackRequiresUserGesture(true);
  web.setWebViewClient(new WebViewClient());
  web.setWebChromeClient(new WebChromeClient() {
   @Override public void onPermissionRequest(PermissionRequest request) {
    if (!"https://tiktakboost.github.io".equals(request.getOrigin().toString())) { request.deny(); return; }
    if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) { request.deny(); return; }
    for (String resource : request.getResources()) {
     if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)) { runOnUiThread(() -> request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE})); return; }
    }
    request.deny();
   }
  });
  setContentView(web);
  web.loadUrl("https://tiktakboost.github.io/mia/");
 }
 @Override public void onBackPressed() { if(web.canGoBack()) web.goBack(); else super.onBackPressed(); }
 @Override protected void onDestroy(){ internetResearch.shutdown(); web.destroy(); super.onDestroy(); }
}