// Deformations locales du portrait. Le cadre et les doigts restent fixes.
function mountPortrait(surface) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return;
  const vertex = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(.5+.5*p.x,.5-.5*p.y);gl_Position=vec4(p,0.,1.);}';
  const fragment = `precision mediump float;
    varying vec2 uv; uniform sampler2D portrait;
    uniform float breath, gaze, nod, jaw, blink;
    float region(vec2 pos, vec2 center, vec2 radii){
      vec2 delta=(pos-center)/radii; return exp(-dot(delta,delta)*1.8);
    }
    void main(){
      vec2 p=uv;
      float head=region(p,vec2(.50,.27),vec2(.28,.32));
      p.y-=nod*head + breath*region(p,vec2(.5,.55),vec2(.37,.29));
      p.x-=gaze*.0025*head;
      for(int i=0;i<2;i++){
        vec2 eye=i==0?vec2(.448,.198):vec2(.590,.224);
        float weight=region(p,eye,vec2(.022,.009));
        p.x-=gaze*.003*weight;
        p.y-=blink*.010*weight;
      }
      float x=(p.x-.465)/.056;
      float seam=.315+.011*x+.003*(1.-x*x);
      float d=p.y-seam;
      float gap=jaw*.008*max(0.,1.-x*x);
      if(d>0.) p.y-=min(d,gap)*exp(-max(0.,d-gap)*65.);
      vec3 color=texture2D(portrait,p).rgb;
      if(d>0. && d<gap) color=mix(color,vec3(.19,.075,.073),.78*sin(3.14159*d/gap));
      gl_FragColor=vec4(color,1.);
    }`;
  const program=gl.createProgram();
  for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,source); gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) return;
    gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const pos=gl.getAttribLocation(program,'p');
  gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  const texture=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,texture);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  const uniforms=Object.fromEntries(['breath','gaze','nod','jaw','blink'].map(k=>[k,gl.getUniformLocation(program,k)]));
  const portrait=new Image();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0, last=0;
  function draw(now){
    if(document.hidden) return;
    if(now-last>40 || reduced.matches){
      last=now;
      const t=now/1000;
      const active=now-lastHeard<2000;
      const talking=surface.classList.contains('speaking');
      const elapsed=(now-(wordTime || voiceStart))/1000;
      const values={
        breath: .0017*Math.sin(t*1.3),
        gaze: active || talking ? 0 : Math.sin(t*.57)*Math.cos(t*.23),
        nod: active ? .003*(1+Math.cos(t*4)) : .0018*Math.sin(t*.7),
        blink: Math.pow(Math.max(0,Math.cos(t*1.4+.38*Math.sin(t*.8))),250),
        jaw: talking ? Math.abs(Math.sin(elapsed*12))*(wordTime?Math.max(0,1-elapsed/.75):.75):0
      };
      for(const [name,value] of Object.entries(values)) gl.uniform1f(uniforms[name],reduced.matches?0:value);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
    if(!reduced.matches) frame=requestAnimationFrame(draw);
  }
  function resume(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);}
  portrait.onload=()=>{
    canvas.width=800; canvas.height=1000; gl.viewport(0,0,800,1000);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,portrait);
    surface.querySelector('.portrait').replaceChildren(canvas);
    document.addEventListener('visibilitychange',resume); reduced.addEventListener('change',resume); resume();
  };
  portrait.src='portrait.webp';
}
