import {renderMontage} from './montage.js';
export async function createAnimatedVideo({scenes,narration='',imageEndpoint,voiceEndpoint,onStatus=()=>{},signal}){
 if(!Array.isArray(scenes)||!scenes.length||scenes.length>12)throw Error('Scénario invalide');
 const urls=[];
 async function request(endpoint,body,type){
  if(!endpoint||new URL(endpoint).protocol!=='https:')throw Error('Service non configuré');
  const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal});
  if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||'Service indisponible');
  const blob=await r.blob();
  if(!blob.type.startsWith(type+'/'))throw Error('Format inattendu');
  return blob;
 }
 try{
  const prepared=[];
  for(const [i,s] of scenes.entries()){
   onStatus('Création image '+(i+1)+'/'+scenes.length);
   const blob=await request(imageEndpoint,{prompt:s.prompt},'image');
   const image=URL.createObjectURL(blob);urls.push(image);
   prepared.push({image,caption:s.caption,duration:s.duration});
  }
  let audioBlob=null;
  if(narration.trim()){onStatus('Création de la narration');audioBlob=await request(voiceEndpoint,{text:narration},'audio');}
  signal?.throwIfAborted();
  onStatus('Montage vidéo');
  return await renderMontage({scenes:prepared,audioBlob,onProgress:p=>onStatus('Montage '+Math.round(p*100)+' %')});
 }finally{urls.forEach(u=>URL.revokeObjectURL(u));}
}
