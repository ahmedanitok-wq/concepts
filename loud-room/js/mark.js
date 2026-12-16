// The pixel mark in the bar (one shape per section, changes pixel by pixel) and the joke beside it.
(()=>{
const cv=document.getElementById('mark'),joke=document.getElementById('joke');
const M={lamp:LL.LAMP,
 steps:'#......###....###....#####..#####..##############',
 smile:'........#...#..#...#........#.....#.#...#...###..',
 plug:'..#.#....#.#..##############.#####....#......#...',
 heart:'........##.##.##############.#####...###.....#...',
 bang:'..###....###....###....###...........###....###..'}; // 7x7
for(const k in M)M[k]=[...M[k]].map(v=>v==='#');
LL.MARKS=Object.values(M);
let on=null;
const draw=()=>{
 if(!on)return;const d=devicePixelRatio||1,u=LL.rem/16*d,px=Math.max(1,Math.round(4*u)),size=Math.round(36*u),c=cv.getContext('2d');
 if(cv.width!==size){cv.width=cv.height=size}
 c.clearRect(0,0,size,size);c.fillStyle='#F9F4EB';const o=Math.round(4*u);
 on.forEach((v,i)=>v&&c.fillRect(o+i%7*px,o+(i/7|0)*px,px,px));
};
LL.on('section',id=>{
 const el=LL.sec(id).el;if(!el)return;
 if(joke&&el.dataset.joke&&joke.dataset.now!==id){joke.dataset.now=id;if(joke.textContent.trim()!==el.dataset.joke)LL.type(joke,el.dataset.joke)}
 const next=M[el.dataset.mark];if(!cv||!next)return;
 if(!on||LL.reduced){on=next.slice();draw();return}
 const todo=on.map((v,i)=>i).filter(i=>on[i]!==next[i]).sort(()=>Math.random()-.5),per=420/Math.max(1,todo.length),job=cv._job={};let t0=0,n=0;
 const stop=LL.tick(t=>{
  if(cv._job!==job){stop();return}
  t0||=t;const want=Math.min(todo.length,Math.ceil((t-t0)/per));if(want===n)return;
  while(n<want){const i=todo[n++];on[i]=next[i]}draw();if(n>=todo.length){stop();cv._job=null}
 });
});
LL.on('resize',draw);
// Hero: the three dots of light under the lamp go on and off, one after another
let step=-1;
if(!LL.reduced)LL.tick(t=>{
 const k=Math.floor(t/650)%6;if(k===step||LL.section!=='hero'||!on||cv._job)return;step=k;
 [43,45,47].forEach((p,i)=>on[p]=(k-i+6)%6<3);draw();
});
})();
