import {tag,button,icon} from './harbor-icons.js';
const shuffle=items=>{
 const a=items.slice();
 for(let i=a.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
 return a;
};
const rand=n=>Math.floor(Math.random()*n);
export function lampChange(bits,i){return bits.map((v,j)=>Math.abs(j-i)<=1?!v:v);}
export function lightHint(bits){
 for(let n=1;n<=bits.length;n++)for(let k=1;k<(1<<bits.length);k++){
  const moves=bits.map((_,i)=>i).filter(i=>k&(1<<i));if(moves.length!==n)continue;
  if(moves.reduce(lampChange,bits).every(Boolean))return moves[0];
 }
 return -1;
}
function strokeMap(edges,n=3){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('aria-hidden','true');
 const points=edges.map(i=>[(i%n+.5)*100/n,(Math.floor(i/n)+.5)*100/n].join(',')).join(' ');
 const line=document.createElementNS(svg.namespaceURI,'polyline');
 line.setAttribute('points',points);line.setAttribute('fill','none');line.setAttribute('stroke','#ffe499');line.setAttribute('stroke-width','2.5');
 line.setAttribute('stroke-linecap','round');line.setAttribute('stroke-linejoin','round');svg.append(line);return svg;
}
export function playStory(zone,area,hint,success){
 const timers=new Set();
 let alive=true,won=false,audio;
 const later=(f,ms)=>{const t=setTimeout(()=>{timers.delete(t);if(alive)f();},ms);timers.add(t);};
 area.dataset.quest=zone;
 const say=v=>hint.textContent=v;
 function tone(i=1){
  try{
   if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();
   if(audio.state==='suspended')void audio.resume().catch(()=>{});
   const t=audio.currentTime,n=audio.createOscillator(),g=audio.createGain();
   n.type='sine';n.frequency.value=[392,493.88,587.33,698.46,783.99,987.76][i%6];
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.07,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+.31);
   n.connect(g);g.connect(audio.destination);n.start(t);n.stop(t+.34);
  }catch{}
 }
 const win=()=>{
  if(won||!alive)return;
  won=true;area.inert=true;area.classList.add('is-complete');say('完成了！');
  [1,3,5].forEach((n,i)=>later(()=>tone(n),105*i));later(success,750);
 };
 const grid=(n,extra='',parent=area)=>{
  const g=tag('div','hb-game-grid '+extra);g.style.setProperty('--count',n);parent.append(g);return g;
 };
 function token(parent,label,alt,fn){
  const b=tag('button','hb-token',label);b.type='button';b.setAttribute('aria-label',alt);
  b.onclick=()=>{if(!won&&alive)fn(b);};parent.append(b);return b;
 }
 function wrong(el,text){
  say(text);el.classList.remove('oops');el.classList.add('oops');later(()=>el.classList.remove('oops'),390);
 }
 function reference(parent,items,cls=''){
  const row=tag('div','hb-pattern '+cls);for(const key of items)row.append(tag('span','',key));parent.append(row);return row;
 }
 if(zone==='bud'){
  const all=['🌸','🌻','🌷','🌼'],order=shuffle(all);order.push(order[1]);
  let i=0;
  const row=reference(area,order),box=reference(area,order.map(()=>'🧺'),'hb-baskets');
  row.children[0].classList.add('now');
  const g=grid(4,'hb-flower-market');
  shuffle(all).forEach((item,k)=>token(g,item,['櫻花','向日葵','鬱金香','小白花'][all.indexOf(item)],b=>{
   if(item!==order[i])return wrong(b,'瞧瞧亮框裡的花。');
   tone(i);row.children[i].classList.remove('now');box.children[i].textContent=item;
   i++;if(i===order.length)return win();
   row.children[i].classList.add('now');say('下一朵花呢？');
  }));
  say('照上面的花卡，從左邊開始放。');
 }else if(zone==='stone'){
  const g=grid(3,'hb-rock-road'),parts=['straight','bend','','','bend','bend','','','bend'],targets=[0,2,0,0,0,2,0,0,0];
  const angles=parts.map((v,i)=>v?(targets[i]+1+rand(v==='straight'?1:3))%4:0);
  function fitted(i){return !parts[i]||(angles[i]-targets[i])%(parts[i]==='straight'?2:4)===0;}
  const update=()=>{
   let pass=true;
   [...g.children].forEach((b,i)=>{
    if(!parts[i])return;
    pass=pass&&fitted(i);b.classList.toggle('pass',pass);
    b.firstChild.style.transform='rotate('+(angles[i]*90)+'deg)';
   });
   if(pass)win();
  };
  parts.forEach((v,i)=>{
   if(!v){g.append(tag('span','hb-reef',['🌳','🪨','🌱','🌷'][[2,3,6,7].indexOf(i)]));return;}
   const b=token(g,'','轉動第 '+(i+1)+' 塊石板',()=>{angles[i]++;tone(2);update();});
   b.append(tag('span','hb-road '+v));if(i===0||i===8)b.append(tag('span',i?'hb-end':'hb-origin',i?'🏪':'🛒'));
  });
  update();say('點石板轉方向，接通購物車到商店的路。');
 }else if(zone==='sand'){
  const g=grid(3,'hb-tides');let n=1;
  for(const value of shuffle([1,2,3,4,5,6,7,8,9])){
   const b=token(g,String(value),value+' 號浮標',el=>{
    if(n!==value)return wrong(el,'找找 '+n+' 號浮標。');
    el.classList.add('pass');el.disabled=true;tone(n%5);n++;
    if(n===10)return win();say('再來是 '+n+' 號。');
   });
   b.style.setProperty('--lean',(rand(15)-7)+'deg');
  }
  say('從 1 號出發，一路點到 9 號。');
 }else if(zone==='sail'){
  const g=grid(3,'hb-soccer'),targets=[1,3,5,7],arrows=['↑','←','→','↓'],goals=shuffle(targets);
  let n=0,cue,locked=false;
  const next=()=>{cue.textContent=arrows[targets.indexOf(goals[n])];say('順著箭頭踢進球門。　'+n+' / 4');};
  for(let i=0;i<9;i++){
   if(i===4){cue=tag('strong','hb-wind');const tile=tag('span','hb-ball','⚽');tile.prepend(cue);g.append(tile);continue;}
   if(!targets.includes(i)){g.append(tag('span','hb-wisp',i%3?'🌾':'🍃'));continue;}
   token(g,'🥅',['上','左','右','下'][targets.indexOf(i)]+'方球門',b=>{
    if(locked)return;
    if(goals[n]!==i)return wrong(b,'再看看球上面的箭頭。');
    b.classList.add('pass');b.textContent='⚽';locked=true;tone(n+1);n++;
    if(n===4)return win();later(()=>{locked=false;b.classList.remove('pass');b.textContent='🥅';next();},440);
   });
  }
  next();
 }else if(zone==='shell'){
  const deck=shuffle(['🐚','🪸','🦀','🐚','🪸','🦀']),g=grid(3,'hb-shells');
  let shown=null,busy=false,total=0;
  for(const [k,value] of deck.entries()){
   const b=token(g,'﹖','翻開第 '+(k+1)+' 片沙地',el=>{
    if(el===shown||busy)return;el.textContent=value;el.classList.add('open');tone(k);
    if(!shown){shown=el;return;}
    if(shown.textContent===value){
     total++;el.disabled=shown.disabled=true;el.classList.add('pass');shown.classList.add('pass');shown=null;
     if(total===3)win();else say('找到一對了！　'+total+' / 3');
    }else{busy=true;say('記住牠們的位置。');later(()=>{for(const p of [shown,el]){p.textContent='﹖';p.classList.remove('open');}shown=null;busy=false;},900);}
   });
   b.dataset.covered='true';
  }
  say('翻兩張，找到一對海邊寶物。');
 }else if(zone==='whale'){
  const notes=['🐳','🪼','🐢','🐠'],sequence=shuffle([0,1,2,3]);let pos=0,playing=false;
  const row=reference(area,['·','·','·','·'],'hb-song'),g=grid(4,'hb-chimes');
  const play=()=>{
   if(playing||won)return;
   // Unlock audio in the actual start/replay tap. Scheduled notes alone
   // are not a user gesture on an iPad.
   try{
    audio??=new (window.AudioContext||window.webkitAudioContext)();
    if(audio.state==='suspended')void audio.resume().catch(()=>{});
   }catch{}
   row.replaceChildren(...sequence.map(()=>tag('span','','·')));
   playing=true;replay.disabled=true;pos=0;say('先看清楚，等我唱完。');
   sequence.forEach((v,j)=>{
    later(()=>{g.children[v].classList.add('flash');tone(v);},250+j*720);
    later(()=>g.children[v].classList.remove('flash'),745+j*720);
   });
   later(()=>{playing=false;replay.disabled=false;say('換你了！照剛剛的順序點。');},3130);
  };
  notes.forEach((n,i)=>token(g,n,['鯨魚','水母','海龜','小魚'][i],b=>{
   if(playing)return;
   if(i!==sequence[pos]){wrong(b,'再看一次燈光的順序。');return;}
   row.children[pos].textContent=n;tone(i);pos++;if(pos===4)return win();
  }));
  const replay=button('再聽一次','sound',play,'hb-replay');
  area.append(replay);play();
 }else if(zone==='watch'){
  const map=grid(4,'hb-path-grid'),rocks=new Set([1,3,7,8,14]);let at=0;
  for(let i=0;i<16;i++)map.append(tag('span','hb-path-tile',rocks.has(i)?'🪨':i===15?'🏰':i?'':'🦊'));
  const dirs=grid(4,'hb-directions');
  for(const [ar,d] of [['←',-1],['↑',-4],['↓',4],['→',1]]){
   token(dirs,ar,({'←':'向左','↑':'向上','↓':'向下','→':'向右'})[ar],b=>{
    const v=at+d;
    if(v<0||v>=16||rocks.has(v)||Math.abs(d)===1&&Math.floor(v/4)!==Math.floor(at/4))return wrong(b,'前面沒有路，試試別的方向。');
    map.children[at].textContent='';at=v;map.children[at].textContent='🦊';tone(at%4);
    if(at===15)win();
   });
  }
  say('點箭頭，帶小狐狸繞過石頭去城堡。');
 }else if(zone==='port'){
  const order=shuffle([0,1,2,3,4]).slice(0,2);
  let bits=order.reduce(lampChange,Array(5).fill(true));
  const g=grid(5,'hb-light-row');
  function show(){
   [...g.children].forEach((b,i)=>{b.classList.toggle('lit',bits[i]);b.classList.remove('next');b.setAttribute('aria-pressed',String(bits[i]));});
   if(bits.every(Boolean))return win();
   say('點一盞，左右也會變。試著全點亮。');
  }
  for(let i=0;i<5;i++)token(g,'🏮','第 '+(i+1)+' 盞燈',()=>{bits=lampChange(bits,i);tone(i);show();});
  const helper=button('提示','info',()=>g.children[lightHint(bits)]?.classList.add('next'));
  area.append(helper);show();
 }else if(zone==='bridge'){
  const tracks=[[6,4,0,1,5,8],[7,3,0,4,2,5,8],[2,1,3,7,5,4,6]],track=tracks[rand(tracks.length)];
  const duo=tag('div','hb-twin-grids');area.append(duo);
  const guide=grid(3,'hb-stars hb-guide-map',duo),g=grid(3,'hb-stars',duo);let k=0;
  for(let j=0;j<9;j++){
   const ref=tag('span',track.includes(j)?'on':'','✦');guide.append(ref);
   const b=token(g,'✦','第 '+(j+1)+' 顆星',el=>{
    if(j!==track[k])return wrong(el,'看看小圖裡的亮星。');
    el.classList.remove('now');el.classList.add('on');el.disabled=true;tone(k%5);k++;
    g.querySelector('svg')?.remove();g.append(strokeMap(track.slice(0,k)));sync();
   });
   if(j===track[0])b.classList.add('now');
  }
  function sync(){
   for(let i=0;i<9;i++)guide.children[i].classList.toggle('now',track[k]===i);
   if(k===track.length)return win();say('從亮星開始，照著小圖點星星。');
  }
  guide.append(strokeMap(track));sync();
 }else{
  const patterns=[[1,2,4,8,9,13,14],[1,2,7,10,11,13,14],[1,4,5,8,9,10,13,14,15]],moon=patterns[rand(patterns.length)];
  const duo=tag('div','hb-twin-grids');area.append(duo);
  const sample=grid(4,'hb-moon hb-guide-map',duo),g=grid(4,'hb-moon',duo);
  let count=0;
  for(let i=0;i<16;i++){
   sample.append(tag('span',moon.includes(i)?'lit':'','◆'));
   token(g,'◆','第 '+(i+1)+' 顆月石',b=>{
    if(!moon.includes(i))return wrong(b,'看看金色的月影。');
    b.classList.add('lit');b.disabled=true;tone(++count%5);
    if(count===moon.length)win();else say('還有 '+(moon.length-count)+' 顆月石。');
   });
  }
  say('照著小圖，點亮相同位置的月石。');
 }
 return ()=>{alive=false;for(const t of timers)clearTimeout(t);timers.clear();try{void audio?.close().catch(()=>{});}catch{}};
}
