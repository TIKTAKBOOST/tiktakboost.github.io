// Mia Universe — Agnes Video 2.5 Flash (Cloudflare Worker)
// Configure AGNES_API_KEY as a Cloudflare secret. Do not put the key on GitHub.
// This file is a deployment template, not an active endpoint until deployed to Cloudflare.
const API='https://apihub.agnes-ai.com';
const MODEL='agnes-video-2.5-flash';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
export default {async fetch(request,env){
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Allow':'POST, GET, OPTIONS'}});
  if(!env.AGNES_API_KEY)return json({error:'AGNES_API_KEY absent dans les secrets Cloudflare'},503);
  const url=new URL(request.url);
  const headers={'Authorization':`Bearer ${env.AGNES_API_KEY}`};
  try {
    if(url.pathname==='/agnes/video'&&request.method==='POST'){
      const body=await request.json();
      const prompt=String(body.prompt||'').trim();
      if(!prompt||prompt.length>2000)return json({error:'Description invalide (1 à 2000 caractères)'},400);
      const seconds=String(body.seconds||'5');
      if(!['4','5','6','7','8','9','10','11','12'].includes(seconds))return json({error:'Durée hors limites'},400);
      const aspect_ratio=['9:16','16:9','1:1','4:3','3:4','21:9'].includes(body.aspect_ratio)?body.aspect_ratio:'9:16';
      const r=await fetch(API+'/v1/videos',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({model:MODEL,prompt,seconds,mode:'text',size:'720P',aspect_ratio,n:1})});
      const data=await r.json().catch(()=>({error:'Réponse Agnes illisible'}));
      return json(r.ok?data:{error:'Erreur Agnes',details:data},r.status);
    }
    if(url.pathname==='/agnes/status'&&request.method==='GET'){
      const id=url.searchParams.get('video_id');
      if(!id||!/^[-_a-zA-Z0-9]{1,160}$/.test(id))return json({error:'video_id invalide'},400);
      const r=await fetch(API+'/agnesapi?video_id='+encodeURIComponent(id)+'&model_name='+MODEL,{headers});
      const data=await r.json().catch(()=>({error:'Réponse Agnes illisible'}));
      return json(r.ok?{status:data.status,progress:data.progress,video_id:id,url:data.status==='completed'?data.url:null,error:data.error||null}:{error:'Erreur Agnes',details:data},r.status);
    }
    return json({error:'Route inconnue'},404);
  }catch(e){return json({error:'Erreur du service vidéo'},502)}
}};
