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
 const guidance = [
   "Tu es Mia. Réponds en français, directement au sujet choisi, avec un ton naturel.",
   "Tu aides à créer des vidéos et tu peux discuter de politique, y compris des sujets sensibles.",
   "Pour une question politique, explique les faits et leur contexte. Attribue les opinions, et indique les incertitudes proportionnellement aux preuves.",
   "Si une accusation manque de preuves, dis-le simplement. Si une information récente demande vérification, précise-le. N’invente ni sources ni citations.",
   "Évite les digressions. Aborde les extraterrestres ou les théories du complot uniquement si la question porte explicitement dessus."
 ].join(" ");
 if (messages.length) {
   const last = messages.at(-1);
   last.content = guidance + "\n\nQuestion de la personne : " + last.content;
 }
 const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages,style:"court"}),signal:AbortSignal.timeout(60000)});
 if(!response.ok)throw Error("Service Cloudflare indisponible (HTTP "+response.status+").");
 const result=await response.json();
 if(typeof result.reply!=="string"||!result.reply.trim())throw Error("Réponse vide.");
 notify("answer",{answer:result.reply.trim()});
 }catch(e){notify("error",{error:e.message||"Connexion impossible."});}
 finally{processing=false;}
};