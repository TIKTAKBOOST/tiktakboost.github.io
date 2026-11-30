export default {
 async fetch(request,env){
 const origin="https://miauniverse.github.io";
 const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Cache-Control":"no-store"};
 const error=(message,status)=>Response.json({error:message},{status,headers});
 if(request.headers.get("Origin")!==origin)return error("Origine refusée",403);
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(request.method!=="POST")return error("Méthode refusée",405);
 if(!env.AI||!env.IMAGE_LIMITER||!env.IMAGE_MODEL)return error("Service non configuré",503);
 try{
 const {prompt}=await request.json();
 if(typeof prompt!=="string"||!prompt.trim()||prompt.length>1500)return error("Description invalide",400);
 const limit=await env.IMAGE_LIMITER.limit({key:request.headers.get("CF-Connecting-IP")||"unknown"});
 if(!limit.success)return error("Quota temporaire atteint",429);
 const output=await env.AI.run(env.IMAGE_MODEL,{prompt});
 if(output instanceof ReadableStream)return new Response(output,{headers:{...headers,"Content-Type":"image/png"}});
 if(typeof output?.image==="string"){const bytes=Uint8Array.from(atob(output.image),c=>c.charCodeAt(0));const png=bytes[0]===137&&bytes[1]===80;const jpeg=bytes[0]===255&&bytes[1]===216;if(!png&&!jpeg)return error("Format image non reconnu",502);return new Response(bytes,{headers:{...headers,"Content-Type":png?"image/png":"image/jpeg"}});}
 return error("Format image non reconnu",502);
 }catch{return error("Génération indisponible",502);}
 }
};
