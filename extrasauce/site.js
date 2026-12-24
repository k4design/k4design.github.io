(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const root=document.documentElement;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t;
const seg=(v,a,b)=>clamp((v-a)/(b-a)),outq=t=>1-Math.pow(1-t,4),inq=t=>t*t*t;
const rnd=(a,b)=>a+Math.random()*(b-a);

/* one noise tile, generated once, shared by every static layer */
{const c=document.createElement('canvas');c.width=c.height=200;const x=c.getContext('2d'),d=x.createImageData(200,200);
 for(let i=0;i<d.data.length;i+=4){const v=Math.random();d.data[i]=d.data[i+1]=d.data[i+2]=235;d.data[i+3]=v>.45?Math.pow((v-.45)/.55,2.2)*150:0;}
 x.putImageData(d,0,0);root.style.setProperty('--grain',`url(${c.toDataURL()})`);}

/* ---------- INTRO ---------- */
const loader=$('#loader');
const fonts=document.fonts&&document.fonts.load?Promise.all([document.fonts.load('100px Anton','EXTRASAUCE$'),document.fonts.load('20px "Archivo Black"')]):Promise.resolve();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const ready=Promise.race([Promise.all([fonts,wait(650)]),wait(2600)]);

/* ---------- HERO ---------- */
const pin=$('#top'),stage=$('#stage'),hero=$('#hero'),title=$('#title'),burger=$('#burger'),real=$('#real'),stencil=$('.stencil'),
  big=$('#big'),bT=$('.t',big),bB=$('.b',big),sub=$('#sub'),bridge=$('#bridge'),splat=$('#splat'),btn=$('#pourBtn'),bottle=$('#bottle');

/* a flung-sauce shape: round body, uneven fingers */
const splatPts=(()=>{const n=17,o=[];for(let i=0;i<n;i++){const a=i/n*6.283+rnd(-.09,.09),L=[1.42,1.12,1.7,1.2,1.5,1.08,1.62,1.25][i%8]*rnd(.94,1.08);
  const w=6.283/n*.21;o.push([a-w*2,.9],[a-w*.62,lerp(.95,L,.42)],[a-w*.86,L*.9],[a-w*.5,L*1.02],[a+w*.5,L*1.02],[a+w*.86,L*.9],[a+w*.62,lerp(.95,L,.42)],[a+w*2,.9]);}return o;})();
function drawSplat(cx,cy,r,spin){
  if(r<=1){splat.setAttribute('d','');return;}
  const p=splatPts.map(([a,k])=>{const rr=r*lerp(1,k,.85);return[cx+Math.cos(a+spin)*rr,cy+Math.sin(a+spin)*rr];}),n=p.length;let d='';
  for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;d+=i?`Q${a[0].toFixed(1)} ${a[1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`:`M${mx.toFixed(1)} ${my.toFixed(1)}`;}
  const a=p[0],b=p[1];splat.setAttribute('d',d+`Q${a[0].toFixed(1)} ${a[1].toFixed(1)} ${((a[0]+b[0])/2).toFixed(1)} ${((a[1]+b[1])/2).toFixed(1)}Z`);
}

