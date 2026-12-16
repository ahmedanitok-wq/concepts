// Shared pieces: events, the one animation loop, smooth scroll, label typing, dither order.
(()=>{
// Which of the 16 dots of a 4x4 cell lights at which step (row by row). film: the hero film leaving; tint: the dim photo.
const ORDER={film:[12,0,10,1, 9,5,13,2, 4,14,8,11, 3,6,15,7],tint:[14,9,5,10, 4,12,1,13, 0,8,6,11, 7,3,15,2]};
// 0..1 -> how many of the 16 dots are lit
const level=v=>Math.max(0,Math.min(16,Math.floor(v*17)));
if(typeof window==='undefined'){module.exports={ORDER,level};return}

const doc=document,html=doc.documentElement,scroller=doc.getElementById('scroller'),content=doc.getElementById('content');
const mq=q=>matchMedia(q).matches,handlers={},ticks=new Set();
const LL=window.LL={ORDER,level,LAMP:'...#......#.....###...#####.#######........#.#.#.',y:0,vh:innerHeight,vw:innerWidth,rem:16,sections:[],section:null,isReady:false,
 reduced:mq('(prefers-reduced-motion:reduce)'),fine:mq('(hover:hover) and (pointer:fine)'),
 on(n,f){(handlers[n]||=[]).push(f);if(n==='ready'&&LL.isReady)f()},
 emit(n,d){if(n==='ready'){if(LL.isReady)return;LL.isReady=true;html.classList.add('ready')}(handlers[n]||[]).forEach(f=>{try{f(d)}catch(e){console.error(e)}})},
 tick(f){ticks.add(f);return()=>ticks.delete(f)},
 css(t){doc.head.insertAdjacentHTML('beforeend',`<style>${t}</style>`)}
};

if(scroller)try{ // storage can be blocked
 if(performance.getEntriesByType('navigation')[0]?.type==='back_forward')scroller.scrollTop=+sessionStorage.loudY||0;
 addEventListener('pagehide',()=>{try{sessionStorage.loudY=Math.round(scroller.scrollTop)}catch{}});
}catch{}
const lenis=!LL.reduced&&scroller&&window.Lenis?new Lenis({wrapper:scroller,content,lerp:.1}):null;
LL.scrollTo=target=>{
 const el=typeof target==='string'?doc.querySelector(target):target;if(el==null)return;
 if(lenis)lenis.scrollTo(el,{duration:1.3,easing:t=>1-Math.pow(1-t,4),force:true});
 else if(typeof el==='number')scroller.scrollTop=el;else el.scrollIntoView();
 if(el.focus){if(!el.matches('a,button,input,[tabindex]'))el.tabIndex=-1;el.focus({preventScroll:true})}
};
doc.addEventListener('click',e=>{
 const a=!e.defaultPrevented&&!e.metaKey&&!e.ctrlKey&&e.target.closest?.('a[href^="#"]'),t=a&&a.hash&&doc.getElementById(a.hash.slice(1));
 if(t){e.preventDefault();LL.scrollTo(t)}
});
// The page scrolls inside #scroller: hand it the first scroll key, without stealing Tab from the bar.
addEventListener('keydown',e=>{if(doc.activeElement===doc.body&&/^( |Page|Arrow(Up|Down)|Home|End)/.test(e.key))scroller.focus({preventScroll:true})},true);

// Type a text node on, left to right, with a few noise characters running ahead. Mono labels keep their width.
const NOISE='_#0*@%/+=',SP='\u00a0';
const typeNode=(node,text)=>{
 const job=node._type={},n=text.length,dur=Math.min(700,220+n*18),t0=performance.now();let last=null,drawn=-1;
 const stop=LL.tick(t=>{
  if(node._type!==job||(last!==null&&node.data!==last)){stop();return} // retyped, or somebody else wrote to it
  const p=(t-t0)/dur;if(p>=1){node.data=text;stop();return}
  const f=Math.floor(p*22);if(f===drawn)return;drawn=f;
  const done=Math.floor(Math.max(0,p*1.35-.35)*n),head=Math.ceil(Math.min(1,p*1.6)*n);let s=text.slice(0,done);
  for(let i=done;i<n;i++)s+=text[i]===' '?' ':i<head?NOISE[Math.random()*NOISE.length|0]:SP;
  node.data=last=s;
 });
};
const texts=el=>{const w=doc.createTreeWalker(el,4),a=[];while(w.nextNode())if(w.currentNode.data.trim())a.push(w.currentNode);return a};
LL.type=(el,text)=>{
 if(!el)return;
 if(text===undefined){if(!LL.reduced)texts(el).forEach(n=>typeNode(n,n.data));return}
 const n=texts(el)[0]||el.appendChild(doc.createTextNode(''));
 if(LL.reduced){n._type=null;n.data=text}else typeNode(n,text);
};

const measure=()=>{
 LL.vw=innerWidth;LL.vh=innerHeight;LL.rem=parseFloat(getComputedStyle(html).fontSize);
 const top=scroller.getBoundingClientRect().top-scroller.scrollTop;
 LL.sections=[...doc.querySelectorAll('[data-section]')].map(el=>{const r=el.getBoundingClientRect();return{id:el.dataset.section,el,top:r.top-top,height:r.height}});
 slow.forEach(s=>{const f=s.el.parentElement.getBoundingClientRect();s.top=f.top-top;s.frame=f.height;s.travel=Math.max(0,s.el.offsetHeight-f.height)});
 LL.emit('resize');dirty=true;
};
LL.sec=id=>LL.sections.find(s=>s.id===id)||{top:1e9,height:0};
LL.offset=el=>el.getBoundingClientRect().top-scroller.getBoundingClientRect().top+scroller.scrollTop;
const slow=LL.reduced?[]:[...doc.querySelectorAll('[data-slow]')].map(el=>({el}));
let dirty=true,last=0,queued=0;
const loop=t=>{
 requestAnimationFrame(loop);
 if(queued){queued=0;measure()}
 const dt=Math.min(.05,(t-last)/1000);last=t;
 if(lenis){lenis.raf(t);const y=lenis.scroll;if(y!==LL.y){LL.y=y;dirty=true}}
 if(dirty){
  dirty=false;const{y,vh}=LL;
  let cur=LL.sections[0];for(const s of LL.sections)if(y+vh*.5>=s.top)cur=s;
  if(cur&&cur.id!==LL.section)LL.emit('section',LL.section=cur.id);
  for(const s of slow){const p=(y+vh-s.top)/(vh+s.frame);if(p>-.1&&p<1.1)s.el.style.transform=`translate3d(0,${-s.travel*(1-Math.max(0,Math.min(1,p)))}px,0)`}
  LL.emit('scroll',{y,vh});
 }
 for(const f of ticks){try{f(t,dt)}catch(e){ticks.delete(f);console.error(e)}}
};
if(scroller){
 if(!lenis)scroller.addEventListener('scroll',()=>{LL.y=scroller.scrollTop;dirty=true},{passive:true});
 new ResizeObserver(()=>{queued=1}).observe(content);addEventListener('resize',()=>{queued=1});
 doc.fonts?.ready.then(()=>{queued=1});
 LL.y=scroller.scrollTop;requestAnimationFrame(t=>{last=t;measure();loop(t)});
}
setTimeout(()=>LL.emit('ready'),6500); // the page must open even if the loader script is missing
})();
