// Words rise from behind a mask, line after line. A text is only cut up while it moves: before and after, the page holds the normal text.
(()=>{
if(LL.reduced||!('IntersectionObserver'in window))return;
LL.css(`.to-rise,.to-type{opacity:0}.rising{white-space:nowrap}.w{display:inline-block;text-indent:0;clip-path:inset(-.12em -.2em)}
.w>span{display:inline-block;transform-origin:50% 100%;transform:translate3d(0,1.2em,0) scale(.9);opacity:0}
.is-up .w>span{transform:none;opacity:1;transition:transform .9s cubic-bezier(.2,.8,.2,1) var(--d),opacity .5s linear var(--d)}`);
const rise=el=>{
 const walk=document.createTreeWalker(el,4),nodes=[],range=document.createRange();while(walk.nextNode())if(walk.currentNode.data.trim())nodes.push(walk.currentNode);
 let line=-1,last=-1e9,n=0,max=0;const gap=parseFloat(getComputedStyle(el).fontSize)/2;
 const cuts=nodes.map(node=>{ // read first: which line is every word on?
  let at=0;return node.data.split(/(\s+|(?<=\w-)(?=\w))/).filter(Boolean).map(text=>{
   const word=/\S/.test(text);range.setStart(node,at);range.setEnd(node,at+=text.length);if(!word)return{text};
   const top=range.getBoundingClientRect().top,fresh=top-last>gap;if(fresh){line++;last=top;n=0}
   const d=Math.min(.6,line*.085)+n++*.018;max=Math.max(max,d);return{text,word,fresh,d};
  });
 });
 const swaps=nodes.map((node,i)=>{
  const bits=cuts[i],kids=[];
  bits.forEach((b,j)=>{
   if(!b.word){kids.push(bits[j+1]?.fresh?document.createElement('br'):document.createTextNode(b.text));return} // keep the measured line breaks
   if(b.fresh&&bits[j-1]?.word)kids.push(document.createElement('br'));
   const a=document.createElement('span'),s=document.createElement('span');a.className='w';s.textContent=b.text;s.style.setProperty('--d',b.d+'s');a.append(s);kids.push(a);
  });
  // shortcut: a line that wraps between two text nodes without a <br> is not locked; none on this page
  node.replaceWith(...kids);return()=>{kids[0].before(node);kids.forEach(k=>k.remove())};
 });
 el.classList.add('rising');el.classList.remove('to-rise');
 requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('is-up')));
 setTimeout(()=>{swaps.forEach(f=>f());el.classList.remove('rising','is-up')},max*1000+1000);
};
const io=new IntersectionObserver(es=>es.forEach(({isIntersecting,target:el})=>{
 if(!isIntersecting)return;io.unobserve(el);
 if(el.matches('[data-rise]'))rise(el);else{el.classList.remove('to-type');LL.type(el)}
}),{root:document.getElementById('scroller'),rootMargin:'0px 0px -12% 0px'});
const all=document.querySelectorAll('[data-rise],[data-type]');
all.forEach(el=>el.classList.add(el.matches('[data-rise]')?'to-rise':'to-type'));
LL.on('ready',()=>all.forEach(el=>io.observe(el)));
})();