const hand={x:0,y:0,tx:0,ty:0,a:24,on:false,down:false,demo:null};
let sauce=null,heroP=0,vw=innerWidth,vh=innerHeight;
const tilt={x:0,y:0,tx:0,ty:0};
function layoutSauce(){
  if(!sauce)return;const t=title.style.transform;title.style.transform='none';
  sauce.resize();const c=sauce.c.getBoundingClientRect(),r=title.getBoundingClientRect();
  sauce.org=[r.left-c.left+r.width/2,r.top-c.top+r.height/2];title.style.transform=t;
}
function drawHero(p){
  heroP=p;const W=hero.offsetWidth,H=hero.offsetHeight,bw=burger.offsetWidth;
  /* the poster falls back into the wall */
  const back=seg(p,0,.42),z=1-back*.5,f=1-seg(p,.08,.42);
  title.style.transform=`scale(${z})`;title.style.opacity=f;
  sub.style.opacity=1-seg(p,.02,.2);sub.style.transform=`translateY(${back*60}px)`;
  btn.style.opacity=1-seg(p,.02,.16);btn.style.pointerEvents=p>.1?'none':'';
  bridge.style.transform=`translateY(${p*9}%) scale(${1+p*.14})`;
  /* the spray-paint burger comes forward, straightens, and becomes the real one */
  const g=inq(seg(p,0,.5))*.55+seg(p,0,.5)*.45,rw=real.offsetWidth,rot=lerp(15,0,seg(p,0,.44)),sc=lerp(1,rw*.98/bw,g);
  const dx=tilt.x*(1-g)*18,dy=tilt.y*(1-g)*14;
  burger.style.transform=`translate(${dx}px,${dy}px) rotate(${rot}deg) scale(${sc})`;
  const show=seg(p,.34,.45);stencil.style.opacity=1-seg(p,.42,.52);
  const hit=seg(p,.45,.66),sq=hit>0&&hit<1?Math.sin(hit*Math.PI*2.4)*Math.pow(1-hit,1.6)*.16:0;
  const rs=lerp(.72,1,outq(seg(p,.32,.5)));
  real.style.opacity=show;real.style.transform=`translate(-50%,-50%) translateY(${lerp(0,-1.5,hit)}%) scale(${rs*(1+sq)},${rs*(1-sq*1.25)}) rotate(${lerp(6,0,seg(p,.32,.5))}deg)`;
  /* pink lands, headline slams in from both sides */
  const s=seg(p,.12,.56);drawSplat(W/2,H*.5,Math.pow(s,1.9)*Math.hypot(W,H)*.66,s*.7);
  const l=outq(seg(p,.46,.7)),l2=outq(seg(p,.5,.74));big.style.visibility=l>0?'visible':'hidden';
  bT.style.transform=`translateX(${(l-1)*108}%)`;bB.style.transform=`translateX(${(1-l2)*108}%)`;
  hero.classList.toggle('live',p<.1);
  if(p>.12&&(hand.demo||hand.down||hand.on)){hand.demo=null;hand.down=hand.on=false;if(sauce)sauce.stop();bottle.classList.remove('on');}
  if(sauce){sauce.zoom=z;sauce.fade=f;const e=bw*sc;
    sauce.burger=[W/2+dx,H/2+dy,e,1-seg(p,.42,.52)];sauce.burgerRot=rot*Math.PI/180;
    if(f>0&&stageOn)sauce.wake();}
}

