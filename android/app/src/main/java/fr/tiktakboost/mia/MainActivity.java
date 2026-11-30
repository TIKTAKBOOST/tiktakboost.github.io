package fr.tiktakboost.mia;
import android.Manifest;
import android.app.AlertDialog;
import android.provider.Settings;
import android.content.Context;
import android.content.BroadcastReceiver;
import android.content.IntentFilter;
import android.media.projection.MediaProjectionManager;
import android.app.Activity;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.SpeechRecognizer;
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
 private final Handler microphoneHandler = new Handler(Looper.getMainLooper());
 private final Runnable listenAgain = this::startLiveListening;
 private SpeechRecognizer recognizer;
 private boolean foreground;
 private boolean liveListening;
 private boolean localRecognition;
 private volatile boolean miaSpeaking;
 private int recognitionFailures;

 private final BroadcastReceiver muteReceiver = new BroadcastReceiver() {
  @Override public void onReceive(Context context, Intent intent) {
   if (muted()) {
    releaseMicrophone();
    if (voice != null) voice.stop();
    miaSpeaking = false;
    signal("status", "Mia est en sourdine.");
   } else if (foreground) {
    signal("status", "Mia est réactivée.");
    startLiveListening();
   }
  }
 };
 private boolean muted() { return getSharedPreferences("mia_controls", MODE_PRIVATE).getBoolean("muted", false); }
 private void offerBubble() {
  if (Build.VERSION.SDK_INT < 23) return;
  if (Settings.canDrawOverlays(this)) {
   if (getPreferences(MODE_PRIVATE).getBoolean("bubble_enabled", false))
    startForegroundService(new Intent(this, MiaBubbleService.class));
   return;
  }
  if (getPreferences(MODE_PRIVATE).getBoolean("bubble_prompted", false)) return;
  getPreferences(MODE_PRIVATE).edit().putBoolean("bubble_prompted", true).apply();
  new AlertDialog.Builder(this).setTitle("Bulle flottante Mia")
    .setMessage("Souhaites-tu afficher Mia au-dessus des autres applications ? Cette autorisation ne donne pas accès à leurs données.")
    .setPositiveButton("Autoriser", (dialog, which) -> {
     getPreferences(MODE_PRIVATE).edit().putBoolean("bubble_enabled", true).apply();
     Intent settings = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
        Uri.parse("package:" + getPackageName()));
     startActivity(settings);
    })
    .setNegativeButton("Plus tard", (dialog, which) -> {}).show();
 }

 private void releaseMicrophone() {
  microphoneHandler.removeCallbacks(listenAgain);
  SpeechRecognizer previous = recognizer;
  recognizer = null;
  if (previous != null) previous.destroy();
 }

 private void retryListening(SpeechRecognizer source, int delay) {
  if (recognizer != source) return;
  releaseMicrophone();
  if (foreground && liveListening && !muted()) microphoneHandler.postDelayed(listenAgain, delay);
 }

 private void startLiveListening() {
  if (muted() || !foreground || !liveListening || recognizer != null || web == null || !home(web.getUrl())
      || checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) return;

  try {
   if (localRecognition) {
    if (Build.VERSION.SDK_INT < 31 || !SpeechRecognizer.isOnDeviceRecognitionAvailable(this)) {
     signal("mic-paused", "Dictée hors ligne indisponible sur ce téléphone. Tu peux écrire.");
     return;
    }
    recognizer = SpeechRecognizer.createOnDeviceSpeechRecognizer(this);
   } else {
    if (!SpeechRecognizer.isRecognitionAvailable(this)) {
     signal("mic-paused", "Service de dictée Android indisponible. Tu peux écrire.");
     return;
    }
    recognizer = SpeechRecognizer.createSpeechRecognizer(this);
   }

   SpeechRecognizer source = recognizer;
   source.setRecognitionListener(new RecognitionListener() {
    private void forward(Bundle result, String event) {
     if (recognizer != source) return;
     ArrayList<String> words = result.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
     if (words != null && !words.isEmpty()) signal(event, words.get(0));
    }
    public void onReadyForSpeech(Bundle params) {
     if (recognizer == source) signal("mic-ready", "");
    }
    public void onBeginningOfSpeech() {}
    public void onRmsChanged(float rms) {}
    public void onBufferReceived(byte[] buffer) {}
    public void onEndOfSpeech() {}
    public void onEvent(int type, Bundle extras) {}
    public void onPartialResults(Bundle partial) { forward(partial, "partial-question"); }
    public void onResults(Bundle result) {
     recognitionFailures = 0;
     forward(result, "live-question");
     retryListening(source, 250);
    }
    public void onError(int error) {
     if (recognizer != source) return;
     if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
      recognitionFailures = 0;
      retryListening(source, 500);
     } else if (error != SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS && ++recognitionFailures < 3) {
      retryListening(source, 1500);
     } else {
      releaseMicrophone();
      signal("mic-paused", localRecognition
          ? "Dictée française hors ligne indisponible. Tu peux écrire."
          : "La dictée Android est indisponible. Réactive le micro pour réessayer.");
     }
    }
   });
   Intent request = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
   request.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
   request.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "fr-FR");
   request.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
   request.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, localRecognition);
   source.startListening(request);
  } catch (RuntimeException error) {
   releaseMicrophone();
   signal("mic-paused", "Impossible de démarrer la dictée Android. Tu peux écrire.");
  }
 }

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
    case "task-start":
     JSONObject task=new JSONObject(data);
     return MiaTaskManager.startReminder(task.getString("label"),task.getInt("seconds"));
    case "task-list": return MiaTaskManager.status();
    case "task-cancel": return MiaTaskManager.cancel(Integer.parseInt(data));
    case "live-mic":
     liveListening = !"off".equals(data);
     localRecognition = "local".equals(data);
     recognitionFailures = 0;
     releaseMicrophone();
     if (liveListening && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
      requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 101);
     } else {
      startLiveListening();
     }
     break;
    case "stop": if (voice != null) voice.stop(); miaSpeaking = false; break;
    case "say":
     if (muted()) return "Mia est en sourdine.";
     JSONObject line = new JSONObject(data);
     miaSpeaking = true;
     // Keep speech recognition active for user barge-in while Mia is speaking.
     if (voice == null || !frenchReady || voice.speak(line.getString("text"), TextToSpeech.QUEUE_FLUSH, null,
         line.getString("id")) == TextToSpeech.ERROR) { miaSpeaking = false; microphoneHandler.postDelayed(listenAgain, 350); return "Voix française Android indisponible."; }
     break;
    case "record-screen":
     new AlertDialog.Builder(this).setTitle("Enregistrer l’écran")
       .setMessage("Autorises-tu un enregistrement vidéo de 60 secondes maximum, sans microphone ? Le fichier restera privé sur ce téléphone.")
       .setPositiveButton("Continuer", (dialog, which) -> {
        MediaProjectionManager manager = (MediaProjectionManager)getSystemService(Context.MEDIA_PROJECTION_SERVICE);
        startActivityForResult(manager.createScreenCaptureIntent(), 205);
       })
       .setNegativeButton("Annuler", (dialog, which) -> {}).show();
     break;
    case "stop-recording":
     stopService(new Intent(this,MiaScreenRecordService.class));
     break;
    case "capture-screen":
     new AlertDialog.Builder(this).setTitle("Capture d’écran")
       .setMessage("Autorises-tu Mia à prendre une seule capture de l’écran ? Elle restera enregistrée localement et ne sera pas envoyée à une IA.")
       .setPositiveButton("Continuer", (dialog, which) -> {
        MediaProjectionManager manager = (MediaProjectionManager)getSystemService(Context.MEDIA_PROJECTION_SERVICE);
        startActivityForResult(manager.createScreenCaptureIntent(), 204);
       })
       .setNegativeButton("Annuler", (dialog, which) -> {}).show();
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
   if (request == 205) {
    Intent recording=new Intent(this,MiaScreenRecordService.class);
    recording.setAction(MiaScreenRecordService.START);
    recording.putExtra(MiaScreenRecordService.RESULT,result);
    recording.putExtra(MiaScreenRecordService.DATA,data);
    startForegroundService(recording);
    return;
   }
   if (request == 204) {
    Intent capture = new Intent(this, MiaScreenCaptureService.class);
    capture.setAction(MiaScreenCaptureService.ACTION_CAPTURE);
    capture.putExtra(MiaScreenCaptureService.EXTRA_RESULT, result);
    capture.putExtra(MiaScreenCaptureService.EXTRA_DATA, data);
    startForegroundService(capture);
    return;
   }
   if (request == 202 && data.getData() != null) {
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
  IntentFilter muteFilter = new IntentFilter("fr.tiktakboost.mia.MUTE_CHANGED");
  if (Build.VERSION.SDK_INT >= 33) registerReceiver(muteReceiver, muteFilter, Context.RECEIVER_NOT_EXPORTED);
  else registerReceiver(muteReceiver, muteFilter);
  voice = new TextToSpeech(this, code -> {
   if (code != TextToSpeech.SUCCESS || voice == null) return;
   frenchReady = voice.setLanguage(Locale.FRANCE) >= TextToSpeech.LANG_AVAILABLE;
   voice.setOnUtteranceProgressListener(new UtteranceProgressListener() {
    public void onStart(String id) { signal("start", id); }
    public void onDone(String id) { miaSpeaking = false; signal("end", id); microphoneHandler.postDelayed(listenAgain, 350); }
    public void onError(String id) { miaSpeaking = false; signal("error", id); microphoneHandler.postDelayed(listenAgain, 350); }
   });
  });
  web = new WebView(this);
  web.getSettings().setJavaScriptEnabled(true);
  web.getSettings().setUserAgentString(web.getSettings().getUserAgentString() + " MiaAndroidApp/1.0 MiaNativeVoice/1 MiaLiveVoice/1");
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
  offerBubble();
 }
 @Override protected void onResume() {
  super.onResume();
  foreground = true;
  offerBubble();
  if (muted()) { releaseMicrophone(); if (voice != null) voice.stop(); }
  else startLiveListening();
 }
 @Override protected void onPause() {
  foreground = false;
  releaseMicrophone();
  if (voice != null) voice.stop();
  signal("background", "");
  super.onPause();
 }
 @Override public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
  super.onRequestPermissionsResult(request, permissions, results);
  if (request != 101 || !liveListening) return;
  if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) startLiveListening();
  else signal("mic-paused", "Autorise le microphone Android pour parler à Mia, ou utilise le clavier.");
 }
 @Override public void onBackPressed() { if(web.canGoBack()) web.goBack(); else super.onBackPressed(); }
 @Override protected void onDestroy(){ unregisterReceiver(muteReceiver); releaseMicrophone(); if (voice != null) { voice.stop(); voice.shutdown(); } web.destroy(); web = null; super.onDestroy(); }
}