export default {async fetch(request,env){
const origin="https://miauniverse.github.io";
const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Cache-Control":"no-store","Vary":"Origin"};
const fail=(error,status)=>Response.json({error},{status,headers});
if(request.headers.get("Origin")!==origin)return fail("Origine refusée",403);
if(request.method==="OPTIONS")return new Response(null,{status:204,headers});
if(request.method!=="POST")return fail("Méthode refusée",405);
if(!env.AI||!env.VOICE_MODEL||!env.VOICE_LIMITER)return fail("Voix non configurée",503);
try{
const {text}=await request.json();
if(typeof text!=="string"||!text.trim()||text.length>1200)return fail("Texte invalide",400);
const quota=await env.VOICE_LIMITER.limit({key:request.headers.get("CF-Connecting-IP")||"unknown"});
if(!quota.success)return fail("Quota temporaire atteint",429);
const args=JSON.parse(env.VOICE_ARGS||"{}");
const output=await env.AI.run(env.VOICE_MODEL,{...args,text});
if(output instanceof ReadableStream)return new Response(output,{headers:{...headers,"Content-Type":env.VOICE_MIME||"audio/mpeg"}});
if(output instanceof Response){const type=output.headers.get("Content-Type")||"";if(type.startsWith("audio/"))return new Response(output.body,{headers:{...headers,"Content-Type":type}});}
if(typeof output?.audio==="string"){const bytes=Uint8Array.from(atob(output.audio),c=>c.charCodeAt(0));return new Response(bytes,{headers:{...headers,"Content-Type":env.VOICE_MIME||"audio/mpeg"}});}
return fail("Format audio non reconnu",502);
}catch{return fail("Narration indisponible",502);}
}};