/* ---------- POURING ---------- */
let stageOn=true;
function demoPour(){
  if(!sauce||hand.demo||heroP>.12)return;
  const b=sauce.box,fs=sauce.fs;
  hand.demo={t:0,T:2.1,x0:b.x-fs*.05,x1:b.x+b.w+fs*.05,y:b.y-fs*.46,amp:fs*.17,n:5.5};
  bottle.classList.add('on');sauce.wake();
}
function sauceFrame(dt){
  let x=hand.tx,y=hand.ty,pouring=hand.down;
  if(hand.demo){const d=hand.demo;d.t+=dt;const k=clamp((d.t-.35)/d.T);
    const e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;x=lerp(d.x0,d.x1,e);const w=k*d.n+.16*Math.sin(k*9.4);y=d.y+(Math.sin(w*Math.PI*2)*.82+Math.sin(w*Math.PI*4.3+1.1)*.22)*d.amp*(.72+.38*Math.sin(k*11+.6));
    pouring=k>0&&k<1;hand.x=x;hand.y=y;
    if(d.t>d.T+.55){hand.demo=null;sauce.stop();bottle.classList.toggle('on',hand.on&&fine);}
  }else{hand.x=x;hand.y=y;}
  const vx=(hand.x-(hand.lx??hand.x))/Math.max(dt,.001);hand.lx=hand.x;
  hand.a+=(clamp(22-vx*.02,-14,52)+(pouring?6:0)-hand.a)*Math.min(1,dt*9);
  bottle.style.transform=`translate(${hand.x}px,${hand.y-6}px) rotate(${hand.a}deg)`;
  bottle.classList.toggle('sq',pouring);
  if(pouring)sauce.pour(hand.x,hand.y,dt);else if(sauce.px!==undefined)sauce.stop();
}
function at(e){const r=stage.getBoundingClientRect();hand.tx=e.clientX-r.left;hand.ty=e.clientY-r.top;}
function wirePour(){
  const overUi=e=>e.target.closest('a,button');
  hero.addEventListener('pointermove',e=>{at(e);
    if(e.pointerType==='mouse'){hand.on=!overUi(e)&&heroP<.1;if(!hand.demo)bottle.classList.toggle('on',hand.on);
      tilt.tx=e.clientX/vw*2-1;tilt.ty=e.clientY/vh*2-1;kick();}});
  hero.addEventListener('pointerdown',e=>{if(e.button||overUi(e)||heroP>.1)return;at(e);hand.demo=null;sauce.stop();hand.down=true;hand.lx=undefined;bottle.classList.add('on');sauce.wake();
    if(e.pointerType!=='mouse')hand.min=performance.now()+260;});
  const up=()=>{if(!hand.down)return;const left=(hand.min||0)-performance.now();
    if(left>0){setTimeout(up,left+5);return;}hand.min=0;hand.down=false;if(!(hand.on&&fine))setTimeout(()=>{if(!hand.down&&!hand.demo)bottle.classList.remove('on');},180);};
  addEventListener('pointerup',up);addEventListener('pointercancel',up);addEventListener('blur',up);
  hero.addEventListener('pointerleave',()=>{hand.on=false;tilt.tx=tilt.ty=0;kick();if(!hand.demo&&!hand.down)bottle.classList.remove('on');});
  btn.addEventListener('pointerenter',()=>{hand.on=false;if(!hand.demo)bottle.classList.remove('on');});
  btn.addEventListener('click',demoPour);
  if(!fine)$('#ringText').textContent='TAP TO POUR · EXTRA SAUCE · ';
}
function startSauce(){
  if(calm||!window.Sauce)return;
  try{sauce=new Sauce($('#sauce'),$('#word'),{maxDpr:fine?1.5:2,onFrame:sauceFrame,onFirst(){root.classList.add('gl');},onLost(){root.classList.remove('gl','canpour');sauce=null;}});}
  catch(e){sauce=null;return;}
  root.classList.add('canpour');layoutSauce();
  const im=new Image();im.onload=()=>sauce&&sauce.setBurger(im);im.src='burger.webp';
  wirePour();drawHero(heroP);
  new IntersectionObserver(([e])=>{stageOn=e.isIntersecting;if(sauce)sauce.setVisible(stageOn);}).observe(stage);
}

/* ---------- FOOTER SAUCE ---------- */
let sauce2=null;
function startFooter(){
  if(calm||!window.Sauce)return;
  const io=new IntersectionObserver(([e])=>{
    if(!sauce2&&e.isIntersecting){
      try{sauce2=new Sauce($('#sauce2'),$('#word2'),{maxDpr:1.5,onFirst(){root.classList.add('gl2');},onLost(){root.classList.remove('gl2');sauce2=null;}});}catch(_){io.disconnect();return;}
      sauce2.resize();
      const a=$('#sauced');a.addEventListener('pointermove',ev=>{if(!sauce2||ev.pointerType!=='mouse')return;const r=sauce2.c.getBoundingClientRect();
        sauce2.pour(ev.clientX-r.left,ev.clientY-r.top,.012);clearTimeout(a._t);a._t=setTimeout(()=>sauce2&&sauce2.stop(),60);});
    }
    if(sauce2)sauce2.setVisible(e.isIntersecting);
  },{rootMargin:'200px 0px'});io.observe($('#foot'));
}
/* Get sauced: a sheet of sauce drops, and you're back at the bottle */
$('#sauced').addEventListener('click',e=>{
  if(calm||e.metaKey||e.ctrlKey)return;e.preventDefault();
  loader.style.display='';loader.className='loader pour';
  setTimeout(()=>{root.style.scrollBehavior='auto';scrollTo(0,0);root.style.scrollBehavior='';sync(true);
    loader.className='loader reveal';loader.querySelector('.ld-mark').style.display='none';setTimeout(()=>{loader.style.display='none';},1500);setTimeout(demoPour,900);},980);
});

