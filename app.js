/* Progressive enhancement. The full portfolio is readable and navigable without JS. */
(function(){
  'use strict';
  const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
  const root=document.documentElement, body=document.body, hero=$('.hero'), nav=$('#nav');
  const menu=$('#menu'), burger=$('#burger'), motion=$('#motion'), footer=$('.foot'), main=$('main');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)'), pointer=matchMedia('(pointer:fine) and (hover:hover)');
  const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
  const onMedia=(mq,fn)=>mq.addEventListener?mq.addEventListener('change',fn):mq.addListener(fn);
  let manual=false;
  try{manual=localStorage.getItem('vv-animation')==='off'}catch(_){}
  const still=()=>manual||reduce.matches;
  let heroVisible=hero.getBoundingClientRect().bottom>0, roleTimer=0, clockTimer=0, roleIndex=0;
  let roller=$('#roller i'), clock=$('#clock');
  const roles=['развиваю VibeMatch','пишу мессенджер V-Rik','делаю игры','экспериментирую с вебом','строю свой путь'];
  function updateClock(){
    const t=new Date(Date.now()+5*3600*1000).toISOString().slice(11,16);
    clock.textContent='TYUMEN '+t+' · UTC+5';
  }
  function scheduleHero(){
    if(roleTimer){clearInterval(roleTimer);roleTimer=0}
    if(clockTimer){clearInterval(clockTimer);clockTimer=0}
    if(heroVisible&&!document.hidden){
      updateClock();clockTimer=setInterval(updateClock,20000);
      if(!still())roleTimer=setInterval(()=>{
        roleIndex=(roleIndex+1)%roles.length;
        roller.textContent=roles[roleIndex];
        if(roller.animate)roller.animate([{opacity:.44,transform:'translateY(.32em)'},{opacity:1,transform:'translateY(0)'}],{duration:460,easing:'cubic-bezier(.2,.8,.2,1)'});
      },4300);
    }
  }
  function applyMotion(){
    root.classList.toggle('motion-off',still());
    const label=still()?'Включить анимации':'Приостановить анимации';
    motion.setAttribute('aria-pressed',String(still()));
    motion.setAttribute('aria-label',label);
    motion.title=label;
    if(still()&&roller.getAnimations)roller.getAnimations().forEach(x=>x.cancel());
    dispatchEvent(new Event('vv-motionchange'));
    scheduleHero();
    queueScroll();
  }
  motion.addEventListener('click',()=>{
    if(reduce.matches)return;
    manual=!manual;
    try{localStorage.setItem('vv-animation',manual?'off':'on')}catch(_){}
    applyMotion();
  });
  onMedia(reduce,applyMotion);

  // The overlay uses native links, has a close button and never traps focus in the page behind it.
  function setMenu(open,restore=false){
    body.classList.toggle('menu-open',open);
    root.classList.toggle('menu-open',open);
    burger.setAttribute('aria-expanded',String(open));
    burger.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
    menu.setAttribute('aria-hidden',String(!open));
    menu.toggleAttribute('inert',!open);
    for(const node of [main,footer])node.toggleAttribute('inert',open);
    if(open)$('a',menu).focus({preventScroll:true});
    else if(restore)burger.focus({preventScroll:true});
  }
  burger.addEventListener('click',()=>setMenu(!body.classList.contains('menu-open')));
  menu.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(!a)return;
    setMenu(false);
    if(a.hash&&a.getAttribute('href').startsWith('#')){
      const target=document.getElementById(a.hash.slice(1));
      if(target){
        if(!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');
        target.focus({preventScroll:true});
      }
    }else burger.focus({preventScroll:true});
  });
  addEventListener('keydown',e=>{if(e.key==='Escape'&&body.classList.contains('menu-open')){e.preventDefault();setMenu(false,true)}});
  onMedia(matchMedia('(min-width:951px)'),e=>{if(e.matches)setMenu(false)});
  addEventListener('pageshow',()=>{setMenu(false);queueScroll()});

  // Characters retain a single accessible name. The whole title fits before and after the local font loads.
  function letters(el,label){
    const text=el.textContent.trim();
    const out=document.createDocumentFragment(), spans=[];
    Array.from(text).forEach((ch,i)=>{
      const s=document.createElement('span');
      s.className='ch';s.textContent=ch;s.setAttribute('aria-hidden','true');
      s.style.setProperty('--i',i);
      out.appendChild(s);spans.push(s);
    });
    if(label)el.setAttribute('aria-label',label);
    el.replaceChildren(out);
    return spans;
  }
  const heroTitle=$('#heroTitle'), footBig=$('#footBig');
  const marks=[[heroTitle,letters(heroTitle,'Vershavarik')],[footBig,letters(footBig)]];
  function fit(){
    for(const [el] of marks){
      el.style.removeProperty('--size');
      const room=el.parentElement.clientWidth, width=el.offsetWidth;
      if(room&&width>room*.995){
        const px=parseFloat(getComputedStyle(el).fontSize)*room*.99/width;
        el.style.setProperty('--size',px.toFixed(2)+'px');
      }
    }
  }
  let fitQueued=false;
  function fitLater(){
    if(!fitQueued){fitQueued=true;requestAnimationFrame(()=>{fitQueued=false;fit()})}
  }
  if(document.fonts)document.fonts.ready.then(fitLater);
  fit();
  const about=$('#aboutText');
  const words=[];
  const aboutText=about.textContent.trim().split(/\s+/);
  const fragments=document.createDocumentFragment();
  aboutText.forEach((str,i)=>{
    const w=document.createElement('span');w.className='wd';w.textContent=str;words.push(w);
    if(i)fragments.appendChild(document.createTextNode(' '));fragments.appendChild(w);
  });
  about.replaceChildren(fragments);

  const links=$$('.nav__links a'), mobileLinks=$$('.menu__links a');
  const sectionLinks=links.map(a=>[a,document.getElementById(a.hash.slice(1))]);
  const earlySection=$('#channel'), journal=$('#log'), timeline=$('#timeline'), progress=$('#progress');
  let scrollPending=false,lastLit=-1,lastLink=null;
  function scrollUpdate(){
    scrollPending=false;
    const h=innerHeight,y=Math.max(0,scrollY),max=root.scrollHeight-h;
    nav.classList.toggle('is-solid',y>35);
    progress.style.transform='scaleX('+(max>0?clamp(y/max):0)+')';
    let selected=null;
    const mark=Math.min(h*.44,290);
    for(const [a,section] of sectionLinks)if(section.getBoundingClientRect().top<=mark)selected=a.hash;
    if((selected==='#projects'&&earlySection.getBoundingClientRect().top<=mark)
      || (selected==='#explore'&&journal.getBoundingClientRect().top<=mark))selected=null;
    if(selected!==lastLink){
      for(const a of [...links,...mobileLinks]){
        a.classList.toggle('is-active',a.hash===selected);
        if(a.hash===selected)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
      }
      lastLink=selected;
    }
    const b=about.getBoundingClientRect();
    const lit=still()?words.length:Math.round(clamp((h*.94-b.top)/(h*.45+b.height*.41))*words.length);
    if(lit!==lastLit){words.forEach((w,i)=>w.classList.toggle('lit',i<lit));lastLit=lit}
    const t=timeline.getBoundingClientRect();
    const p=still()?1:clamp((h*.67-t.top)/Math.max(1,t.height));
    timeline.style.setProperty('--prog',p.toFixed(3));
  }
  function queueScroll(){if(!scrollPending){scrollPending=true;requestAnimationFrame(scrollUpdate)}}
  addEventListener('scroll',queueScroll,{passive:true});
  addEventListener('resize',()=>{fitLater();queueScroll()},{passive:true});
  const film=$('#film');
  const vis=[hero,$('.marquee'),$('.tg'),...$$('.feature')];
  const transitions=$$('[data-enter]');
  const reveal=el=>el.classList.add('entered');
  if('IntersectionObserver' in window){
    const enter=new IntersectionObserver(entries=>{
      for(const e of entries)if(e.isIntersecting){reveal(e.target);enter.unobserve(e.target)}
    },{threshold:.085,rootMargin:'0px 0px -2% 0px'});
    transitions.forEach(el=>enter.observe(el));
    const visible=new IntersectionObserver(entries=>{
      for(const e of entries){
        e.target.classList.toggle('is-visible',e.isIntersecting);
        if(e.target===hero){heroVisible=e.isIntersecting;scheduleHero();}
      }
    },{threshold:.08});
    vis.forEach(el=>visible.observe(el));
    const videoVisible=new IntersectionObserver(([e])=>{
      if(!e.isIntersecting&&!film.paused)film.pause();
    });
    videoVisible.observe(film);
  }else{
    transitions.forEach(reveal);
    vis.forEach(el=>el.classList.add('is-visible'));
  }
  document.addEventListener('visibilitychange',()=>{
    root.classList.toggle('tab-hidden',document.hidden);
    if(document.hidden&&!film.paused)film.pause();
    scheduleHero();
  });

  // One short light sweep and a shallow tilt, tied only to the pointer on their respective surfaces.
  function lightPointer(el,write,clear){
    let frame=0, box=null, x=0,y=0;
    function reset(){
      if(frame)cancelAnimationFrame(frame);
      frame=0;box=null;clear();
    }
    el.addEventListener('pointerenter',e=>{
      if(e.pointerType==='touch'||!pointer.matches||still())return;
      box=el.getBoundingClientRect();
    },{passive:true});
    el.addEventListener('pointermove',e=>{
      if(e.pointerType==='touch'||!pointer.matches||still())return;
      if(!box)box=el.getBoundingClientRect();
      x=e.clientX;y=e.clientY;
      if(!frame)frame=requestAnimationFrame(()=>{
        frame=0;if(!box)return;
        write(clamp((x-box.left)/Math.max(1,box.width)),clamp((y-box.top)/Math.max(1,box.height)));
      });
    },{passive:true});
    el.addEventListener('pointerleave',reset);
    el.addEventListener('pointercancel',reset);
    addEventListener('vv-motionchange',reset);
  }
  for(const [mark,chars] of marks){
    lightPointer(mark,(x)=>{
      chars.forEach((el,i)=>{
        const glow=clamp(1-Math.abs(x-(i+.5)/chars.length)*4.8);
        el.style.setProperty('--lift',(-glow*.057).toFixed(3)+'em');
        el.classList.toggle('ch--light',glow>.67);
      });
    },()=>{
      chars.forEach(el=>{el.classList.remove('ch--light');el.style.removeProperty('--lift')});
    });
  }
  $$('[data-tilt]').forEach(stage=>{
    const card=$('.card3d',stage);
    lightPointer(stage,(x,y)=>{
      card.classList.add('is-tilting');
      card.style.setProperty('--rx',((.5-y)*8).toFixed(2)+'deg');
      card.style.setProperty('--ry',((x-.5)*8).toFixed(2)+'deg');
      card.style.setProperty('--gx',(x*100).toFixed(1)+'%');
      card.style.setProperty('--gy',(y*100).toFixed(1)+'%');
    },()=>{
      card.classList.remove('is-tilting');
      for(const key of ['--rx','--ry','--gx','--gy'])card.style.removeProperty(key);
    });
  });
  $$('.lnk').forEach(l=>{
    lightPointer(l,(x,y)=>{
      l.style.setProperty('--mx',(x*100).toFixed(1)+'%');
      l.style.setProperty('--my',(y*100).toFixed(1)+'%');
    },()=>{l.style.removeProperty('--mx');l.style.removeProperty('--my')});
  });
  root.classList.add('js');
  if(!still()&&scrollY<innerHeight*.45&&!location.hash)hero.classList.add('intro');
  applyMotion();
  scrollUpdate();
})();
