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
import android.content.Intent;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.webkit.JsPromptResult;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.Locale;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
public class MainActivity extends Activity {
 private static final String SITE_HOST = "miauniverse.github.io";
 private static final String SITE_URL = "https://" + SITE_HOST;
 private WebView web;
 private TextToSpeech voice;
 private boolean frenchReady;
 private String exportText;
 private boolean home(String url) {
  return (SITE_URL + "/").equals(url) || (SITE_URL + "/index.html").equals(url);
 }
 private void signal(String kind, String data) {
  runOnUiThread(() -> {
   if (web != null && home(web.getUrl())) web.evaluateJavascript("window.miaAndroidEvent?.(" +
       JSONObject.quote(kind) + "," + JSONObject.quote(data) + ")", null);
  });
 }
 private String command(String action, String data) {
  try {
   switch (action) {
    case "listen":
     Intent listen = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
     listen.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
     listen.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "fr-FR");
     startActivityForResult(listen, 201);
     break;
    case "stop": voice.stop(); break;
    case "say":
     JSONObject line = new JSONObject(data);
     if (!frenchReady || voice.speak(line.getString("text"), TextToSpeech.QUEUE_FLUSH, null,
         line.getString("id")) == TextToSpeech.ERROR) return "Voix française Android indisponible.";
     break;
    case "open":
     startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
         .setType("*/*"), 202);
     break;
    case "save":
     exportText = data;
     startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
         .setType("text/plain").putExtra(Intent.EXTRA_TITLE, "reponse-mia.txt"), 203);
     break;
    default: return "Commande inconnue.";
   }
   return "";
  } catch (Exception e) { return "Fonction Android indisponible sur cet appareil."; }
 }
 @Override protected void onActivityResult(int request, int result, Intent data) {
  super.onActivityResult(request, result, data);
  try {
   if (result != RESULT_OK || data == null || !home(web.getUrl())) return;
   if (request == 201) {
    ArrayList<String> words = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
    if (words != null && !words.isEmpty()) signal("question", words.get(0));
   } else if (request == 202 && data.getData() != null) {
    try (InputStream input = getContentResolver().openInputStream(data.getData())) {
     ByteArrayOutputStream bytes = new ByteArrayOutputStream();
     byte[] buffer = new byte[4096];
     int n;
     while ((n = input.read(buffer)) != -1) {
      if (bytes.size() + n > 10000) throw new IOException();
      bytes.write(buffer, 0, n);
     }
     String content = StandardCharsets.UTF_8.newDecoder().decode(java.nio.ByteBuffer.wrap(bytes.toByteArray())).toString();
     signal("file", content);
    }
   } else if (request == 203 && data.getData() != null && exportText != null) {
    try (OutputStream output = getContentResolver().openOutputStream(data.getData(), "wt")) {
     output.write(exportText.getBytes(StandardCharsets.UTF_8));
    }
    signal("status", "Fichier enregistré.");
   }
  } catch (Exception e) { signal("status", request == 202 ? "Choisis un petit fichier texte UTF-8." : "Enregistrement impossible."); }
  finally { if (request == 203) exportText = null; }
 }
 @Override public void onCreate(Bundle state) {
  super.onCreate(state);
  if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED)
    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 101);
  voice = new TextToSpeech(this, code -> {
   if (code != TextToSpeech.SUCCESS || voice == null) return;
   frenchReady = voice.setLanguage(Locale.FRANCE) >= TextToSpeech.LANG_AVAILABLE;
   voice.setOnUtteranceProgressListener(new UtteranceProgressListener() {
    public void onStart(String id) { signal("start", id); }
    public void onDone(String id) { signal("end", id); }
    public void onError(String id) { signal("error", id); }
   });
  });
  web = new WebView(this);
  web.getSettings().setJavaScriptEnabled(true);
  web.getSettings().setUserAgentString(web.getSettings().getUserAgentString() + " MiaAndroidApp/1.0 MiaNativeVoice/1");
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
   @Override public boolean onJsPrompt(WebView view, String url, String message, String value, JsPromptResult result) {
    if (!home(url) || !home(view.getUrl()) || !message.startsWith("mia:")) return false;
    result.confirm(command(message.substring(4), value));
    return true;
   }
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
 @Override protected void onDestroy(){ if (voice != null) { voice.stop(); voice.shutdown(); } web.destroy(); web = null; super.onDestroy(); }
}