/* ---------- THE PRESS ---------- */
const pressPin=$('#pressPin'),press=$('#press'),meat=$('#meat'),slab=$('#slab'),ooze=$('#ooze'),list=$('#list'),wm=$('#wm');
const ps={v:0,x:0};
function fitMeat(){const b=$('#meatT').getBBox();
  /* Anton caps: trim the box to the ink so the letters touch every edge */
  const c=document.createElement('canvas').getContext('2d');c.font='100px Anton';const m=c.measureText('BEEF');
  const x=-m.actualBoundingBoxLeft,w=m.actualBoundingBoxRight+m.actualBoundingBoxLeft,h=m.actualBoundingBoxAscent;
  meat.setAttribute('viewBox',`${x+w*.004-w*.012} ${100-h-h*.035} ${w*1.024} ${h*1.07}`);}
function drawPress(v){
  const H=press.offsetHeight,thin=parseFloat(getComputedStyle(press).getPropertyValue('--thin'))/100*innerHeight,min=thin/H;
  const h=lerp(1,min,v);meat.style.transform=`scaleY(${Math.max(min*.6,h)})`;
  slab.style.transform=`translateY(${-Math.max(min*.6,h)*100}%)`;
}

/* ---------- MENU ---------- */
const foods=$('#foods'),rows=$$('.row'),wash=$('#wash'),plate=$('#plate'),cost=$('#cost');
const tone={c1:'#FB4491',c2:'#3BCBF8',c3:'#F4EDE1'};
let cur=-1,plateTone='c1',hoverLock=0,washing=null;
const wide=matchMedia('(min-width:901px)');
function buildPlate(){if(foods.childElementCount)return;
  rows.forEach(r=>{const f=$('.tray .food',r),c=f?f.cloneNode(true):document.createElement('span');c.className=(f?f.className:'food');c.removeAttribute('loading');foods.append(c);});}
const dropK=[{transform:'translateY(-150%) rotate(-7deg)',easing:'cubic-bezier(.55,0,.9,.55)'},{transform:'translateY(0) scale(1)',offset:.44,easing:'ease-out'},{transform:'scale(1.12,.8)',offset:.56,easing:'ease-in-out'},{transform:'scale(.955,1.055)',offset:.72,easing:'ease-in-out'},{transform:'scale(1.025,.975)',offset:.87},{transform:'none'}];
function serve(i,quiet){
  if(i===cur||!wide.matches)return;const old=foods.children[cur],el=foods.children[i],row=rows[i],t=row.parentNode.className;
  rows.forEach((r,k)=>r.classList.toggle('on',k===i));cur=i;
  $$('.food',foods).forEach(f=>{if(f!==el&&f!==old){f.getAnimations().forEach(a=>a.cancel());f.classList.remove('on');}});
  const move=!calm&&!quiet;
  if(old){old.getAnimations().forEach(a=>a.cancel());
    if(move)old.animate([{transform:'none'},{transform:'translateY(130%) rotate(9deg)'}],{duration:300,easing:'cubic-bezier(.6,0,.9,.4)'}).onfinish=()=>old.classList.remove('on');else old.classList.remove('on');}
  el.classList.add('on');if(move)el.animate(dropK,{duration:760,delay:90,fill:'backwards'});
  if(t!==plateTone){plateTone=t;wash.style.background=tone[t];
    if(washing)washing.cancel();
    if(move){washing=wash.animate([{transform:'translateY(101%)'},{transform:'none'}],{duration:480,easing:'cubic-bezier(.16,1,.3,1)'});washing.onfinish=()=>{plate.style.background=tone[t];washing=null;};}
    else plate.style.background=tone[t];}
  const v='$'+row.dataset.p;if(cost.textContent!==v){cost.textContent=v;if(move)cost.animate([{transform:'scale(1.06,.12)'},{transform:'scale(.97,1.07)',offset:.45},{transform:'none'}],{duration:460,easing:'cubic-bezier(.16,1,.3,1)'});}
  cost.style.transformOrigin='50% 0';
}
/* closing a tray higher up must not shove the tapped dish off screen */
function hold(r){const y=r.getBoundingClientRect().top,end=performance.now()+620;
  (function f(){const d=r.getBoundingClientRect().top-y;if(Math.abs(d)>.5)scrollBy({top:d,behavior:'instant'});if(performance.now()<end)requestAnimationFrame(f);})();}
