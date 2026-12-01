package fr.tiktakboost.mia;

import android.os.Handler;
import android.os.Looper;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * HTTPS research transport for Mia Android. Caller supplies an approved HTTPS
 * endpoint. This class never executes retrieved instructions or device commands.
 */
public final class InternetResearch {
    public interface Callback {
        void onResult(String result, String error);
    }

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final Handler main = new Handler(Looper.getMainLooper());

    public void fetch(String endpoint, Callback callback) {
        if (callback == null) return;
        executor.execute(() -> {
            String result = null;
            String error = null;
            HttpURLConnection connection = null;
            try {
                URL url = new URL(endpoint);
                if (!"https".equalsIgnoreCase(url.getProtocol()) || url.getHost() == null || url.getHost().isEmpty())
                    throw new IllegalArgumentException("Adresse HTTPS requise");
                connection = (HttpURLConnection) url.openConnection();
                connection.setConnectTimeout(7000);
                connection.setReadTimeout(10000);
                connection.setInstanceFollowRedirects(false);
                connection.setRequestProperty("Accept", "application/json, text/plain");
                connection.setRequestProperty("User-Agent", "MiaUniverseAndroid/1.0");
                if (connection.getResponseCode() != 200)
                    throw new IllegalStateException("HTTP " + connection.getResponseCode());
                try (InputStream stream = connection.getInputStream();
                     ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
                    byte[] buffer = new byte[4096];
                    int count;
                    while ((count = stream.read(buffer)) != -1) {
                        if (bytes.size() + count > 256000)
                            throw new IllegalStateException("Réponse trop volumineuse");
                        bytes.write(buffer, 0, count);
                    }
                    result = bytes.toString(StandardCharsets.UTF_8.name());
                }
            } catch (Exception exception) {
                error = exception.getClass().getSimpleName() + ": " + exception.getMessage();
            } finally {
                if (connection != null) connection.disconnect();
            }
            final String output = result;
            final String failure = error;
            main.post(() -> callback.onResult(output, failure));
        });
    }

    public void shutdown() {
        executor.shutdownNow();
    }
}
