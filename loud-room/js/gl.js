// The film (plain <video>) and, over it, one small canvas where every pixel is one dot.
// Hero: the canvas paints page colour over the film dot by dot, so the film seems to break up. Services: it draws the dim photo in dots.
(()=>{
const cv=document.getElementById('gl'),film=document.getElementById('film'),wrap=film?.closest('.film');
if(!cv||!film||!wrap)return;
const TALL=1.08,LAG=LL.reduced?0:.72,GW=48,GH=30,PUSH=90; // film taller than the window, how far it moves, push grid, strongest push in px
LL.css(`.film{height:${TALL*100}%;bottom:auto;will-change:transform}.film.no-gl{-webkit-mask-image:linear-gradient(#000 calc(var(--e) - 30vh),transparent var(--e));mask-image:linear-gradient(#000 calc(var(--e) - 30vh),transparent var(--e))}`);

/* Film: plays only while it can be seen. If the visitor paused it, it stays paused. */
let held=false,gone=null,frame=0;
const hold=()=>{
 const want=!gone&&!document.hidden;
 if(!want&&!film.paused){held=true;film.pause()}else if(want&&held){held=false;film.play().catch(()=>{})}
};
if(LL.reduced){film.autoplay=false;film.pause()}else film.play().catch(()=>{});
document.addEventListener('visibilitychange',hold);
const next=()=>{frame++;film.requestVideoFrameCallback(next)};
film.requestVideoFrameCallback?film.requestVideoFrameCallback(next):film.addEventListener('timeupdate',()=>frame++);

const VERT='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAG=`precision highp float;
uniform vec2 res;uniform sampler2D rank,pic,push;uniform float photo,edge,top,bottom,intro,flat_;uniform vec2 cover,move,win;
const vec3 BG=vec3(26.,28.,28.)/255.,DOT=vec3(70.)/255.;const float BAND=.33;
float luma(vec2 u){return dot(texture2D(pic,clamp(u,0.,1.)).rgb,vec3(.299,.587,.114));}
float lev(float v){return clamp(floor(v*17.),0.,16.);}
void main(){
 vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),c=(floor(p/4.)*4.+2.)/res;
 vec4 r=floor(texture2D(rank,(mod(floor(p),4.)+.5)/4.)*255./16.+.5);
 if(photo<.5){
  vec2 u=vec2(c.x,(c.y+move.y)/${TALL});float l=flat_>.5?.4+.25*sin(c.x*9.+2.*sin(c.x*23.)):luma((u-.5)*cover+.5);
  float v=min((edge-c.y)*(2.+6.5*l),(intro-.3)/.7*2.-1.+l);
  if(r.r<lev(v)){gl_FragColor=vec4(0.);return;}
  float g=flat_>.5?0.:l*.4*min(1.,intro*4.);
  gl_FragColor=vec4(intro<1.&&r.g<lev(g)?DOT:BG,1.);
 }else{
  vec2 q=c+move-(texture2D(push,c).rg*255.-128.)/127.*${PUSH}./win;
  float l=luma((q-.5)*cover+.5),v=.02+sqrt(l)*.36+min(0.,min((c.y-top)/BAND,(bottom-c.y)/BAND));
  gl_FragColor=r.g<lev(v)?vec4(DOT,1.):vec4(0.);
 }
}`;
let gl,U,tex,flat=0,photoSize=null,key='',cols=0,rows=0,upload=-1;
const pushData=new Uint8Array(GW*GH*4).fill(128);
const makeTex=(unit,filter)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
 for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,filter],[gl.TEXTURE_MAG_FILTER,filter],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]))};
const start=()=>{
 gl=cv.getContext('webgl',{alpha:true,antialias:false,depth:false,premultipliedAlpha:true,powerPreference:'low-power'});if(!gl)return false;
 const prog=gl.createProgram();
 for(const[type,src]of[[gl.VERTEX_SHADER,VERT],[gl.FRAGMENT_SHADER,FRAG]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost()){console.error(gl.getShaderInfoLog(s));return false}gl.attachShader(prog,s)}
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))return false;gl.useProgram(prog);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const a0=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(a0);gl.vertexAttribPointer(a0,2,gl.FLOAT,false,0,0);
 U={};for(const n of['res','rank','pic','push','photo','edge','top','bottom','intro','flat_','cover','move','win'])U[n]=gl.getUniformLocation(prog,n);
 makeTex(0,gl.NEAREST);makeTex(1,gl.LINEAR);makeTex(2,gl.LINEAR);makeTex(3,gl.LINEAR); // dot order, film, photo, push
 const{film:a,tint:b}=LL.ORDER;gl.activeTexture(gl.TEXTURE0);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,4,4,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(a.flatMap((v,i)=>[v*16,b[i]*16,0,255])));
 gl.uniform1i(U.rank,0);gl.uniform1i(U.push,3);upload=-1;key='';
 if(window.LL_DITHER){const im=new Image;im.onload=()=>{gl.activeTexture(gl.TEXTURE2);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);photoSize=[im.width,im.height];key=''};im.src=window.LL_DITHER}
 return true;
};
const plain=on=>{wrap.classList.toggle('no-gl',on);cv.style.visibility=on?'hidden':''};
let ok=start();if(!ok)plain(true);
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false;plain(true)});
cv.addEventListener('webglcontextrestored',()=>{ok=start();plain(!ok);size()});

const size=()=>{
 const d=devicePixelRatio||1,dot=Math.max(1,Math.round(2*LL.rem/16*d))/d; // a whole number of screen pixels, about 2px at 1440
 cols=Math.ceil(LL.vw/dot);rows=Math.ceil(LL.vh/dot);cv.width=cols;cv.height=rows;
 cv.style.cssText+=`;width:${cols*dot}px;height:${rows*dot}px;right:auto;bottom:auto;image-rendering:pixelated`;
 if(ok)gl.viewport(0,0,cols,rows);key='';
};
LL.on('resize',size);

/* Photo: a net of springs that the pointer drags along, plus a slow pan. */
const net=new Float32Array(GW*GH*4);let mx=0,my=0,lx=null,ly=null,vx=0,vy=0,panX=0,panY=0,alive=false,acc=0;
addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;if(lx===null){lx=mx;ly=my}},{passive:true});
const spring=dt=>{
 acc=Math.min(.05,acc+dt);const R=160*LL.rem/16,sx=LL.vw/(GW-1),sy=LL.vh/(GH-1);
 while(acc>=1/60){
  acc-=1/60;vx=lx===null?0:mx-lx;vy=lx===null?0:my-ly;lx&&=mx;ly=my;
  const sp=Math.min(60,Math.hypot(vx,vy)),hit=sp>.5;if(!hit&&!alive)continue;
  const k=sp/(Math.hypot(vx,vy)||1);let most=0;
  for(let j=0,n=0;j<GH;j++)for(let i=0;i<GW;i++,n+=4){
   let ax=-net[n]*.045,ay=-net[n+1]*.045;
   if(hit){const dx=(i*sx-mx)/R,dy=(j*sy-my)/R,d=dx*dx+dy*dy;if(d<1){const f=(1-d)*(1-d)*.16,turn=(vx*dy-vy*dx)*k*.9;ax+=(vx*k+turn*-dy)*f;ay+=(vy*k+turn*dx)*f}}
   net[n+2]=(net[n+2]+ax)*.9;net[n+3]=(net[n+3]+ay)*.9;net[n]+=net[n+2];net[n+1]+=net[n+3];
   most=Math.max(most,Math.abs(net[n]),Math.abs(net[n+1]));
   pushData[n]=128+Math.max(-127,Math.min(127,net[n]/PUSH*127));pushData[n+1]=128+Math.max(-127,Math.min(127,net[n+1]/PUSH*127));
  }
  alive=most>.4;if(!alive){net.fill(0);pushData.fill(128)}
 }
};

const cover=(w,h,W,H,zoom)=>{const s=Math.max(W/w,H/h)*zoom;return[W/(w*s),H/(h*s)]};
const heroEl=document.getElementById('hero'),facts=document.querySelector('.hero-facts');let wash=1,factsOn=1;
let introAt=0,intro=LL.reduced?1:0;LL.on('ready',()=>introAt=performance.now());
LL.tick((t,dt)=>{
 const{y,vh,vw}=LL,hero=LL.sec('hero'),serv=LL.sec('services'),p=y/(hero.height||vh),edge=1.555-1.67*p; // lowest line with any film left, in window heights (measured on the reference)
 const out=edge<=0;if(out!==gone){gone=out;wrap.style.visibility=out?'hidden':'';hold()}
 if(facts){const o=Math.max(0,Math.min(1,Math.round((1-y/200)*50)/50));if(o!==factsOn){factsOn=o;facts.style.opacity=o;facts.style.visibility=o?'':'hidden'}}
 const w=Math.round(Math.max(.74,1-p)*50)/50;if(w!==wash){wash=w;heroEl.style.setProperty('--scrim',w)}
 const shift=LAG*p*p;
 if(!out){wrap.style.transform=`translate3d(0,${-shift*vh}px,0)`;if(!ok)wrap.style.setProperty('--e',edge*vh+shift*vh+'px')}
 if(!ok)return;
 if(introAt&&intro<1)intro=Math.min(1,(t-introAt)/1300);
 const top=(serv.top-y)/vh,bottom=(serv.top+serv.height-y)/vh,showPhoto=photoSize&&out&&top<1&&bottom>0;
 const broken=!out&&(edge<1.5||intro<1); // any dot missing anywhere
 let k='off';
 if(broken)k='f'+y+'|'+frame+'|'+intro;
 else if(showPhoto){
  if(!LL.reduced){spring(dt);const e=1-Math.exp(-dt*2.5),tx=lx===null?0:(mx/vw-.5)*.05,ty=lx===null?0:(my/vh-.5)*.04;panX+=(tx-panX)*e;panY+=(ty-panY)*e}
  k='p'+(top>.2||bottom<1.1?y:'')+'|'+(alive?t:'')+'|'+(panX*vw/2).toFixed(0)+'|'+(panY*vh/2).toFixed(0);
 }
 if(k===key)return;key=k;
 if(k==='off'){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);return}
 gl.uniform2f(U.res,cols,rows);gl.uniform1f(U.photo,broken?0:1);
 if(broken){
  gl.activeTexture(gl.TEXTURE1);gl.uniform1i(U.pic,1);
  if(upload!==frame&&film.readyState>=2&&!flat){try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,film);upload=frame}catch{flat=1}} // file:// may not read the film: use an even edge
  gl.uniform2fv(U.cover,cover(film.videoWidth||16,film.videoHeight||9,vw,vh*TALL,1));
  gl.uniform2f(U.move,0,shift);gl.uniform1f(U.edge,edge);gl.uniform1f(U.intro,intro);gl.uniform1f(U.flat_,flat||film.readyState<2?1:0);
 }else{
  gl.uniform1i(U.pic,2);gl.activeTexture(gl.TEXTURE3);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,GW,GH,0,gl.RGBA,gl.UNSIGNED_BYTE,pushData);
  gl.uniform2f(U.win,vw,vh);gl.uniform2fv(U.cover,cover(...photoSize,vw,vh,1.08));gl.uniform2f(U.move,panX,panY);
  gl.uniform1f(U.top,1.235-1.42*(1-top));gl.uniform1f(U.bottom,1.31-1.53*(1-bottom));
 }
 gl.drawArrays(gl.TRIANGLES,0,3);
});
})();
