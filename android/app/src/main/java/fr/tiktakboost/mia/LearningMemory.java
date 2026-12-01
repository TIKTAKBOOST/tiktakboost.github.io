package fr.tiktakboost.mia;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Local-only capability learning journal. No hardware commands, web requests,
 * permission escalation or autonomous code execution are performed here.
 */
public final class LearningMemory {
    private static final String PREFS = "mia_learning_v1";
    private static final String KEY = "entries";
    private static final int MAX_ENTRIES = 200;
    private final SharedPreferences preferences;

    public LearningMemory(Context context) {
        preferences = context.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    public synchronized boolean remember(String category, String objective, String evidence, String stage) {
        if (blank(category) || blank(objective) || blank(evidence) || blank(stage)) return false;
        if (category.length() > 80 || objective.length() > 240 || evidence.length() > 4000 || stage.length() > 80) return false;
        try {
            JSONArray entries = new JSONArray(preferences.getString(KEY, "[]"));
            JSONObject entry = new JSONObject();
            entry.put("category", category.trim());
            entry.put("objective", objective.trim());
            entry.put("evidence", evidence.trim());
            entry.put("stage", stage.trim());
            entry.put("timestamp", System.currentTimeMillis());
            entries.put(entry);
            JSONArray recent = new JSONArray();
            for (int i = Math.max(0, entries.length() - MAX_ENTRIES); i < entries.length(); i++) recent.put(entries.get(i));
            return preferences.edit().putString(KEY, recent.toString()).commit();
        } catch (Exception exception) {
            return false;
        }
    }

    public synchronized String exportJson() {
        return preferences.getString(KEY, "[]");
    }

    public synchronized void erase() {
        preferences.edit().remove(KEY).apply();
    }

    private static boolean blank(String text) {
        return text == null || text.trim().isEmpty();
    }
}
