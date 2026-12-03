package fr.tiktakboost.mia;
import android.Manifest;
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
import android.webkit.ValueCallback;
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
 private ValueCallback<Uri[]> pendingPhotoChooser;
 private final Handler microphoneHandler = new Handler(Looper.getMainLooper());
 private final Runnable listenAgain = this::startLiveListening;
 private SpeechRecognizer recognizer;
 private boolean foreground;
 private boolean liveListening;
 private boolean localRecognition;
 private volatile boolean miaSpeaking;
 private volatile String activeSpeechId;
 private int recognitionFailures;

 private void releaseMicrophone() {
  microphoneHandler.removeCallbacks(listenAgain);
  SpeechRecognizer previous = recognizer;
  recognizer = null;
  if (previous != null) previous.destroy();
 }

 private void retryListening(SpeechRecognizer source, int delay) {
  if (recognizer != source) return;
  releaseMicrophone();
  if (foreground && liveListening ) microphoneHandler.postDelayed(listenAgain, delay);
 }

 private void startLiveListening() {
  if (!foreground || !liveListening || miaSpeaking || recognizer != null || web == null || !home(web.getUrl())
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
    case "stop":
     activeSpeechId = null;
     if (voice != null) voice.stop();
     miaSpeaking = false;
     microphoneHandler.postDelayed(listenAgain, 1200);
     break;
    case "say":
     JSONObject line = new JSONObject(data);
     miaSpeaking = true;
     activeSpeechId = line.getString("id");
     microphoneHandler.removeCallbacks(listenAgain);
     // Pause Android speech recognition while Mia speaks to prevent acoustic echo.
     releaseMicrophone();
     if (voice == null || !frenchReady || voice.speak(line.getString("text"), TextToSpeech.QUEUE_FLUSH, null,
         line.getString("id")) == TextToSpeech.ERROR) { activeSpeechId = null; miaSpeaking = false; microphoneHandler.postDelayed(listenAgain, 1200); return "Voix française Android indisponible."; }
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
    case "save-guide":
     startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
         .setType("application/pdf").putExtra(Intent.EXTRA_TITLE, "LunIa-Survivor-Guide-hors-reseau.pdf"), 205);
     break;
    default: return "Commande inconnue.";
   }
   return "";
  } catch (Exception e) { return "Fonction Android indisponible sur cet appareil."; }
 }
 @Override protected void onActivityResult(int request, int result, Intent data) {
  super.onActivityResult(request, result, data);
  if (request == 205) {
   if (result != RESULT_OK || data == null || data.getData() == null || !home(web.getUrl())) return;
   try (InputStream input = getAssets().open("guide-survie-hors-reseau-mia.pdf");
        OutputStream output = getContentResolver().openOutputStream(data.getData(), "wt")) {
    if (output == null) throw new IOException();
    byte[] buffer = new byte[8192];
    int n;
    while ((n = input.read(buffer)) != -1) output.write(buffer, 0, n);
    signal("status", "Guide PDF enregistré. Tu peux l’ouvrir hors réseau avec un lecteur PDF.");
   } catch (Exception error) { signal("status", "Impossible d’enregistrer le guide PDF."); }
   return;
  }
  if (request == 204) {
   ValueCallback<Uri[]> callback = pendingPhotoChooser;
   pendingPhotoChooser = null;
   if (callback != null) callback.onReceiveValue(validatePhotoUris(WebChromeClient.FileChooserParams.parseResult(result, data)));
   return;
  }
  try {
   if (result != RESULT_OK || data == null || !home(web.getUrl())) return;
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
 private Uri[] validatePhotoUris(Uri[] candidates) {
  if (candidates == null) return null;
  ArrayList<Uri> images = new ArrayList<>();
  for (Uri uri : candidates) {
   if (uri == null || !"content".equals(uri.getScheme()) || uri.getAuthority() == null
       || uri.getAuthority().startsWith(getPackageName())) continue;
   String type = getContentResolver().getType(uri);
   if (type != null && type.toLowerCase(Locale.ROOT).startsWith("image/")) images.add(uri);
  }
  return images.isEmpty() ? null : images.toArray(new Uri[0]);
 }
 @Override public void onCreate(Bundle state) {
  super.onCreate(state);
  voice = new TextToSpeech(this, code -> {
   if (code != TextToSpeech.SUCCESS || voice == null) return;
   frenchReady = voice.setLanguage(Locale.FRANCE) >= TextToSpeech.LANG_AVAILABLE;
   voice.setOnUtteranceProgressListener(new UtteranceProgressListener() {
    public void onStart(String id) { if (id.equals(activeSpeechId)) signal("start", id); }
    public void onDone(String id) { if (!id.equals(activeSpeechId)) return; activeSpeechId = null; miaSpeaking = false; signal("end", id); microphoneHandler.postDelayed(listenAgain, 1200); }
    public void onError(String id) { if (!id.equals(activeSpeechId)) return; activeSpeechId = null; miaSpeaking = false; signal("error", id); microphoneHandler.postDelayed(listenAgain, 1200); }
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
   private boolean isAllowedAppUrl(Uri url) {
    return url != null && "https".equals(url.getScheme()) && SITE_HOST.equals(url.getHost())
        && (url.getPort() == -1 || url.getPort() == 443);
   }
   @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
    // Keep navigation inside the bundled Mia site. External links cannot turn the app WebView
    // into an arbitrary web browser or inherit the app's microphone bridge.
    return !isAllowedAppUrl(request.getUrl());
   }
   @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
    return !isAllowedAppUrl(Uri.parse(url));
   }
   @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
    Uri url = request.getUrl();
    if (!"GET".equals(request.getMethod()) || !isAllowedAppUrl(url)) {
     return null;
    }
    String path = url.getPath();
    if ("/".equals(path)) path = "/index.html";
    if (path == null || !path.matches("/[a-zA-Z0-9_-]+[.](html|css|js|webp|svg)")) return null;

    String mimeType;
    if (path.endsWith(".html")) mimeType = "text/html";
    else if (path.endsWith(".css")) mimeType = "text/css";
    else if (path.endsWith(".js")) mimeType = "text/javascript";
    else if (path.endsWith(".svg")) mimeType = "image/svg+xml";
    else mimeType = "image/webp";
    try {
     return new WebResourceResponse(
         mimeType, (path.endsWith(".webp")) ? null : "UTF-8", getAssets().open(path.substring(1)));
    } catch (IOException ignored) {
     String fallback = "<html lang=\"fr\"><meta charset=\"utf-8\"><body>Ressource locale Mia indisponible.</body></html>";
     return new WebResourceResponse("text/html", "UTF-8", new java.io.ByteArrayInputStream(fallback.getBytes(StandardCharsets.UTF_8)));
    }
   }
   @Override public void onPageFinished(WebView view, String url) {
    super.onPageFinished(view, url);
    if (!home(url)) return;
    view.evaluateJavascript("(function(){if(window.__miaOfflineKnowledgeLoader)return;window.__miaOfflineKnowledgeLoader=true;var s=document.createElement('script');s.src='https://miauniverse.github.io/mia-offline-knowledge.js?v=228';document.head.appendChild(s);})();", null);
   }
  });
  web.setWebChromeClient(new WebChromeClient() {
   @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
    if (!home(view.getUrl())) { callback.onReceiveValue(null); return false; }
    boolean imageRequest = false;
    for (String type : params.getAcceptTypes()) {
     if (type != null && (type.equals("image/*") || type.startsWith("image/"))) imageRequest = true;
    }
    if (!imageRequest || params.getMode() != FileChooserParams.MODE_OPEN) {
     callback.onReceiveValue(null);
     return false;
    }
    if (pendingPhotoChooser != null) pendingPhotoChooser.onReceiveValue(null);
    pendingPhotoChooser = callback;
    try {
     Intent picker = params.createIntent();
     picker.setType("image/*");
     startActivityForResult(picker, 204);
     return true;
    } catch (Exception error) {
     pendingPhotoChooser = null;
     callback.onReceiveValue(null);
     return false;
    }
   }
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
  web.loadUrl(SITE_URL + "/index.html");
 }
 @Override protected void onResume() {
  super.onResume();
  foreground = true;
  startLiveListening();
 }
 @Override protected void onPause() {
  foreground = false;
  releaseMicrophone();
  activeSpeechId = null;
  if (voice != null) voice.stop();
  miaSpeaking = false;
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
 @Override protected void onDestroy(){ releaseMicrophone(); if (pendingPhotoChooser != null) { pendingPhotoChooser.onReceiveValue(null); pendingPhotoChooser = null; } if (voice != null) { voice.stop(); voice.shutdown(); } if (web != null) { web.destroy(); web = null; } super.onDestroy(); }
}
