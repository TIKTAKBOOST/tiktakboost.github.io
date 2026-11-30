export async function createScenario(prompt,{signal}={}){
 const endpoint="https://calm-limit-6000.lespotagersduventouxinfluencen.workers.dev/chat";
 if(typeof prompt!=="string"||!prompt.trim()||prompt.length>2000)throw Error("Description invalide");
 const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},signal,body:JSON.stringify({style:"court",messages:[{role:"user",content:"Crée un scénario vidéo en français à partir de cette demande. Réponds uniquement en JSON valide, sans Markdown, avec exactement les clés scenes (tableau de 1 à 3 objets contenant prompt, caption, duration en secondes entre 3 et 10) et narration (texte français court adapté à la durée totale). Chaque prompt décrit une image distincte. Demande : "+prompt}]})});
 if(!r.ok)throw Error("Mia indisponible : "+r.status);
 const {reply}=await r.json();
 if(typeof reply!=="string")throw Error("Réponse de Mia invalide");
 const raw=reply.trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,"");
 let s;try{s=JSON.parse(raw);}catch{throw Error("Mia n'a pas fourni un scénario JSON valide");}
 if(!Array.isArray(s.scenes)||s.scenes.length<1||s.scenes.length>3||typeof s.narration!=="string"||s.narration.length>1200)throw Error("Scénario incomplet");
 for(const scene of s.scenes){if(typeof scene.prompt!=="string"||!scene.prompt.trim()||scene.prompt.length>1500||typeof scene.caption!=="string"||!Number.isFinite(scene.duration)||scene.duration<3||scene.duration>10)throw Error("Scène invalide");}
 return s;
}
