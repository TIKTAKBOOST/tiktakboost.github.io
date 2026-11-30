/* MIA Studio: offline animated video export. No remote GPU or AI scene synthesis. */
(()=>{
const byId=id=>document.getElementById(id);
const btn=byId('mia-local-start'),status=byId('mia-local-status');
if(!btn||!status)return;
let objectUrl=null;
function wrap(ctx,text,maxWidth){const words=text.split(/\s+/).filter(Boolean),lines=[];let line='';for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word}else line=test}if(line)lines.push(line);return lines.slice(0,7)}
btn.addEventListener('click',async()=>{
const prompt=byId('remote-prompt')?.value.trim();
if(!prompt){status.textContent='Écris une description de la vidéo.';return}
if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){status.textContent='Ce navigateur ne permet pas cet export. Essaie Chrome ou Firefox récent.';return}
const canvas=document.createElement('canvas');canvas.width=540;canvas.height=960;
const ctx=canvas.getContext('2d');if(!ctx){status.textContent='Canvas non disponible.';return}const stream=canvas.captureStream(24);
const mime=['video/mp4;codecs=avc1.42E01E','video/mp4','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
if(!mime){stream.getTracks().forEach(t=>t.stop());status.textContent='Format WebM non pris en charge sur cet appareil.';return}
btn.disabled=true;status.textContent='Création locale en cours (5 secondes)…';
const video=byId('mia-local-video'),download=byId('mia-local-download');
try{
const chunks=[],rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:1800000});
rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
const finished=new Promise((resolve,reject)=>{rec.onerror=()=>reject(new Error('Échec de l’encodage vidéo'));rec.onstop=()=>resolve()});
const duration=5000;let start=null,rafId=0;
function frame(now){
if(start===null)start=now;const t=Math.min(1,(now-start)/duration),w=canvas.width,h=canvas.height;
const grad=ctx.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#101125');grad.addColorStop(.55,'#252044');grad.addColorStop(1,'#0c182b');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
for(let i=0;i<15;i++){const x=w*(.5+.45*Math.sin(i*12.7+t*2)),y=h*(.5+.45*Math.cos(i*8.3+t*1.4));ctx.fillStyle='rgba(37,244,238,.12)';ctx.beginPath();ctx.arc(x,y,10+i*3,0,Math.PI*2);ctx.fill()}
ctx.textAlign='center';ctx.fillStyle='#25f4ee';ctx.font='bold 30px sans-serif';ctx.fillText('MIA UNIVERSE',w/2,125);
const titleMatch=prompt.match(/(?:^|\n)\s*(?:titre|title)\s*:\s*([^\n]+)/i);const sceneMatch=prompt.match(/(?:^|\n)\s*(?:scène|scene|sujet)\s*:\s*([^\n]+)/i);const words=(titleMatch?.[1]||sceneMatch?.[1]||prompt.split(/[.!?\n]/)[0]).trim().slice(0,100);ctx.font='bold 42px sans-serif';const lines=wrap(ctx,words,w-90);ctx.fillStyle='#fff';const top=h/2-(lines.length-1)*34;lines.forEach((line,i)=>{ctx.globalAlpha=Math.max(.15,Math.min(1,(t*5-i*.17)));ctx.fillText(line,w/2,top+i*68)});ctx.globalAlpha=1;
ctx.fillStyle='#fe2c55';ctx.fillRect(50,h-150,(w-100)*t,8);
ctx.font='22px sans-serif';ctx.fillStyle='#b8bed8';ctx.fillText('Création animée • 5 secondes',w/2,h-85);
if(t<1)rafId=requestAnimationFrame(frame);
}
rec.start(250);rafId=requestAnimationFrame(frame);
await new Promise(r=>setTimeout(r,duration+350));cancelAnimationFrame(rafId);if(rec.state!=='inactive')rec.stop();await finished;
const isMp4=rec.mimeType.startsWith('video/mp4');const blob=new Blob(chunks,{type:isMp4?'video/mp4':'video/webm'});if(blob.size<1000)throw Error('Fichier vidéo vide');
if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=URL.createObjectURL(blob);
video.src=objectUrl;video.hidden=false;video.load();download.href=objectUrl;download.download=isMp4?'mia-universe-animation.mp4':'mia-universe-animation.webm';download.textContent=isMp4?'Télécharger l’animation MP4':'Télécharger l’animation WebM';download.hidden=false;
status.textContent='Fichier '+(isMp4?'MP4':'WebM')+' enregistré ('+Math.round(blob.size/1024)+' Ko). Vérification de la lecture…';await new Promise((resolve,reject)=>{let done=false;const finish=err=>{if(done)return;done=true;video.onloadedmetadata=null;video.onerror=null;clearTimeout(timeout);err?reject(err):resolve()};const timeout=setTimeout(()=>finish(new Error('Le navigateur ne parvient pas à lire la vidéo générée.')),12000);video.onloadedmetadata=()=>{if(video.videoWidth>0)finish();else finish(new Error('Aucune image vidéo détectée.'))};video.onerror=()=>finish(new Error('Le format vidéo généré est illisible sur ce navigateur.'));if(video.readyState>=1)finish()});status.textContent='Animation '+(isMp4?'MP4':'WebM')+' prête ('+Math.round(blob.size/1024)+' Ko). Le format WebM peut afficher 0:00 sur certains lecteurs Android.';
if(window.MiaVault?.save)try{await MiaVault.save(blob,'Animation MIA '+new Date().toLocaleString('fr-FR'))}catch{}
}catch(e){status.textContent='Export impossible : '+(e.message||e)}finally{if(typeof rafId!=='undefined')cancelAnimationFrame(rafId);stream.getTracks().forEach(t=>t.stop());btn.disabled=false}
});
})();