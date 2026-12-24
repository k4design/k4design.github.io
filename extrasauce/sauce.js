/* Extra Sauce: a small real-time sauce renderer (WebGL2, no dependencies).
 *
 * Two fields are summed and cut at 0.5, so anything close together fuses into one
 * liquid surface with curved joins:
 *   uT  the word itself, drawn once from the real DOM text and blurred into a rounded body
 *   uH  poured sauce and drips, stamped every frame, then relaxed by a surface-tension
 *       step (Allen-Cahn) so thin trails pinch off and blobs stay round
 * The final pass turns the field into height, height into normals, and lights it.
 */
(function(){
'use strict';

const VERT=`#version 300 es
in vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;

const BLUR=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D s;uniform vec2 d;
void main(){float t=0.,w=0.;for(int i=-12;i<=12;i++){float f=float(i)/5.;float g=exp(-.5*f*f);t+=g*texture(s,v+d*f).r;w+=g;}o=vec4(t/w,0.,0.,1.);}`;

const RELAX=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D s;uniform vec2 px;uniform float k,cut;
void main(){float c=texture(s,v).r;
float n=(texture(s,v+vec2(px.x,0.)).r+texture(s,v-vec2(px.x,0.)).r+texture(s,v+vec2(0.,px.y)).r+texture(s,v-vec2(0.,px.y)).r)*.2
+(texture(s,v+px).r+texture(s,v-px).r+texture(s,v+vec2(px.x,-px.y)).r+texture(s,v+vec2(-px.x,px.y)).r)*.05;
float u=c+(n-c)*min(.5,.03*k)+c*(1.-c)*(c-cut)*.022*k;
o=vec4(clamp(u,0.,1.6),0.,0.,1.);}`;

const STAMP_V=`#version 300 es
layout(location=0) in vec2 a;layout(location=1) in vec4 b;uniform vec2 res;out vec2 q;out float h;
void main(){q=a;h=b.w;vec2 p=(b.xy+a*b.z)/res;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}`;
const STAMP_F=`#version 300 es
precision highp float;in vec2 q;in float h;out vec4 o;
void main(){float d=1.-dot(q,q);if(d<=0.)discard;o=vec4(d*d*h,0.,0.,1.);}`;

const DRAW=`#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D uT,uH,uB,uW;uniform vec2 res;uniform float hs;uniform vec2 org;uniform float zoom,fade;
uniform vec4 bg;uniform float bz;
float F(vec2 p,out float D){vec2 u=vec2(p.x,res.y-p.y)/res;float T=texture(uT,u).r;D=texture(uH,u).r;return T+D;}
float hgt(vec2 p){float D;float f=F(p,D);float m=clamp((f-.5)*1.7,0.,1.);m=1.-(1.-m)*(1.-m);
  float W=texture(uW,vec2(p.x,res.y-p.y)/res).r;W=smoothstep(.30,1.,W);
  return (m*9.+W*30.+smoothstep(.12,1.05,D)*11.)*hs;}
/* the "kitchen": two soft strip lights overhead, neon blue bounce from below */
vec3 env(vec3 r){
  float a=smoothstep(.30,.42,r.y)*smoothstep(.80,.66,r.y)*smoothstep(-.62,-.44,r.x)*smoothstep(.34,.12,r.x);
  float b=smoothstep(.60,.70,r.x)*smoothstep(.92,.82,r.x)*smoothstep(-.30,.0,r.y)*smoothstep(.62,.40,r.y);
  vec3 c=vec3(1.,.97,.98)*a*1.05+vec3(1.,.86,.93)*b*.42;
  return c;}
void main(){
  vec2 s=vec2(v.x,1.-v.y)*res;
  vec2 p=(s-org)/zoom+org;
  float D;float f=F(p,D);
  float w=fwidth(f)*.75+.004;
  float a=smoothstep(.5-w,.5+w,f);
  float e=1.6;
  vec2 g=vec2(hgt(p+vec2(e,0.))-hgt(p-vec2(e,0.)),hgt(p+vec2(0.,e))-hgt(p-vec2(0.,e)))/(2.*e);
  vec3 n=normalize(vec3(-g.x,g.y,1.));
  vec3 L=normalize(vec3(-.35,.72,.62));
  float nl=dot(n,L);
  float t=clamp(nl*.62+.44,0.,1.);
  vec3 deep=vec3(.60,.02,.27),mid=vec3(1.,.205,.525),lit=vec3(1.,.50,.72);
  vec3 c=mix(deep,mid,smoothstep(.10,.80,t));c=mix(c,lit,smoothstep(.84,1.02,t)*.55);
  vec3 r=reflect(vec3(0.,0.,-1.),n);
  float fr=pow(1.-n.z,2.2);
  c+=env(r)*(.5+fr*1.1);
  c=mix(c,vec3(.23,.80,.97),smoothstep(-.55,-.97,r.y)*smoothstep(.30,.62,fr)*.75);
  float sp=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),90.);c+=vec3(1.,.95,.97)*sp*.55;
  /* spray-paint burger sits on the letters, under anything poured later */
  float cs=cos(bz),sn=sin(bz);vec2 bp=s-bg.xy;bp=vec2(cs*bp.x+sn*bp.y,-sn*bp.x+cs*bp.y)/bg.z+.5;
  float ink=0.;if(bg.w>0.&&all(greaterThan(bp,vec2(0.)))&&all(lessThan(bp,vec2(1.))))ink=texture(uB,bp).a*bg.w;
  float cover=smoothstep(.34,.52,D);
  a*=1.-ink*(1.-cover);
  /* contact shadow so the liquid lifts off the bridge */
  float d2;float sh=smoothstep(.30,.95,F(p-vec2(5.,11.)*hs,d2));
  float sa=sh*.42*(1.-a)*(1.-ink);
  float A=a+sa;
  o=vec4(c*a,A)*fade;}`;

function make(gl,vs,fs){
  const p=gl.createProgram();
  for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);
    if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));
    gl.attachShader(p,h);
  }
  gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
  for(let i=0;i<n;i++){const k=gl.getActiveUniform(p,i).name;u[k]=gl.getUniformLocation(p,k);}
  return {p,u};
}

const MAX=320;
const rnd=(a,b)=>a+Math.random()*(b-a);

class Sauce{
  /* canvas: covers the area sauce can reach. word: the DOM element whose text becomes liquid. */
  constructor(canvas,word,opts={}){
    this.c=canvas;this.word=word;this.o=Object.assign({drip:true,maxDpr:1.5},opts);
    const gl=this.gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
    if(!gl)throw new Error('no webgl2');
    if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))throw new Error('no float targets');
    this.pBlur=make(gl,VERT,BLUR);this.pRelax=make(gl,VERT,RELAX);this.pStamp=make(gl,STAMP_V,STAMP_F);this.pDraw=make(gl,VERT,DRAW);
    const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    this.vQuad=gl.createVertexArray();gl.bindVertexArray(this.vQuad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    this.vStamp=gl.createVertexArray();gl.bindVertexArray(this.vStamp);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);this.data=new Float32Array(MAX*4);
    gl.bufferData(gl.ARRAY_BUFFER,this.data.byteLength,gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(1,1);gl.bindVertexArray(null);
    this.blank=this.tex(1,1,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));this.burgerTex=this.blank;
    this.drops=[];this.queue=[];this.edges=[];this.nextDrip=.6;
    this.zoom=1;this.fade=1;this.org=[0,0];this.burger=[0,0,1,0];this.burgerRot=0;
    this.dprCap=this.o.maxDpr;this.slow=0;this.running=false;this.visible=false;this.idle=0;this.t=0;
    this.loop=this.loop.bind(this);
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.dead=true;this.running=false;this.o.onLost&&this.o.onLost();});
  }
  tex(w,h,i,f,t,d=null){const gl=this.gl,x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);
    gl.texImage2D(gl.TEXTURE_2D,0,i,w,h,0,f,t,d);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    return x;}
  target(w,h){const gl=this.gl,t=this.tex(w,h,gl.R16F,gl.RED,gl.HALF_FLOAT),f=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);return {t,f,w,h};}
  free(t){if(t){this.gl.deleteTexture(t.t);this.gl.deleteFramebuffer(t.f);}}

  setBurger(img){const gl=this.gl;gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    const x=this.tex(1,1,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));gl.bindTexture(gl.TEXTURE_2D,x);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,img);this.burgerTex=x;}

  resize(){
    const r=this.c.getBoundingClientRect(),W=Math.round(this.c.offsetWidth),H=Math.round(this.c.offsetHeight);
    if(!W||!H)return;
    const key=W+'x'+H+'@'+this.dprCap;if(key===this.key)return;
    const keep=this.W===W&&this.H===H;this.key=key;this.W=W;this.H=H;
    const d=Math.min(devicePixelRatio||1,this.dprCap);
    this.c.width=Math.round(W*d);this.c.height=Math.round(H*d);
    if(!keep){
      this.free(this.a);this.free(this.b);
      const q=Math.max(1.7,Math.max(W,H)/900);this.a=this.target(Math.round(W/q),Math.round(H/q));this.b=this.target(this.a.w,this.a.h);
      this.drops.length=0;this.queue.length=0;
      this.bake(r);
    }
  }
  /* draw the DOM word into a mask, then blur it into a rounded liquid body */
  bake(cr){
    const gl=this.gl,W=this.W,H=this.H,cs=getComputedStyle(this.word),fs=parseFloat(cs.fontSize);
    this.fs=fs;this.hs=Math.max(.42,Math.min(1.15,fs/300));
    const k=Math.min(1.5,2200/Math.max(W,H)),w=Math.round(W*k),h=Math.round(H*k);
    const m=document.createElement('canvas');m.width=w;m.height=h;const x=m.getContext('2d',{willReadFrequently:true});
    const wr=this.word.getBoundingClientRect(),txt=this.word.textContent.trim(),ls=parseFloat(cs.letterSpacing)||0;
    x.scale(k,k);x.fillStyle='#fff';x.font=`${cs.fontWeight} ${fs}px ${cs.fontFamily}`;x.textBaseline='alphabetic';
    const mt=x.measureText(txt),asc=mt.fontBoundingBoxAscent,desc=mt.fontBoundingBoxDescent;
    const tw=mt.width+ls*txt.length,left=wr.left-cr.left+(cs.textAlign==='center'?(wr.width-tw)/2:0);
    const base=wr.top-cr.top+(wr.height-(asc+desc))/2+asc;
    for(let i=0;i<txt.length;i++)x.fillText(txt[i],left+x.measureText(txt.slice(0,i+1)).width-x.measureText(txt[i]).width+ls*i,base);
    this.box={x:left,y:base-mt.actualBoundingBoxAscent,w:tw,h:mt.actualBoundingBoxAscent,base};
    /* where can a drip start? the lowest solid pixel in each column that sits on the baseline */
    this.edges=[];const y0=Math.max(0,Math.floor((base-fs*.06)*k)),yh=Math.min(h-y0,Math.ceil(fs*.12*k));
    if(yh>0){const px=x.getImageData(0,y0,w,yh).data,step=Math.max(1,Math.round(3*k));
      for(let cx=Math.floor(left*k);cx<(left+tw)*k;cx+=step){let s=0;for(let cy=0;cy<yh*.45;cy++)s+=px[(cy*w+cx)*4+3]>128?1:0;if(s>yh*.35)this.edges.push(cx/k);}}
    const src=this.tex(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,m);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    this.free(this.T);this.free(this.Wd);this.T=this.target(w,h);const w2=w>>2,h2=h>>2;this.Wd=this.target(w2,h2);const tmp=this.target(w,h),tmp2=this.target(w2,h2),sg=fs*.026/1.732;
    const pass=(from,to,dx,dy)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,to.f);gl.viewport(0,0,to.w,to.h);gl.useProgram(this.pBlur.p);gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,from);gl.uniform1i(this.pBlur.u.s,0);gl.uniform2f(this.pBlur.u.d,dx/W,dy/H);
      gl.bindVertexArray(this.vQuad);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);};
    /* several small passes instead of one wide one: no stepping in the highlights */
    pass(src,tmp,sg,0);pass(tmp.t,this.T,0,sg);for(let i=0;i<2;i++){pass(this.T.t,tmp,sg,0);pass(tmp.t,this.T,0,sg);}
    const sw=fs*.05/1.732;pass(this.T.t,tmp2,sw,0);pass(tmp2.t,this.Wd,0,sw);for(let i=0;i<2;i++){pass(this.Wd.t,tmp2,sw,0);pass(tmp2.t,this.Wd,0,sw);}
    gl.deleteTexture(src);this.free(tmp);this.free(tmp2);
  }

  stamp(x,y,r,h=1.12){if(this.queue.length<MAX*4)this.queue.push(x,y,r*1.71,h);}
  drop(x,y,r,delay=0){if(this.drops.length<46)this.drops.push({x,y,r,r0:r,v:0,ph:rnd(0,9),w:delay,hold:0,lx:x,ly:y});this.wake();}
  /* squeeze sauce at a point; call every frame while pouring */
  pour(x,y,dt){
    const s=this.hs;
    if(this.px===undefined){this.px=x;this.py=y;
      for(let i=0;i<7;i++){const a=rnd(0,6.28),d=rnd(16,58)*s;this.stamp(x+Math.cos(a)*d,y+Math.sin(a)*d*.8,rnd(2.2,6.5)*s,1.15);}}
    const dx=x-this.px,dy=y-this.py,L=Math.hypot(dx,dy),n=Math.min(40,Math.max(1,Math.ceil(L/(5*s))));
    this.still=L<2?(this.still||0)+dt:0;
    const r=(L>1?Math.max(8,15-L*.10):15+Math.min(26,this.still*34))*s;
    for(let i=1;i<=n;i++)this.stamp(this.px+dx*i/n,this.py+dy*i/n,r*rnd(.92,1.06));
    this.px=x;this.py=y;this.acc=(this.acc||0)+dt*(this.still>.1?7:4.6);
    while(this.acc>1){this.acc--;this.drop(x+rnd(-.75,.75)*r,y+r*.3,rnd(4.5,13)*s,rnd(.1,.9));}
    this.wake();
  }
  stop(){this.px=undefined;this.still=0;}
  wake(){this.idle=0;if(!this.running&&this.visible&&!this.dead){this.running=true;this.last=performance.now();requestAnimationFrame(this.loop);}}
  setVisible(v){this.visible=v;if(v)this.wake();else this.running=false;}

  step(dt){
    this.t+=dt;const s=this.hs;
    if(this.o.drip&&this.edges.length&&this.fade>.6){this.nextDrip-=dt;if(this.nextDrip<0){this.nextDrip=rnd(.7,2.6);
      const big=Math.random()<.35;this.drop(this.edges[Math.random()*this.edges.length|0],this.box.base-3*s,(big?rnd(9,14):rnd(4.5,8))*s);}}
    for(let i=this.drops.length;i--;){const d=this.drops[i];
      if(d.w>0){d.w-=dt;this.stamp(d.x,d.y,d.r*(.8+.2*Math.max(0,1-d.w)));continue;}
      /* heavier drips run faster; everything sticks and slips a little */
      const slip=.42+.58*Math.pow(.5+.5*Math.sin(this.t*1.7+d.ph*3.1),1.5),tv=(26+d.r*d.r/s*1.15)*slip;
      d.v+=(tv-d.v)*Math.min(1,dt*3.2);
      const ny=d.y+d.v*dt,nx=d.x+Math.sin(ny*.021+d.ph)*d.v*dt*.045;
      d.y=ny;d.x=nx;d.r-=d.v*dt*.0135*(d.r0>9*s?1:.8);
      this.stamp(d.x,d.y,d.r,1.18);this.stamp(d.x,d.y-d.r*.9,d.r*.78);this.stamp(d.x,d.y-d.r*1.7,d.r*.58);this.stamp(d.x,d.y-d.r*2.5,Math.max(1.9*s,d.r*.44));
      if(d.r<2.4*s||d.y>this.H+40)this.drops.splice(i,1);
    }
    const gl=this.gl;gl.disable(gl.BLEND);
    /* relax */
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.b.f);gl.viewport(0,0,this.b.w,this.b.h);gl.useProgram(this.pRelax.p);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.a.t);gl.uniform1i(this.pRelax.u.s,0);
    gl.uniform2f(this.pRelax.u.px,1/this.a.w,1/this.a.h);/* left alone, sauce thins, breaks and slides off so the name reads clean again */
    this.rest=this.px!==undefined?0:(this.rest||0)+dt;const q=Math.min(1,Math.max(0,(this.rest-7)/5));
    gl.uniform1f(this.pRelax.u.k,dt*60*(1+q*1.4));gl.uniform1f(this.pRelax.u.cut,.512+q*.2);
    gl.bindVertexArray(this.vQuad);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    /* stamp */
    if(this.queue.length){
      gl.useProgram(this.pStamp.p);gl.uniform2f(this.pStamp.u.res,this.W,this.H);gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);gl.blendFunc(gl.ONE,gl.ONE);
      gl.bindVertexArray(this.vStamp);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);
      for(let o=0;o<this.queue.length;o+=MAX*4){const part=this.queue.slice(o,o+MAX*4);this.data.set(part);gl.bufferSubData(gl.ARRAY_BUFFER,0,this.data,0,part.length);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,part.length/4);}
      gl.blendEquation(gl.FUNC_ADD);gl.disable(gl.BLEND);this.queue.length=0;
    }
    const t=this.a;this.a=this.b;this.b=t;
  }
  draw(){
    const gl=this.gl,u=this.pDraw.u;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.c.width,this.c.height);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);if(this.fade<=.002)return;
    gl.useProgram(this.pDraw.p);gl.disable(gl.BLEND);
    [this.T.t,this.a.t,this.burgerTex,this.Wd.t].forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);});
    gl.uniform1i(u.uT,0);gl.uniform1i(u.uH,1);gl.uniform1i(u.uB,2);gl.uniform1i(u.uW,3);gl.uniform2f(u.res,this.W,this.H);gl.uniform1f(u.hs,this.hs);
    gl.uniform2f(u.org,this.org[0],this.org[1]);gl.uniform1f(u.zoom,this.zoom);gl.uniform1f(u.fade,this.fade);
    gl.uniform4f(u.bg,...this.burger);gl.uniform1f(u.bz,this.burgerRot);
    gl.bindVertexArray(this.vQuad);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  loop(now){
    if(!this.running)return;
    const raw=(now-this.last)/1000;this.last=now;const dt=Math.min(.034,Math.max(.001,raw));
    /* if the machine can't keep up, render fewer pixels rather than dropping frames */
    if(raw>.024&&raw<.2)this.slow++;else this.slow=Math.max(0,this.slow-.5);
    if(this.slow>24&&this.dprCap>.75){this.dprCap=Math.max(.75,this.dprCap*.75);this.slow=0;this.resize();}
    this.o.onFrame&&this.o.onFrame(dt,now);
    this.step(dt);this.draw();
    if(!this.shown){this.shown=true;this.o.onFirst&&this.o.onFirst();}
    this.idle=this.drops.length||this.px!==undefined?0:this.idle+dt;
    if(this.fade<=.002||(!this.o.drip&&this.idle>30)){this.running=false;return;}
    requestAnimationFrame(this.loop);
  }
}
window.Sauce=Sauce;
})();
