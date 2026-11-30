// Prototype: deploy separately from Mia's conversational Worker.
// Configure HF_SPACE (trusted Space origin), HF_API_NAME, optional HF_TOKEN.
// HF_ARGS must match the selected Space's documented Gradio input schema.
export default {
 async fetch(request, env) {
  const origin = request.headers.get("Origin");
  const allowed = "https://miauniverse.github.io";
  const headers = {"Content-Type":"application/json","Access-Control-Allow-Origin":allowed,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Cache-Control":"no-store","Vary":"Origin"};
  const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
  if(origin && origin!==allowed) return reply({error:"Origine refusée"},403);
  if(request.method==="OPTIONS") return new Response(null,{status:204,headers});
  if(request.method!=="POST") return reply({error:"Méthode refusée"},405);
  // Fail closed until an actual provider and server-side access control are configured.
  if(!env.HF_SPACE || !env.HF_API_NAME || !env.VIDEO_LIMITER) return reply({error:"Moteur vidéo non configuré"},503);
  try {
   const ip=request.headers.get("CF-Connecting-IP") || "unknown";
   const limit=await env.VIDEO_LIMITER.limit({key:ip});
   if(!limit.success) return reply({error:"Quota temporaire atteint"},429);
   const body=await request.json();
   if(body.action==="result"){
    if(typeof body.jobId!=="string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(body.jobId)) return reply({error:"Identifiant invalide"},400);
    const base=new URL(env.HF_SPACE);
    if(base.protocol!=="https:" || !base.hostname.endsWith(".hf.space")) return reply({error:"Configuration invalide"},503);
    const auth={};
    if(env.HF_TOKEN) auth.Authorization="Bearer "+env.HF_TOKEN;
    const upstream=await fetch(new URL("/gradio_api/call/"+encodeURIComponent(env.HF_API_NAME)+"/"+encodeURIComponent(body.jobId),base),{headers:auth,redirect:"error"});
    if(!upstream.ok || !upstream.body) return reply({error:"Résultat indisponible"},502);
    return new Response(upstream.body,{headers:{...headers,"Content-Type":"text/event-stream; charset=utf-8"}});
   }
   if(typeof body.prompt!=="string" || !body.prompt.trim() || body.prompt.length>2000) return reply({error:"Description invalide"},400);
   const base=new URL(env.HF_SPACE);
   if(base.protocol!=="https:" || !base.hostname.endsWith(".hf.space")) return reply({error:"Configuration invalide"},503);
   const api=encodeURIComponent(env.HF_API_NAME);
   const args=JSON.parse(env.HF_ARGS || '["$PROMPT"]');
   const data=args.map(x=>x==="$PROMPT"?body.prompt:x);
   const auth={"Content-Type":"application/json"};
   if(env.HF_TOKEN) auth.Authorization="Bearer "+env.HF_TOKEN;
   const response=await fetch(new URL("/gradio_api/call/"+api,base),{method:"POST",headers:auth,body:JSON.stringify({data}),redirect:"error",signal:AbortSignal.timeout(20000)});
   if(!response.ok) return reply({error:"Moteur distant indisponible",providerStatus:response.status},response.status===429?429:502);
   const job=await response.json();
   if(typeof job.event_id!=="string") return reply({error:"Réponse moteur invalide"},502);
   return reply({status:"queued",jobId:job.event_id},202);
  } catch {return reply({error:"Impossible de lancer la génération"},502);}
 }
};
