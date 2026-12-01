package fr.miauniverse.app;
import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;

/** Private, offline learning journal. No autonomous hardware actions. */
public final class LearningMemory {
 private final SharedPreferences store;
 public LearningMemory(Context context) { store=context.getApplicationContext().getSharedPreferences("mia_learning_v1",Context.MODE_PRIVATE); }
 public synchronized boolean remember(String subject,String knowledge,String source) {
  if(subject==null||knowledge==null||source==null||subject.trim().isEmpty()||knowledge.trim().isEmpty()||subject.length()>200||knowledge.length()>4000||source.length()>500)return false;
  try {
   JSONArray old=new JSONArray(store.getString("entries","[]"));
   JSONObject entry=new JSONObject();entry.put("subject",subject.trim());entry.put("knowledge",knowledge.trim());entry.put("source",source.trim());entry.put("createdAt",System.currentTimeMillis());old.put(entry);
   JSONArray recent=new JSONArray();for(int i=Math.max(0,old.length()-200);i<old.length();i++)recent.put(old.get(i));
   return store.edit().putString("entries",recent.toString()).commit();
  }catch(Exception e){return false;}
 }
 public synchronized String exportJson(){return store.getString("entries","[]");}
 public synchronized void erase(){store.edit().remove("entries").apply();}
}
