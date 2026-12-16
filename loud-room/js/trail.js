// Dots that light along the pointer and die in half a second, and the small tag beside the pointer.
(()=>{
const tip=document.getElementById('tip'),cv=document.getElementById('trail');
if(!LL.fine){cv?.remove();return}
let mx=-1,my=-1,px=-1,py=-1,moved=false;
addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;mx=e.clientX;my=e.clientY;moved=true},{passive:true});

if(tip){
 LL.css('#tip{transition:none;will-change:transform}');
 let cur=null;
 document.addEventListener('pointerover',e=>{
  const el=e.pointerType!=='touch'&&e.target.closest?.('[data-tip]')||null;if(el===cur)return;cur=el;
  tip.style.opacity=el?1:0;if(el){LL.type(tip,el.dataset.tip);moved=true}
 });
 document.documentElement.addEventListener('pointerleave',()=>{cur=null;tip.style.opacity=0});
 LL.tick(()=>{if(cur&&moved)tip.style.transform=`translate3d(${Math.min(mx,LL.vw-150)}px,calc(${my}px - 100%),0)`});
}

if(cv&&!LL.reduced){
 // One canvas pixel per dot, scaled up without smoothing: crisp on every screen.
 const c=cv.getContext('2d'),order=LL.ORDER.film;let W=0,H=0,dot=2,cols=0,rows=0,heat=new Float32Array(0),img;
 cv.style.zIndex=1; // over the film, under the text
 const fit=()=>{const d=devicePixelRatio||1;dot=Math.max(1,Math.round(2*LL.rem/16*d))/d;
  cols=Math.ceil(LL.vw/dot/4);rows=Math.ceil(LL.vh/dot/4);W=cols*4;H=rows*4;cv.width=W;cv.height=H;heat=new Float32Array(cols*rows);img=c.createImageData(W,H);
  cv.style.cssText+=`;width:${W*dot}px;height:${H*dot}px;right:auto;bottom:auto;image-rendering:pixelated`;new Uint32Array(img.data.buffer).fill(0xffffff)};
 LL.on('resize',fit);
 let box=null;
 const stamp=(x0,y0,x1,y1)=>{ // heat along the stroke, in cells
  const R=6.5,dx=x1-x0,dy=y1-y0,len=dx*dx+dy*dy||1,speed=Math.min(1,Math.sqrt(len)/5);
  const ax=Math.max(0,Math.floor(Math.min(x0,x1)-R)),bx=Math.min(cols-1,Math.ceil(Math.max(x0,x1)+R)),ay=Math.max(0,Math.floor(Math.min(y0,y1)-R)),by=Math.min(rows-1,Math.ceil(Math.max(y0,y1)+R));
  for(let j=ay;j<=by;j++)for(let i=ax;i<=bx;i++){
   const k=Math.max(0,Math.min(1,((i-x0)*dx+(j-y0)*dy)/len)),a=i-x0-k*dx,b=j-y0-k*dy,r=Math.sqrt(a*a+b*b)/R;
   if(r<1){const h=(1-r)*(.3+.42*speed),n=j*cols+i;if(h>heat[n])heat[n]=h}
  }
  box=box?[Math.min(box[0],ax),Math.min(box[1],ay),Math.max(box[2],bx),Math.max(box[3],by)]:[ax,ay,bx,by];
 };
 LL.tick((t,dt)=>{
  const cell=dot*4;
  if(moved&&cols){if(px>=0&&Math.hypot(mx-px,my-py)<LL.vw*.5)stamp(px/cell-.5,py/cell-.5,mx/cell-.5,my/cell-.5);px=mx;py=my}
  moved=false;if(!box)return;
  const [ax,ay,bx,by]=box,data=img.data;let x0=1e9,y0=1e9,x1=-1,y1=-1;
  for(let j=ay;j<=by;j++)for(let i=ax;i<=bx;i++){
   const n=j*cols+i,h=heat[n],lit=h>0?LL.level(h):0;
   for(let k=0;k<16;k++)data[((j*4+(k>>2))*W+i*4+(k&3))*4+3]=order[k]<lit?255:0;
   if(h>0){heat[n]=h-dt*1.35;x0=Math.min(x0,i);x1=Math.max(x1,i);y0=Math.min(y0,j);y1=Math.max(y1,j)} // still lit: look again next frame
  }
  c.putImageData(img,0,0,ax*4,ay*4,(bx-ax+1)*4,(by-ay+1)*4);
  box=x1<0?null:[x0,y0,x1,y1];
 });
}
})();