rows.forEach((r,i)=>{
  const b=$('button',r),tray='tray' in r.dataset;
  r.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hoverLock=performance.now();serve(i);}});
  b.addEventListener('focus',()=>{if(b.matches(':focus-visible')){hoverLock=performance.now();serve(i);}});
  if(tray&&!wide.matches)b.setAttribute('aria-expanded','false');
  b.addEventListener('click',()=>{if(wide.matches){serve(i);return;}if(!tray)return;
    const open=!r.classList.contains('open');hold(r);rows.forEach(x=>{x.classList.remove('open');const y=$('button',x);if(y.hasAttribute('aria-expanded'))y.setAttribute('aria-expanded','false');});
    if(open){r.classList.add('open');b.setAttribute('aria-expanded','true');}});
});
function scrollServe(){
  if(!wide.matches)return;const L=$('#list').getBoundingClientRect();if(L.bottom<0||L.top>innerHeight)return;
  if(performance.now()-hoverLock<140)return;
  const y=innerHeight*.5;let best=0,bd=1e9;rows.forEach((r,i)=>{const q=r.getBoundingClientRect(),d=Math.abs((q.top+q.bottom)/2-y);if(d<bd){bd=d;best=i;}});serve(best);
}
if(!wide.matches){rows[0].classList.add('open');$('button',rows[0]).setAttribute('aria-expanded','true');}

/* ---------- THE REST ---------- */
const nav=$('#nav'),zones=$$('[data-nav]'),links=$$('.nav-links a'),galRows=$$('.gal-row'),fill=$('#fill'),pic=$('#pic'),picIn=$('#picIn');
let lastY=0;
function sync(jump){
  const y=scrollY;
  if(Math.abs(y-lastY)>4){nav.classList.toggle('away',y>lastY&&y>pin.offsetHeight*.98);lastY=y;}
  vh=innerHeight;vw=innerWidth;
  /* nav takes its ink from whatever is behind it */
  let light=heroP>.47&&y<pin.offsetHeight,bar='';
  for(const z of zones){const r=z.getBoundingClientRect();if(r.top<=30&&r.bottom>30){light=z.dataset.nav==='light';bar=z.dataset.bar;}}
  if(ps.x>.1&&pressPin.getBoundingClientRect().top<=0&&pressPin.getBoundingClientRect().bottom>30){light=false;bar='#000';}
  nav.classList.toggle('light',light);nav.classList.toggle('solid',!!bar);if(bar)nav.style.setProperty('--bar',bar);nav.classList.toggle('scrolled',y>60);
  for(const a of links){const r=$(a.hash).getBoundingClientRect();a.classList.toggle('here',r.top<vh*.4&&r.bottom>vh*.4);}
  if(!calm){
    for(const r of galRows){const b=r.getBoundingClientRect();if(b.bottom<-80||b.top>vh+80)continue;
      const k=(vh-b.top)/(vh+b.height),span=Math.min(r.scrollWidth-vw,vw*.62),d=+r.dataset.d;
      r.style.transform=`translateX(${d<0?-k*span:-(1-k)*span}px)`;}
    const q=pic.getBoundingClientRect();if(q.bottom>-50&&q.top<vh+50)picIn.style.transform=`translateY(${((vh-q.top)/(vh+q.height)-.5)*5}%)`;
    const o=ooze.getBoundingClientRect();ooze.style.transform=`scaleY(${lerp(.12,1,outq(clamp((vh-o.top)/(vh*.85))))})`;
    const l=list.getBoundingClientRect();if(l.bottom>-50&&l.top<vh+50)wm.style.transform=`translateY(${clamp((vh-l.top)/(vh+l.height))*(l.height-wm.offsetHeight)}px)`;
    const f=fill.getBoundingClientRect(),k=clamp((vh*.86-f.top)/(vh*.62));fill.style.setProperty('--y',(k*1.12-.02).toFixed(3)+'em');
  }else{fill.style.setProperty('--y','1.2em');}
  scrollServe();if(jump===true)snap=true;kick();
}

