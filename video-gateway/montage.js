export async function renderMontage({scenes,audioBlob=null,width=540,height=960,onProgress=()=>{}}){
 if(!scenes.length||scenes.length>12)throw Error("Nombre de scènes invalide");
 const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext("2d");
 const images=await Promise.all(scenes.map(s=>new Promise((resolve,reject)=>{const i=new Image();i.crossOrigin="anonymous";i.onload=()=>resolve(i);i.onerror=()=>reject(Error("Image inaccessible"));i.src=s.image;})));
 const durations=scenes.map(s=>Math.max(1,Math.min(10,Number(s.duration)||5)));
 const total=durations.reduce((a,b)=>a+b,0);
 const stream=canvas.captureStream(24);
 const mimeType=["video/mp4","video/webm;codecs=vp8","video/webm"].find(t=>MediaRecorder.isTypeSupported(t));
 if(!mimeType){stream.getTracks().forEach(t=>t.stop());throw Error("Export non compatible");}
 const audioContext=audioBlob?new AudioContext():null;
 let source;
 if(audioContext){try{await audioContext.resume();const buffer=await audioContext.decodeAudioData(await audioBlob.arrayBuffer());source=audioContext.createBufferSource();source.buffer=buffer;const dest=audioContext.createMediaStreamDestination();source.connect(dest);dest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));}catch(e){await audioContext.close();stream.getTracks().forEach(t=>t.stop());throw e;}}
 const recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:2500000});
 const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
 const result=new Promise((resolve,reject)=>{recorder.onstop=()=>resolve(new Blob(chunks,{type:recorder.mimeType}));recorder.onerror=()=>reject(Error("Export interrompu"));});
 function draw(t){let n=0;while(n<durations.length-1&&t>=durations[n]){t-=durations[n++];}const im=images[n],zoom=1+.12*Math.min(1,t/durations[n]),scale=Math.max(width/im.width,height/im.height)*zoom;ctx.drawImage(im,(width-im.width*scale)/2,(height-im.height*scale)/2,im.width*scale,im.height*scale);const caption=String(scenes[n].caption||"").slice(0,100);if(caption){ctx.fillStyle="rgba(0,0,0,.7)";ctx.fillRect(0,height-130,width,100);ctx.font="bold 26px sans-serif";ctx.textAlign="center";ctx.fillStyle="white";ctx.fillText(caption,width/2,height-72,width-30);}}
 try{draw(0);recorder.start();source?.start();const start=performance.now();await new Promise(resolve=>{function frame(now){const t=(now-start)/1000;draw(Math.min(t,total));onProgress(Math.min(1,t/total));if(t<total)requestAnimationFrame(frame);else resolve();}requestAnimationFrame(frame);});recorder.stop();return await result;}finally{if(recorder.state!=="inactive")recorder.stop();stream.getTracks().forEach(t=>t.stop());if(audioContext)await audioContext.close();}
}
