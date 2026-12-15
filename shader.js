/* VERSHAVARIK · Hero
   The original domain-warped WebGL background, tuned for the type and the viewport.
   Local CSS/WebP covers disabled graphics and context loss. */
(function(){
  'use strict';
  const vert=`attribute vec2 p;
    void main(){gl_Position=vec4(p,0.,1.);}`;
  const frag=`
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform vec2 r;
    uniform vec2 m;
    uniform float t;
    uniform float scrollFade;
    float hash(vec2 p){
      vec3 p3=fract(vec3(p.xyx)*.1031);
      p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                 mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    float fbm(vec2 p){
      float a=.55,v=0.;
      mat2 rot=mat2(.8,.6,-.6,.8);
      for(int k=0;k<3;k++){v+=a*noise(p);p=rot*p*2.03;a*=.48;}
      return v;
    }
    void main(){
      vec2 uv=gl_FragCoord.xy/max(r,vec2(1.));
      vec2 space=vec2(r.x/max(r.y,1.),1.);
      vec2 p=(uv-.5)*space;
      vec2 mouse=(m-.5)*space;
      float time=t*.055;
      vec2 q=vec2(fbm(p*1.72+vec2(time+1.6,3.8)),
                  fbm(p*1.53+vec2(-time*.7,6.35)));
      vec2 w=vec2(fbm(p*1.51+q*2.42+vec2(1.7,9.2)+time),
                  fbm(p*1.6+q*2.6+vec2(8.3,2.8)-time*.75));
      vec2 d=p-mouse;
      w+=d*exp(-dot(d,d)*6.)*.29;
      float f=fbm(p*1.42+2.55*w+vec2(.15,-.38));
      float shade=smoothstep(.22,.75,f);
      float vein=pow(.5+.5*cos((f+uv.x*.12+uv.y*.1)*33.5),12.);
      float orb=exp(-dot(p-vec2(.22*space.x,-.06),p-vec2(.22*space.x,-.06))*1.6);
      float ink=.14+.74*shade*orb;
      vec3 dark=vec3(.017,.017,.031), purple=vec3(.272,.168,.578), violet=vec3(.44,.278,.80);
      vec3 col=mix(dark,purple,ink);
      col+=violet*vein*orb*.082*smoothstep(.28,.65,f);
      float linen=smoothstep(.69,.85,f+.13*w.x)*orb;
      col+=vec3(.676,.902,.30)*linen*.135*smoothstep(.36,1.,uv.x);
      float pointer=exp(-dot(d,d)*7.)*(.018+.016*vein);
      col+=vec3(.51,.28,1.)*pointer*orb;
      col*=1.-.33*clamp(scrollFade,0.,1.);
      gl_FragColor=vec4(col,1.);
    }`;
  if(typeof module!=='undefined' && module.exports && typeof document==='undefined'){
    module.exports={vert,frag};return;
  }
  const canvas=document.getElementById('gl');
  if(!canvas)return;
  const hero=canvas.closest('.hero');
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const lean=matchMedia('(pointer:coarse)').matches || (navigator.hardwareConcurrency||6)<=4;
  const q=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
  const steady=()=>media.matches||document.documentElement.classList.contains('motion-off');
  let gl, program, uniforms, frame=0, initError=false, seen=hero.getBoundingClientRect().bottom>0;
  let last=0, total=0, samples=0, elapsed=20, density=1, resizeNeeded=true;
  let x=.71,y=.53,targetX=x,targetY=y;
  const rate=lean?1000/23:1000/30;
  function show(live){hero.classList.toggle('has-webgl',live)}
  function stop(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;total=samples=0}
  function setup(){
    try{
      gl=canvas.getContext('webgl',{antialias:false,alpha:false,depth:false,stencil:false,
        premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
      if(!gl) return false;
      function compile(type,src){
        const sh=gl.createShader(type);
        gl.shaderSource(sh,src);gl.compileShader(sh);
        if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error('Hero shader');
        return sh;
      }
      const v=compile(gl.VERTEX_SHADER,vert), f=compile(gl.FRAGMENT_SHADER,frag);
      program=gl.createProgram();gl.attachShader(program,v);gl.attachShader(program,f);
      gl.linkProgram(program);gl.deleteShader(v);gl.deleteShader(f);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))return false;
      gl.useProgram(program);
      const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      const a=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
      uniforms=['r','m','t','scrollFade'].map(k=>gl.getUniformLocation(program,k));
      resizeNeeded=true;return true;
    }catch(_){return false}
  }
  function size(){
    resizeNeeded=false;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return false;
    const scale=Math.min(lean?.48:.76,Math.sqrt((lean?118000:390000)/(w*h)))*density;
    const dw=Math.max(2,Math.round(w*scale)),dh=Math.max(2,Math.round(h*scale));
    if(canvas.width!==dw||canvas.height!==dh){canvas.width=dw;canvas.height=dh}
    gl.viewport(0,0,dw,dh);gl.uniform2f(uniforms[0],dw,dh);
    return true;
  }
  function tick(now){
    frame=0;
    if(!seen||document.hidden||steady()||initError)return;
    const dt=now-last;
    if(last&&dt<rate-1.6){run();return}
    if(!program&&!setup()){initError=true;show(false);return}
    if(resizeNeeded&&!size())return;
    if(last){
      elapsed+=Math.min(dt,90)/1000;
      total+=dt;samples++;
      if(samples===35){
        if(total/samples>rate*1.65 && density>.51){density*=.82;resizeNeeded=true;}
        total=samples=0;
      }
    }
    const first=!last;last=now;
    x+=(targetX-x)*.075;y+=(targetY-y)*.075;
    gl.uniform2f(uniforms[1],x,y);
    gl.uniform1f(uniforms[2],elapsed);
    gl.uniform1f(uniforms[3],q(scrollY/Math.max(1,innerHeight),0,1));
    gl.drawArrays(gl.TRIANGLES,0,3);
    if(first){
      if(gl.getError()!==gl.NO_ERROR){initError=true;show(false);return}
      show(true);
    }
    run();
  }
  function run(){
    if(!frame&&seen&&!document.hidden&&!steady()&&!initError)frame=requestAnimationFrame(tick);
  }
  function motion(){
    if(steady()){stop();show(false)}else run();
  }
  if(!lean && matchMedia('(hover:hover) and (pointer:fine)').matches){
    hero.addEventListener('pointermove',e=>{
      const b=hero.getBoundingClientRect();
      targetX=q((e.clientX-b.left)/b.width,0,1);
      targetY=q(1-(e.clientY-b.top)/b.height,0,1);
    },{passive:true});
    hero.addEventListener('pointerleave',()=>{targetX=.71;targetY=.53});
  }
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
    seen=entry.isIntersecting;if(seen)run();else stop();
  }).observe(hero);
  else addEventListener('scroll',()=>{seen=hero.getBoundingClientRect().bottom>0;if(seen)run();else stop()},{passive:true});
  if('ResizeObserver' in window)new ResizeObserver(()=>{resizeNeeded=true;run()}).observe(canvas);
  else addEventListener('resize',()=>{resizeNeeded=true;run()},{passive:true});
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();stop();program=null;initError=true;show(false);
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    program=null;initError=false;resizeNeeded=true;run();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else run()});
  addEventListener('vv-motionchange',motion);
  if(media.addEventListener)media.addEventListener('change',motion);
  else media.addListener(motion);
  motion();
})();