/* a single loop that only runs while something is still settling */
let on=false,last=0,hp=0,snap=false;
function kick(){if(!on){on=true;last=performance.now();requestAnimationFrame(frame);}}
function frame(now){
  const dt=clamp((now-last)/1000,.001,.05);last=now;let busy=false;
  if(!calm){
    const T=clamp(scrollY/Math.max(1,pin.offsetHeight-stage.offsetHeight));
    if(snap){hp=T;snap=false;}else hp+=(T-hp)*(1-Math.exp(-dt*11));if(Math.abs(T-hp)>.0004)busy=true;else hp=T;
    tilt.x+=(tilt.tx-tilt.x)*(1-Math.exp(-dt*5));tilt.y+=(tilt.ty-tilt.y)*(1-Math.exp(-dt*5));
    if(Math.abs(tilt.tx-tilt.x)+Math.abs(tilt.ty-tilt.y)>.002)busy=true;
    if(scrollY<pin.offsetHeight+50){const was=heroP;drawHero(hp);if((was>.47)!==(hp>.47))nav.classList.toggle('light',hp>.47);}
    /* the press has weight: a spring, so it lands and rebounds */
    const r=pressPin.getBoundingClientRect(),g=clamp(-r.top/Math.max(1,r.height-press.offsetHeight)),goal=inq(seg(g,.02,.34))*.3+Math.pow(seg(g,.14,.66),1.5)*.7;
    if(r.bottom>-vh&&r.top<vh*1.5){let n=3;while(n--){const h=dt/3;ps.v+=((goal-ps.x)*210-ps.v*17)*h;ps.x+=ps.v*h;}
      if(Math.abs(goal-ps.x)+Math.abs(ps.v)*.1>.0006)busy=true;else{ps.x=goal;ps.v=0;}drawPress(ps.x);}
    else{ps.x=goal;ps.v=0;}
  }
  if(busy)requestAnimationFrame(frame);else on=false;
}
if(!calm)new IntersectionObserver(([e],o)=>{if(e.isIntersecting){pic.classList.add('lit');o.disconnect();}},{threshold:.35}).observe(pic);else pic.classList.add('lit');

/* is Wall Street actually open right now, New York time? */
(function(){
  const el=$('#now'),p=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'short',hour:'numeric',minute:'numeric',hour12:false}).formatToParts(new Date()),
    g=t=>p.find(x=>x.type===t).value,d=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(g('weekday')),h=(+g('hour')%24)+ +g('minute')/60,wk=d>0&&d<6;
  el.hidden=false;
  if(wk&&h>=11&&h<20){el.classList.add('open');el.textContent='Open now, until 8pm';}
  else if(wk&&h<11)el.textContent='Closed, opens 11am today';
  else el.textContent=(d===5&&h>=20)||d===6||d===0?'Closed, opens 11am Monday':'Closed, opens 11am tomorrow';
})();

let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{layoutSauce();if(sauce2)sauce2.resize();if(wide.matches){buildPlate();if(cur<0)serve(0,true);}sync();},120);});
addEventListener('scroll',sync,{passive:true});
if(wide.matches){buildPlate();serve(0,true);}
ready.then(()=>{
  fitMeat();startSauce();startFooter();if(calm)drawPress(1);sync(true);
  loader.classList.add('reveal');setTimeout(()=>{loader.style.display='none';},1500);
  if(scrollY<vh*.3)setTimeout(demoPour,980);
});
window.saucy=true;
})();
