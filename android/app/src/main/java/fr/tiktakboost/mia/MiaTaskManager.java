package fr.tiktakboost.mia;

import org.json.JSONArray;
import org.json.JSONObject;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

/** Safe concurrent task tracker. No access to other apps or private data. */
public final class MiaTaskManager {
 private static final ScheduledExecutorService WORKERS=Executors.newScheduledThreadPool(2);
 private static final ConcurrentHashMap<Integer,Task> TASKS=new ConcurrentHashMap<>();
 private static final AtomicInteger NEXT=new AtomicInteger(1);
 private static class Task {
  final int id; final String label; final long due;
  volatile String status="active";
  volatile ScheduledFuture<?> future;
  Task(int id,String label,long due){this.id=id;this.label=label;this.due=due;}
 }
 private MiaTaskManager(){}
 public static String startReminder(String label,int seconds){
  if(label==null||label.trim().isEmpty()||label.length()>120||seconds<1||seconds>86400)
   return "Paramètres invalides (durée : 1 à 86400 secondes).";
  if(TASKS.size()>=20)return "Limite de 20 tâches atteinte.";
  int id=NEXT.getAndIncrement();
  Task task=new Task(id,label,System.currentTimeMillis()+seconds*1000L);
  TASKS.put(id,task);
  task.future=WORKERS.schedule(()->task.status="completed",seconds,TimeUnit.SECONDS);
  return "Tâche "+id+" créée.";
 }
 public static String cancel(int id){
  Task task=TASKS.get(id);
  if(task==null)return "Tâche introuvable.";
  if(!"active".equals(task.status))return "Tâche déjà terminée.";
  task.status="cancelled";
  if(task.future!=null)task.future.cancel(false);
  return "Tâche "+id+" annulée.";
 }
 public static String status(){
  JSONArray array=new JSONArray();
  for(Task task:TASKS.values()){
   JSONObject item=new JSONObject();
   try{
    item.put("id",task.id);
    item.put("label",task.label);
    item.put("status",task.status);
    item.put("remainingSeconds",Math.max(0,(task.due-System.currentTimeMillis()+999)/1000));
   }catch(Exception ignored){}
   array.put(item);
  }
  return array.toString();
 }
}
