/* MIA Studio: offline animated video export. No remote GPU or AI scene synthesis. */
(()=>{
const byId=id=>document.getElementById(id);
const btn=byId('mia-local-start'),status=byId('mia-local-status');
if(!btn||!status)return;
let objectUrl=null;
const input=document.createElement('input');input.type='file';input.accept='image/*';input.multiple=true;input.setAttribute('aria-label','Photos facultatives pour la vidéo');const label=document.createElement('label');label.textContent='Photos facultatives (animation et transitions)';label.append(input);btn.before(label);
const durationInput=document.createElement('select');for(const n of [5,10,15]){const o=document.createElement('option');o.value=n;o.textContent=n+' secondes';durationInput.append(o)}durationInput.setAttribute('aria-label','Durée de la vidéo');btn.before(durationInput);btn.textContent='Créer et télécharger ma vidéo locale';
function wrap(ctx,text,maxWidth){const words=text.split(/\s+/).filter(Boolean),lines=[];let line='';for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word}else line=test}if(line)lines.push(line);return lines.slice(0,7)}
btn.addEventListener('click',async()=>{
const prompt=byId('remote-prompt')?.value.trim();
if(!prompt){status.textContent='Écris une description de la vidéo.';return}
if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){status.textContent='Ce navigateur ne permet pas cet export. Essaie Chrome ou Firefox récent.';return}
const canvas=document.createElement('canvas');canvas.width=540;canvas.height=960;
const ctx=canvas.getContext('2d');if(!ctx){status.textContent='Canvas non disponible.';return}const stream=canvas.captureStream(24);
const mime=['video/mp4;codecs=avc1.42E01E','video/mp4','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
if(!mime){stream.getTracks().forEach(t=>t.stop());status.textContent='Format WebM non pris en charge sur cet appareil.';return}
btn.disabled=true;const seconds=Number(durationInput.value);status.textContent='Création locale en cours ('+seconds+' secondes)…';
const video=byId('mia-local-video'),download=byId('mia-local-download');download.hidden=true;video.hidden=true;
let rafId=0,rec;const photos=[];
try{
for(const file of [...input.files].slice(0,6)){photos.push(await createImageBitmap(file,{resizeWidth:720,resizeQuality:'medium'}))}
const chunks=[];rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:1800000});
rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
const finished=new Promise((resolve,reject)=>{rec.onerror=()=>reject(new Error('Échec de l’encodage vidéo'));rec.onstop=()=>resolve()});
const duration=seconds*1000;let start=null;
function frame(now){
if(start===null)start=now;const t=Math.min(1,(now-start)/duration),w=canvas.width,h=canvas.height;
const grad=ctx.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#101125');grad.addColorStop(.55,'#252044');grad.addColorStop(1,'#0c182b');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
for(let i=0;i<15;i++){const x=w*(.5+.45*Math.sin(i*12.7+t*2)),y=h*(.5+.45*Math.cos(i*8.3+t*1.4));ctx.fillStyle='rgba(37,244,238,.12)';ctx.beginPath();ctx.arc(x,y,10+i*3,0,Math.PI*2);ctx.fill()}
if(photos.length){const pos=Math.min(photos.length-0.0001,t*photos.length),i=Math.floor(pos),f=pos-i;const draw=(im,alpha)=>{const scale=Math.max(w/im.width,h/im.height)*(1+.12*f);ctx.globalAlpha=alpha;ctx.drawImage(im,(w-im.width*scale)/2,(h-im.height*scale)/2,im.width*scale,im.height*scale);ctx.globalAlpha=1};draw(photos[i],1);if(i+1<photos.length&&f>.8)draw(photos[i+1],(f-.8)/.2);ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(0,0,w,h)}
ctx.textAlign='center';ctx.fillStyle='#25f4ee';ctx.font='bold 30px sans-serif';ctx.fillText('MIA UNIVERSE',w/2,125);
const titleMatch=prompt.match(/(?:^|\n)\s*(?:titre|title)\s*:\s*([^\n]+)/i);const sceneMatch=prompt.match(/(?:^|\n)\s*(?:scène|scene|sujet)\s*:\s*([^\n]+)/i);const parts=prompt.split(/[.!?\n]+/).map(x=>x.trim()).filter(Boolean);const words=(parts[Math.min(parts.length-1,Math.floor(t*parts.length))]||titleMatch?.[1]||sceneMatch?.[1]||prompt).slice(0,140);ctx.font='bold 42px sans-serif';const lines=wrap(ctx,words,w-90);ctx.fillStyle='#fff';const top=h/2-(lines.length-1)*34;lines.forEach((line,i)=>{ctx.globalAlpha=Math.max(.15,Math.min(1,(t*5-i*.17)));ctx.fillText(line,w/2,top+i*68)});ctx.globalAlpha=1;
ctx.fillStyle='#fe2c55';ctx.fillRect(50,h-150,(w-100)*t,8);
ctx.font='22px sans-serif';ctx.fillStyle='#b8bed8';ctx.fillText('Création animée • '+seconds+' secondes',w/2,h-85);
if(t<1)rafId=requestAnimationFrame(frame);
}
rec.start(250);rafId=requestAnimationFrame(frame);
await new Promise(r=>setTimeout(r,duration+350));cancelAnimationFrame(rafId);if(rec.state!=='inactive')rec.stop();await finished;
const isMp4=rec.mimeType.startsWith('video/mp4');const blob=new Blob(chunks,{type:isMp4?'video/mp4':'video/webm'});if(blob.size<1000)throw Error('Fichier vidéo vide');
if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=URL.createObjectURL(blob);
video.src=objectUrl;video.hidden=false;video.load();download.href=objectUrl;download.download=isMp4?'mia-universe-animation.mp4':'mia-universe-animation.webm';download.textContent=isMp4?'Télécharger l’animation MP4':'Télécharger l’animation WebM';download.hidden=true;
status.textContent='Fichier '+(isMp4?'MP4':'WebM')+' enregistré ('+Math.round(blob.size/1024)+' Ko). Vérification de la lecture…';await new Promise((resolve,reject)=>{let done=false;const finish=err=>{if(done)return;done=true;video.onloadedmetadata=null;video.onerror=null;clearTimeout(timeout);err?reject(err):resolve()};const timeout=setTimeout(()=>finish(new Error('Le navigateur ne parvient pas à lire la vidéo générée.')),12000);video.onloadedmetadata=()=>{if(video.videoWidth>0)finish();else finish(new Error('Aucune image vidéo détectée.'))};video.onerror=()=>finish(new Error('Le format vidéo généré est illisible sur ce navigateur.'));if(video.readyState>=1)finish()});download.hidden=false;status.textContent='Animation '+(isMp4?'MP4':'WebM')+' prête ('+Math.round(blob.size/1024)+' Ko). Le format WebM peut afficher 0:00 sur certains lecteurs Android.';
if(window.MiaVault?.save)try{await MiaVault.save(blob,'Animation MIA '+new Date().toLocaleString('fr-FR'))}catch{}
}catch(e){status.textContent='Export impossible : '+(e.message||e)}finally{cancelAnimationFrame(rafId);if(rec&&rec.state!=='inactive')rec.stop();photos.forEach(im=>im.close());stream.getTracks().forEach(t=>t.stop());btn.disabled=false}
});
})();