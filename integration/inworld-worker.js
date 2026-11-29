// Module à intégrer au Worker Cloudflare existant, avant le routage /chat.
export async function miaVoice(request, env) {
 const origin=request.headers.get("Origin");
 const site="https://tiktakboost.github.io";
 if(origin!==site)return new Response("Origine refusée",{status:403});
 const headers={"Access-Control-Allow-Origin":site,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin","Cache-Control":"no-store"};
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(request.method!=="POST")return new Response(null,{status:405,headers});
 if(!env.INWORLD_API_KEY)return new Response("Voix non configurée",{status:503,headers});
 // Authentification et quota serveur indispensables avant ouverture publique.
 if(!env.MIA_VOICE_ENABLED || env.MIA_VOICE_ENABLED!=="true")return new Response("Voix désactivée",{status:503,headers});
 const body=await request.json().catch(()=>null);
 if(typeof body?.text!=="string"||!body.text.trim()||body.text.length>1200)return new Response("Texte invalide",{status:400,headers});
 const upstream=await fetch("https://api.inworld.ai/tts/v1/voice:stream",{method:"POST",headers:{"Authorization":"Basic "+env.INWORLD_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({text:body.text,voice_id:"Hélène",model_id:"inworld-tts-2",audio_config:{audio_encoding:"MP3",speaking_rate:1},delivery_mode:"BALANCED",language:"AUTO"})});
 if(!upstream.ok)return new Response("Synthèse indisponible",{status:502,headers});
 return new Response(upstream.body,{headers:{...headers,"Content-Type":"application/x-ndjson"}});
}
