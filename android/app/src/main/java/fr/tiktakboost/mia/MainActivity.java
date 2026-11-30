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
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.IOException;
public class MainActivity extends Activity {
 private static final String SITE_HOST = "miauniverse.github.io";
 private static final String SITE_URL = "https://" + SITE_HOST;
 private WebView web;
 @Override public void onCreate(Bundle state) {
  super.onCreate(state);
  if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED)
    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 101);
  web = new WebView(this);
  web.getSettings().setJavaScriptEnabled(true);
  web.getSettings().setUserAgentString(web.getSettings().getUserAgentString() + " MiaAndroidApp/1.0");
  web.getSettings().setDomStorageEnabled(true);
  web.getSettings().setMediaPlaybackRequiresUserGesture(true);
  web.getSettings().setAllowFileAccess(false);
  web.getSettings().setAllowContentAccess(false);
  web.setWebViewClient(new WebViewClient() {
   @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
    Uri url = request.getUrl();
    if (!"GET".equals(request.getMethod()) || !"https".equals(url.getScheme())
        || !SITE_HOST.equals(url.getHost()) || (url.getPort() != -1 && url.getPort() != 443)) {
     return null;
    }
    String path = url.getPath();
    if ("/".equals(path)) path = "/index.html";
    if (path == null || !path.matches("/[a-zA-Z0-9_-]+[.](html|css|js|webp)")) return null;

    String mimeType;
    if (path.endsWith(".html")) mimeType = "text/html";
    else if (path.endsWith(".css")) mimeType = "text/css";
    else if (path.endsWith(".js")) mimeType = "text/javascript";
    else mimeType = "image/webp";
    try {
     return new WebResourceResponse(
         mimeType, path.endsWith(".webp") ? null : "UTF-8", getAssets().open(path.substring(1)));
    } catch (IOException ignored) {
     return null;
    }
   }
  });
  web.setWebChromeClient(new WebChromeClient() {
   @Override public void onPermissionRequest(PermissionRequest request) {
    if (!SITE_URL.equals(request.getOrigin().toString())) { request.deny(); return; }
    if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) { request.deny(); return; }
    for (String resource : request.getResources()) {
     if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)) { runOnUiThread(() -> request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE})); return; }
    }
    request.deny();
   }
  });
  setContentView(web);
  web.loadUrl(SITE_URL + "/");
 }
 @Override public void onBackPressed() { if(web.canGoBack()) web.goBack(); else super.onBackPressed(); }
 @Override protected void onDestroy(){ web.destroy(); super.onDestroy(); }
}