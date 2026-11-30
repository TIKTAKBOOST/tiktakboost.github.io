// Import from the studio only after configuring the separate Worker URL.
export async function generateVideo({endpoint,prompt,onStatus=()=>{},signal}){
 const url=new URL(endpoint);
 if(url.protocol!=="https:") throw new Error("Passerelle HTTPS requise");
 const call=async body=>{
  const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal});
  if(!r.ok){const e=await r.json().catch(()=>({}));throw new Error(e.error||"Service vidéo indisponible");}
  return r;
 };
 onStatus("Envoi de la demande");
 const job=await (await call({prompt})).json();
 if(!job.jobId) throw new Error("Identifiant de génération absent");
 onStatus("Génération en cours");
 const response=await call({action:"result",jobId:job.jobId});
 const reader=response.body.getReader(),decoder=new TextDecoder();
 let buffer="",event="",data=[];
 try{
  while(true){
   const {done,value}=await reader.read();
   buffer+=decoder.decode(value||new Uint8Array(),{stream:!done});
   let pos;
   while((pos=buffer.indexOf("\n"))>=0){
    const line=buffer.slice(0,pos).replace(/\r$/,"");buffer=buffer.slice(pos+1);
    if(line.startsWith("event:"))event=line.slice(6).trim();
    else if(line.startsWith("data:"))data.push(line.slice(5).trimStart());
    else if(!line){
     if(event==="error")throw new Error("Le moteur vidéo a échoué");
     if(event==="complete"){
      const result=JSON.parse(data.join("\n"));
      onStatus("Génération terminée");
      return result;
     }
     event="";data=[];
    }
   }
   if(done)break;
  }
  throw new Error("Flux interrompu avant la fin de la génération");
 }finally{await reader.cancel().catch(()=>{});}
}
