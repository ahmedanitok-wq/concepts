// Opening: percent, the lamp in 40px pixels, then squares in the dither order cover the black and the page starts.
(()=>{
const box=document.getElementById('loader'),pct=document.getElementById('loader-pct'),film=document.getElementById('film');
if(!box)return;
const done=()=>{box.remove();try{sessionStorage.llSeen=1}catch{}LL.emit('ready')};
let seen;try{seen=sessionStorage.llSeen}catch{}
if(LL.reduced||seen||!pct){done();return}

const cv=box.appendChild(document.createElement('canvas')),c=cv.getContext('2d'),LAMP=[];
[...LL.LAMP].forEach((v,i)=>v==='#'&&LAMP.push([i%7,i/7|0]));
cv.style.cssText='position:absolute;inset:0;width:100%;height:100%';pct.style.cssText='position:relative;z-index:1';
const order=LAMP.map(()=>Math.random()),rand=[];for(let i=0;i<4096;i++)rand.push(Math.random());
let part=0,shown=0,t0=0,tEnd=0,fontsIn=0;
document.fonts?document.fonts.ready.then(()=>fontsIn=1):fontsIn=1;
const CREAM=[249,244,235],BG=[26,28,28],mix=k=>`rgb(${CREAM.map((v,i)=>Math.round(v+(BG[i]-v)*k))})`;
const fit=()=>{cv.width=innerWidth;cv.height=innerHeight};fit();addEventListener('resize',fit);

const stop=LL.tick((t,dt)=>{
 t0||=t;const W=cv.width,H=cv.height,big=40*LL.rem/16*(W<768?.7:1);
 if(!tEnd){
  // film: first frame is half of the job; a failed or slow file counts as done after 2.4s, so the page is open within about 4.5s
  const f=!film||film.error||film.networkState===3||film.readyState>=3?1:film.readyState>=2?.8:film.readyState/4;
  part=t-t0>2400?1:.35*fontsIn+.65*f;
  shown=Math.min(part,shown+dt*1.7);pct.textContent=Math.round(shown*100)+'%';
  const b=Math.max(1,Math.round(2*LL.rem/16)); // small lamp blinking beside the percent
  c.fillStyle='#000';c.fillRect(0,0,W,H);c.fillStyle=mix(0);if((t-t0)%500<320)LAMP.forEach(([x,y])=>c.fillRect(Math.round(W/2)-16*b+x*b,Math.round(H/2)-4*b+y*b,b,b));
  if(shown>=1)tEnd=t+140;
  return;
 }
 const s=(t-tEnd)/1000;if(s<0)return;
 // the lamp builds in .35s, holds, then the spread takes .9s
 const u=Math.max(0,Math.min(1,(s-.58)/.9)),px=Math.max(1,Math.round(big+(16*LL.rem/16-big)*Math.min(1,u*1.5)));
 pct.style.opacity=s<.1?.4:0;
 c.fillStyle='#000';c.fillRect(0,0,W,H);c.fillStyle=mix(Math.min(1,Math.pow(u,.55)*1.05));
 const x0=Math.round(W/2-3.5*px),y0=Math.round(H/2-3.5*px);
 LAMP.forEach(([x,y],i)=>{if(order[i]<=s/.35)c.fillRect(x0+x*px,y0+y*px,px,px)});
 if(u>0){
  const i0=-Math.ceil(x0/px),j0=-Math.ceil(y0/px),i1=Math.ceil((W-x0)/px),j1=Math.ceil((H-y0)/px),film4=LL.ORDER.film;
  for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
   const n=rand[((i>>2)*37+(j>>2)*101)&4095]*.3;
   if(film4[(j&3)*4+(i&3)]<LL.level(u*1.32-n))c.fillRect(x0+i*px,y0+j*px,px,px);
  }
 }
 if(u>=1){stop();removeEventListener('resize',fit);done()}
});
})();
