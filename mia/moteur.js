/* MIA-04 — moteur distant Cloudflare */
"use strict";
const endpoint="https://calm-limit-6000.lespotagersduventouxinfluencen.workers.dev/chat";
let processing=false;
const notify=(type,data={})=>self.postMessage({type,...data});
self.onmessage=async ({data})=>{
 if(data.type==="init"){notify("ready",{device:"cloud"});return;}
 if(data.type!=="question"||processing)return;
 processing=true;
 try{
 notify("thinking");
 const messages=(data.messages||[]).filter(m=>["user","assistant"].includes(m.role)).slice(-9).map(m=>({role:m.role,content:String(m.content).slice(0,8000)}));
 const guidance="Pour cette réponse, agis comme une conseillère spécialisée TikTok, YouTube, Instagram et Facebook. Distingue faits vérifiés, hypothèses et recommandations. Ne promets jamais de viralité. Pour les règles et changements récents, indique les sources officielles pertinentes : support.tiktok.com, support.google.com/youtube, help.instagram.com, facebook.com/help. Ne prétends pas avoir consulté une page si ce n’est pas le cas. Question : "; if(messages.length){const last=messages.at(-1);last.content=(guidance+last.content).slice(0,8000);}
 const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages,style:"court"}),signal:AbortSignal.timeout(60000)});
 if(!response.ok)throw Error("Service Cloudflare indisponible (HTTP "+response.status+").");
 const result=await response.json();
 if(typeof result.reply!=="string"||!result.reply.trim())throw Error("Réponse vide.");
 notify("answer",{answer:result.reply.trim()});
 }catch(e){notify("error",{error:e.message||"Connexion impossible."});}
 finally{processing=false;}
};