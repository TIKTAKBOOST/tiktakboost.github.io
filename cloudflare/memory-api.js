// Mia Universe — Cloudflare Worker memory API (separate service).
// Requires D1 binding DB and JWT_SECRET secret. Never expose JWT_SECRET to GitHub Pages.
// Authentication tokens must be issued by a trusted OAuth backend, not by the browser.
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
function b64url(s){const normalized=s.replace(/-/g,"+").replace(/_/g,"/");return Uint8Array.from(atob(normalized.padEnd(Math.ceil(normalized.length/4)*4,"=")),c=>c.charCodeAt(0))}
async function userFromToken(request,env){
 const header=request.headers.get("authorization")||"";
 if(!header.startsWith("Bearer ")||!env.JWT_SECRET)return null;
 const token=header.slice(7),parts=token.split(".");
 if(parts.length!==3)return null;
 try{
  const headerJSON=JSON.parse(new TextDecoder().decode(b64url(parts[0])));
  if(headerJSON.alg!=="HS256"||headerJSON.typ!=="JWT")return null;
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(env.JWT_SECRET),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
  if(!await crypto.subtle.verify("HMAC",key,b64url(parts[2]),new TextEncoder().encode(parts[0]+"."+parts[1])))return null;
  const payload=JSON.parse(new TextDecoder().decode(b64url(parts[1])));
  if(!payload.sub||typeof payload.sub!=="string"||payload.sub.length>200||!payload.exp||payload.exp<=Date.now()/1000||payload.iss!=="mia-universe"||payload.aud!=="mia-memory")return null;
  return payload.sub;
 }catch{return null}
}
export default {async fetch(request,env){
 if(request.method==="OPTIONS")return new Response(null,{status:405});
 if(!env.DB)return json({error:"D1 non configuré"},503);
 const user=await userFromToken(request,env);
 if(!user)return json({error:"Authentification requise"},401);
 const url=new URL(request.url),path=url.pathname;
 try{
  if(path==="/api/conversations"&&request.method==="GET"){
   const data=await env.DB.prepare("SELECT id,title,created_at,updated_at FROM conversations WHERE user_id=? ORDER BY updated_at DESC LIMIT 100").bind(user).all();
   return json({conversations:data.results});
  }
  if(path==="/api/conversations"&&request.method==="POST"){
   const id=crypto.randomUUID();
   await env.DB.prepare("INSERT INTO conversations(id,user_id) VALUES(?,?)").bind(id,user).run();
   return json({id},201);
  }
  const match=path.match(/^\/api\/conversations\/([0-9a-f-]{36})(?:\/messages)?$/i);
  if(!match)return json({error:"Route inconnue"},404);
  const id=match[1],owned=await env.DB.prepare("SELECT id FROM conversations WHERE id=? AND user_id=?").bind(id,user).first();
  if(!owned)return json({error:"Conversation introuvable"},404);
  if(path.endsWith("/messages")&&request.method==="GET"){
   const data=await env.DB.prepare("SELECT id,role,content,created_at FROM messages WHERE conversation_id=? AND user_id=? ORDER BY created_at ASC LIMIT 500").bind(id,user).all();
   return json({messages:data.results});
  }
  if(path.endsWith("/messages")&&request.method==="POST"){
   const raw=await request.text();if(raw.length>16000)return json({error:"Message trop volumineux"},413);
   let body;try{body=JSON.parse(raw)}catch{return json({error:"JSON invalide"},400)}
   if(!["user","assistant"].includes(body.role)||typeof body.content!=="string"||!body.content.trim()||body.content.length>12000)return json({error:"Message invalide"},400);
   const mid=crypto.randomUUID();
   await env.DB.batch([
    env.DB.prepare("INSERT INTO messages(id,conversation_id,user_id,role,content) VALUES(?,?,?,?,?)").bind(mid,id,user,body.role,body.content),
    env.DB.prepare("UPDATE conversations SET updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=?").bind(id,user)
   ]);
   return json({id:mid},201);
  }
  if(request.method==="DELETE"&&!path.endsWith("/messages")){
   await env.DB.batch([
    env.DB.prepare("DELETE FROM messages WHERE conversation_id=? AND user_id=?").bind(id,user),
    env.DB.prepare("DELETE FROM conversations WHERE id=? AND user_id=?").bind(id,user)
   ]);
   return json({deleted:true});
  }
  return json({error:"Méthode non autorisée"},405);
 }catch(e){console.error("memory API failure",e);return json({error:"Erreur interne"},500)}
}};
