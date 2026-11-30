import {readFile} from 'node:fs/promises';
const {providers}=JSON.parse(await readFile(new URL('./providers.json',import.meta.url),'utf8'));
for(const p of providers){
 try{
 const r=await fetch(p.origin+'/gradio_api/info',{signal:AbortSignal.timeout(20000)});
 if(!r.ok)throw Error('HTTP '+r.status);
 const info=await r.json();
 console.log(p.id,JSON.stringify(info.named_endpoints,null,2));
 }catch(e){console.error(p.id,e.message);process.exitCode=1;}
}
