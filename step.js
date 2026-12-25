(()=>{
// One flick = one hop. Every hop is its own short film clip: i+'f' plays stop i-1 -> i, i+'r' plays i -> i-1 at double speed.
const {A,STOP,IN,LB,INK,GROUPS}=DATA,N=STOP.length,FPS=60,BACK=22;
const $=s=>document.querySelector(s),root=document.documentElement;
if(!root.classList.contains('js'))return;   // reduced motion: plain stacked page
const S=[...document.querySelectorAll('.s')],NS=S.length,pan=$('.pan'),name=$('.name'),live=$('.sr'),shelf=$('.shelf'),bars=$('.bars'),mq=matchMedia('(max-aspect-ratio:23/20)');

GROUPS.forEach(([g,a,b])=>{
  const d=document.createElement('div'),l=document.createElement('span'),r=document.createElement('p');l.textContent=g;d.append(l,r);shelf.append(d);
  for(let i=a;i<b;i++){const x=document.createElement('button');x.type='button';x.title=LB[i];x.setAttribute('aria-label',LB[i]);x.style.setProperty('--i',i);x.onclick=()=>to(sec(i));r.append(x)}
  const x=document.createElement('button');x.type='button';x.innerHTML='<i></i><b></b>'+g;x.onclick=()=>to(sec(a));bars.append(x)});
const chips=[...shelf.querySelectorAll('button')],segs=[...bars.children];
const film=k=>S[k]&&S[k].dataset.film!==undefined?+S[k].dataset.film:-1,sec=f=>S.findIndex(s=>s.dataset.film!==undefined&&+s.dataset.film===f),plain=k=>film(k)<0;
const near=f=>{for(let k=0;k<NS;k++)if(film(k)>=f)return film(k);return N-1};   // film frame shown behind a plain section

let cur=0,shown=-1,act=null,moving=false,raf=0,fr=-1,fat=0,tok=0,wait=0,lite=!!(navigator.connection&&navigator.connection.saveData),held=false,kind='',clips=new Map();
const start=i=>i?STOP[i-1]:A;
// Clips slow down to a standstill over their last frames (src/ease.py, same maths). at(L,d,o): film frames covered after o clip frames; when(L,d,x): the reverse
const ease=(L,d)=>{const K=d>0?Math.min(54,L-L%2):40+L%2;return{K,h:d>0?L-K/2:(L-K)/2,m:d>0?1:2}};
const at=(L,d,o)=>{const{K,h,m}=ease(L,d);if(o<=h)return o*m;const u=Math.min(1,(o-h)/K);return m*(h+K*(u-u*u*u+u*u*u*u/2))};
const when=(L,d,x)=>{const{K,h}=ease(L,d);let a=0,b=h+K;for(let n=0;n<22;n++){const c=(a+b)/2;at(L,d,c)<x?a=c:b=c}return a/FPS};
const pace=(L,d,o)=>{const{K,h}=ease(L,d),u=Math.min(1,Math.max(0,(o-h)/K));return 1-u*u*(3-2*u)};
// film frame on screen now
const span=i=>STOP[i]-start(i),pos=()=>!act?A:act.still?STOP[act.i]:act.d>0?start(act.i)+at(span(act.i),1,act.v.currentTime*FPS):STOP[act.i]-at(span(act.i),-1,act.v.currentTime*FPS);
const rest=()=>act&&!moving?(act.d<0?act.i-1:act.i):-1;

function show(f,secIdx){const i=secIdx===undefined?sec(f):secIdx;if(i===shown)return;shown=i;S.forEach((s,k)=>{const on=k===i;
   if(on&&!s.classList.contains('on')){s.classList.add('pre');s.offsetWidth;s.classList.remove('pre')}
   s.classList.toggle('on',on);s.inert=!on});
  if(i>=0){const fi=plain(i)?-1:film(i),w=fi>=0&&INK[fi]==='w';shelf.classList.toggle('last',i===NS-1);name.style.color=w?'#fff':'#17130f';shelf.style.color=bars.style.color=fi>0&&w?'#fff':'#17130f';live.textContent=S[i].querySelector('h1,h2').textContent}
  if(i>=0&&plain(i))S[i].scrollTop=0}
function mark(){const cf=plain(cur)?near(film(cur-1)+1):film(cur);chips.forEach((b,k)=>b.setAttribute('aria-current',!plain(cur)&&k===cf));
  GROUPS.forEach(([,a,b],k)=>{segs[k].setAttribute('aria-current',cf>=a&&cf<b);segs[k].style.setProperty('--v',Math.min(1,Math.max(0,(cf-a+1)/(b-a))))});
  // picture box on whole screen pixels, so clip and still land on the very same spot
  const q=devicePixelRatio||1,px=x=>Math.round(x*q)/q,[w,h]=kind==='m'?[1080,1876]:[1920,1080],pw=pan.offsetWidth,ph=pan.offsetHeight,z=Math.max(pw/w,ph/h),fw=px(w*z+.5/q),fh=px(h*z+.5/q);
  for(const[k,x]of[['w',fw],['h',fh],['l',px((pw-fw)/2)],['t',px((ph-fh)*.22)]])pan.style.setProperty('--f'+k,x+'px');
  const sl=Math.max(0,innerHeight*16/9-innerWidth),e=Math.min(innerHeight*.1,sl);pan.style.transform=sl?`translateX(${px(cf%2?-e:e-sl)}px)`:'';
  pan.style.setProperty('--cx',kind==='m'?'50%':cf%2?'29%':'73%')}

// ---- clips, loaded one ahead ----
function clip(i,d){if(lite||i<0||i>=N||(d<0&&!i))return null;const k=i+(d>0?'f':'r');let v=clips.get(k);if(v)return v;
  v=document.createElement('video');v.muted=true;v.defaultMuted=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.disablePictureInPicture=true;v.disableRemotePlayback=true;
  v.src=`media/${kind}${k}.mp4`;clips.set(k,v);pan.append(v);v.load();return v}
function pic(i){const k='s'+i;let m=clips.get(k);if(!m){m=new Image();m.alt='';m.src=`media/${kind}${i}.webp`;clips.set(k,m);pan.append(m);if(m.decode)m.decode().catch(()=>{})}return m}
function drop(k,v){if(v.src&&v.pause){v.pause();v.removeAttribute('src');v.load()}v.remove();clips.delete(k)}
function shed(){[...clips].forEach(([k,v])=>{if(v.pause)drop(k,v)});pan.classList.add('lite')}
// iPhone said no to autoplay: show the stills only, and try again on the next tap
function refuse(){lite=held=true;shed();stay(cur,true)}
function warm(at){if(lite)return;const me=++wait;
  clips.forEach((v,k)=>{const i=parseInt(k.replace('s',''));if((i<at-1||i>at+2)&&v!==act.v)drop(k,v)});
  if(at<N-1)pic(at+1);if(at)pic(at-1);
  const q=[[at+1,1],[at,-1],[at+2,1]];
  (function next(){if(me!==wait||!q.length)return;const v=clip(...q.shift());if(!v||v.readyState>3)return next();
    let done=0;const go=()=>{if(!done){done=1;next()}};v.addEventListener('canplaythrough',go,{once:true});v.addEventListener('error',go,{once:true});setTimeout(go,6000)})()}

function stack(el,how){if(lite&&el.pause)el=pic(film(cur)<0?near(Math.max(0,film(cur-1))):film(cur));clips.forEach(v=>{if(v!==el)v.className=act&&v===act.v?'under':''});el.className=how?'up '+(how===true?'cut':how):'up'}
function stay(i,cut){++tok;moving=false;cancelAnimationFrame(raf);if(act&&act.v.pause&&cut!=='soft')act.v.pause();   // soft: the clip rolls out its last frames under the fade
  const m=pic(i),me=tok,go=()=>{if(me!==tok)return;stack(m,cut);act={i,d:1,still:true,v:m};show(i,plain(cur)&&film(cur-1)===i?cur:undefined);warm(i)};(m.decode?m.decode():Promise.resolve()).then(go,go)}
function play(i,d,t,cut){const v=clip(i,d),me=++tok;pic(cur);if(lite||!v||v.error)return stay(cur,true);
  cancelAnimationFrame(raf);if(act&&act.v!==v&&act.v.pause)act.v.pause();
  // start only with enough of the clip in hand; after a second without it, open the finished scene instead
  let set=false,seeking=false;const end=()=>v.buffered.length?v.buffered.end(v.buffered.length-1)/(v.duration||1e9):0;
  const late=setTimeout(()=>{if(me===tok&&!set){if(v.readyState>2&&end()>.6)go();else stay(cur,true)}},act?1000:6000);
  const ready=()=>{if(!set&&me===tok&&!seeking&&(v.readyState>3||end()>.6&&v.readyState>1))go()};
  const go=()=>{if(set||me!==tok)return;if(Math.abs(v.currentTime-t)>.03){seeking=true;v.pause();v.addEventListener('seeked',()=>{seeking=false;run()},{once:true});v.currentTime=t}else run()};
  const run=()=>{if(set||me!==tok)return;set=true;clearTimeout(late);stack(v,cut);act={i,d,v};moving=true;fr=-1;speed();tick();
    v.play().catch(e=>{if(e.name==='NotAllowedError')refuse();else if(e.name!=='AbortError'&&me===tok&&v.paused)stay(cur,true)})};
  ready();if(set||seeking)return;
  for(const e of['canplaythrough','canplay','progress'])v.addEventListener(e,ready);
  v.addEventListener('error',()=>me===tok&&!set&&stay(cur,true),{once:true});
  if(v.readyState<3)v.play().catch(e=>{if(e.name==='NotAllowedError'&&me===tok)refuse();else if(e.name!=='AbortError'&&me===tok&&!set&&v.paused)stay(cur,true)})}   // iPhone only loads a clip once it is asked to play
// a second flick while a clip runs: finish it at double speed, then go on
function speed(){if(!act||!act.v.play)return;const{i,d,v}=act,fc=plain(cur)?i:film(cur),on=d>0?fc>i:fc<i-1;
  const r=on?Math.min(4,Math.round((d>0?2:1)/Math.max(.2,pace(span(i),d,v.currentTime*FPS))*2)/2):1;if(v.playbackRate!==r)v.playbackRate=r}   // no slowing down when another jump is waiting
function tick(){if(!moving)return;const f=pos(),{i,d,v}=act,end=d>0?i:i-1,go=end!==cur;speed();
  show(!go&&(d>0?f>=IN[i]:f<=STOP[i-1]+BACK)?film(cur):-1);
  if(v.ended||Math.abs(f-STOP[end])<=(go?1.5:.25)&&v.currentTime>.1){if(!go)return stay(cur,'soft');moving=false;return route()}   // settled: fade to the sharp still
  // network ran dry mid jump: cut to the finished scene instead of freezing
  const n=performance.now();if(f!==fr||document.hidden){fr=f;fat=n}else if(n-fat>900){if(v.paused&&v.currentTime<.05)return refuse();return stay(cur,true)}
  raf=requestAnimationFrame(tick)}
function hold(f){++tok;moving=false;cancelAnimationFrame(raf);if(act&&act.v.pause)act.v.pause();
  const m=pic(f),me=tok,go=()=>{if(me!==tok)return;stack(m,true);act={i:f,d:1,still:true,v:m};show(-1,cur);warm(f)};(m.decode?m.decode():Promise.resolve()).then(go,go)}
function route(){if(plain(cur))return hold(near(Math.max(0,film(cur-1))));
  if(act&&act.still&&shown>=0&&plain(shown)){const f=film(cur);if(act.i===f)return stay(f,true)}
  const at=rest();
  if(at>=0){const c=film(cur);if(c===at)return show(at);
    if(c===at+1)return play(c,1,0);
    if(c===at-1)return play(at,-1,0);
    return jump()}
  if(!act)return jump();
  const{i,d}=act,end=d>0?i:i-1,from=d>0?i-1:i,f=pos();
  const c=film(cur);if(c===end||c===end+d)return speed();                         // keep going
  if(c===from&&clips.has(i+(d>0?'r':'f'))){                       // changed their mind: turn round on the spot
    return play(i,-d,d>0?when(span(i),-1,STOP[i]-f):when(span(i),1,f-start(i)))}
  jump()}
// far away: open straight onto the scene as its object lands
function jump(){const c=film(cur);play(c,1,when(span(c),1,(c?IN[c]+5:IN[0])-start(c)),true)}
function to(i){i=Math.min(NS-1,Math.max(0,i));if(i===cur)return false;cur=i;mark();show(-1);route();return true}
const step=d=>to(cur+d);

// one flick = one step. A trackpad keeps sending events for up to a second after the fingers lift: those are the same flick.
// A new flick shows as a real pause, a turn, or speed climbing well clear of the lowest recent speed twice in a row.
let wt=-1e9,last=[],sum=0,fired=false,wd=0,ft=-1e9,up=0;
function faqScroll(dy){if(!plain(cur)||shown!==cur)return false;const f=S[cur],top=f.scrollTop,max=f.scrollHeight-f.clientHeight;
  if(max<=1)return false;if(dy>0&&top<max-1||dy<0&&top>1){f.scrollTop=top+dy;return true}return false}
addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();
  {const dy=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?innerHeight:1);if(faqScroll(dy))return}
  if(Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  const now=e.timeStamp,dy=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?innerHeight:1),a=Math.abs(dy),s=Math.sign(dy);if(!a)return;
  const gap=now-wt,prev=last[last.length-1],notch=a>=80&&Math.abs(a-prev)<1;
  up=last.length>5&&a>Math.min(...last)*2.5+15?up+1:0;
  const fresh=s!==wd||(gap>180&&now-ft>550)||(up>1&&now-ft>400)||(notch&&now-ft>1100&&shown===cur);
  if(fresh){sum=0;fired=false;last=[];up=0}
  if(!up||now-ft<=400){last.push(a);if(last.length>7)last.shift()}
  wt=now;wd=s;sum+=a;
  if(!fired&&sum>=12){fired=true;ft=now;step(s)}
},{passive:false});
let ty=null,tx=0;
addEventListener('touchstart',e=>{ty=e.touches.length===1&&(!window.visualViewport||visualViewport.scale<1.05)?e.touches[0].clientY:null;tx=e.touches[0].clientX},{passive:true});
addEventListener('touchmove',e=>{if(ty===null||e.touches.length>1)return;
  if(plain(cur)&&shown===cur){const f=S[cur],max=f.scrollHeight-f.clientHeight,dy=ty-e.touches[0].clientY;if(max>1&&(dy>0&&f.scrollTop<max-1||dy<0&&f.scrollTop>1)){if(e.cancelable)e.preventDefault();f.scrollTop+=dy;ty=e.touches[0].clientY;return}}
  if(e.cancelable)e.preventDefault();
  const y=ty-e.touches[0].clientY,x=tx-e.touches[0].clientX;if(Math.abs(y)>32&&Math.abs(y)>Math.abs(x)){ty=null;step(Math.sign(y))}},{passive:false});
addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;const onBtn=e.target.closest&&e.target.closest('a,button,summary');
  const k=e.key;let d=0;
  if(k==='ArrowDown'||k==='ArrowRight'||k==='PageDown')d=1;else if(k==='ArrowUp'||k==='ArrowLeft'||k==='PageUp')d=-1;
  else if(k===' '&&!onBtn)d=e.shiftKey?-1:1;else if(k==='Home'){e.preventDefault();return to(0)}else if(k==='End'){e.preventDefault();return to(NS-1)}
  if(d){e.preventDefault();if(!e.repeat)step(d)}});
$('.cue').addEventListener('click',e=>{e.preventDefault();step(1)});
document.querySelectorAll('a[href="#"]').forEach(a=>a.addEventListener('click',e=>e.preventDefault()));   // placeholder until checkout exists
document.addEventListener('visibilitychange',()=>{if(!moving)return;if(document.hidden)act.v.pause();else act.v.play().catch(()=>{})});
addEventListener('resize',mark);
// after iPhone blocked autoplay, the first tap/swipe tries one muted play inside the gesture; if it works, clips come back on later jumps
let waking=0;
function wake(){if(!held||waking)return;waking=1;lite=false;pan.classList.remove('lite');
  const f=plain(cur)?near(Math.max(0,film(cur-1))):film(cur),v=clip(Math.min(N-1,f+(f<N-1?1:0)),f<N-1?1:-1)||clip(0,1);
  const no=()=>{waking=0;lite=true;shed()};
  if(!v)return no();
  let p;try{p=v.play()}catch(e){return no()}
  if(!p||!p.then){v.pause();held=false;waking=0;return}
  p.then(()=>{v.pause();held=false;waking=0;warm(f)},no)}
for(const t of['touchend','pointerup','click','keydown'])addEventListener(t,wake,{passive:true,capture:true});

// one device's film only; keep the place if the window flips shape
function setup(){const k=mq.matches?'m':'d';if(k===kind)return;const first=!kind;kind=k;moving=false;++tok;act=null;clips.forEach((v,x)=>drop(x,v));mark();
  if(first){const m=pic(0);m.className='under';play(0,1,0)}else if(plain(cur))hold(near(Math.max(0,film(cur-1))));else stay(film(cur))}
mq.addEventListener('change',setup);
window.__brain={get s(){return{cur,shown,moving,lite,kind,clip:act?act.i+(act.still?'s':act.d>0?'f':'r'):'',f:act?+pos().toFixed(1):-1,n:clips.size}},to};
setup();
})();
