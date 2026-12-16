// Side cards: each comes up with the page, docks under the one above, and opens or closes by itself until the visitor decides.
(()=>{
// y: scroll. cards: [{anchor: page position where the card rides, h: height now}]. Returns distance from the stack's first slot.
const dock=(y,cards,first,gap)=>{let slot=first;return cards.map(c=>{const ride=c.anchor-y,top=Math.max(slot,ride),docked=ride<=slot;slot=top+c.h+gap;return{top,docked}})};
// open? the visitor's own click wins; otherwise open between two scroll positions
const isOpen=(y,c)=>c.user??(y>=c.from&&y<c.until);
if(typeof window==='undefined'){module.exports={dock,isOpen};return}

const stack=document.querySelector('.stack');if(!stack)return;
const cards=[...stack.querySelectorAll('.card')].map(el=>({el,head:el.querySelector('.card-head'),body:el.querySelector('.card-body'),user:undefined,open:null,k:0,h:0,anchor:-1e9,from:-1e9,until:1e9}));
let on=false,first=0,gap=4,y0=0,was=[];
LL.css('.stack>.card{transition:none!important;will-change:transform}');
const paint=c=>{c.el.classList.toggle('is-open',c.open);c.head.setAttribute('aria-expanded',c.open)};
LL.on('resize',()=>{
 on=getComputedStyle(stack).display!=='none';if(!on||!cards.length)return;
 cards.forEach(c=>{c.shut=c.head.offsetHeight;c.full=c.shut+c.body.offsetHeight});
 first=stack.getBoundingClientRect().top+cards[0].el.offsetTop;gap=cards[1]?cards[1].el.offsetTop-cards[0].el.offsetTop-cards[0].el.offsetHeight:4;
 const row=document.querySelector('.row'),serv=LL.sec('services').top,tools=LL.sec('tools').top,cult=LL.sec('culture').top,foot=LL.sec('contact').top,[a,b,c]=cards;
 a.until=(row?LL.offset(row):serv)-first-a.full; // before it would cover the pictures
 if(b){const lists=document.querySelector('.cols');b.anchor=serv;b.until=(lists?LL.offset(lists):tools)-first-a.shut-gap-b.full}
 if(c){c.anchor=cult;c.until=foot-LL.vh/2}
});
cards.forEach(c=>c.head.addEventListener('click',()=>{c.user=!c.open;LL.emit('card',c.el)}));
LL.tick((t,dt)=>{
 if(!on)return;const{y,vh}=LL;
 for(const c of cards){
  const open=isOpen(y,c);if(open!==c.open){const jump=c.open===null||LL.reduced;c.open=open;paint(c);if(jump)c.k=open?1:0}
  const to=open?1:0;if(c.k!==to){c.k+=(to-c.k)*(1-Math.exp(-dt*13));if(Math.abs(to-c.k)<.003)c.k=to}
  const h=c.shut+(c.full-c.shut)*c.k;if(h!==c.h){c.h=h;c.el.style.height=h+'px'}
 }
 let flow=first;
 dock(y,cards,first,gap).forEach(({top,docked},i)=>{
  if(docked&&!was[i]&&y>y0&&cards[i-1]?.user)cards[i-1].user=undefined; // it just docked: the one above closes
  was[i]=docked;
  const c=cards[i],off=top>vh,dy=Math.round((Math.min(top,vh+20)-flow)*100)/100;flow+=c.h+gap; // waiting cards park just under the window
  if(off!==c.off){c.off=off;c.el.inert=off}
  if(dy!==c.dy){c.dy=dy;c.el.style.transform=dy?`translate3d(0,${dy}px,0)`:''}
 });
 y0=y;
});
})();
