// Visual feedback only. A receipt identifies one award across redraws and reloads.
const storageKey = 'zhuyin.reward-animation.v1';
const pending = [];
let active = false;
let receipts;
function firstDisplay(key) {
  if (!receipts) {
    try { receipts = new Set(JSON.parse(sessionStorage.getItem(storageKey) || '[]')); }
    catch { receipts = new Set(); }
  }
  if (receipts.has(key)) return false;
  receipts.add(key);
  if (receipts.size > 180) receipts.delete(receipts.values().next().value);
  try { sessionStorage.setItem(storageKey, JSON.stringify([...receipts])); } catch {}
  return true;
}

const styles = `
.reward-sparkle {
  all:initial; position:fixed; z-index:2147483640; left:50%; top:43%;
  transform:translate(-50%,-50%); display:grid; justify-items:center;
  pointer-events:none!important; user-select:none; -webkit-user-select:none;
  width:clamp(110px,18vmin,160px); line-height:1;
}
.reward-sparkle * { box-sizing:border-box; pointer-events:none!important; }
.reward-sparkle .rs-art { position:relative; width:100%; aspect-ratio:1; display:grid; place-items:center; isolation:isolate; }
.reward-sparkle .rs-art::before { content:''; position:absolute; inset:0; border-radius:50%;
  background:radial-gradient(circle,#fffde2 0%,#ffe47ea8 36%,#ffe47e00 70%); }
.reward-sparkle .rs-gem { display:block; width:70%; height:70%; position:relative; object-fit:contain;
  filter:drop-shadow(0 3px 2px #a2631c66); animation:rs-collect 1400ms both; }
.reward-sparkle .rs-dust { position:relative; width:84%; height:84%; animation:rs-scatter 1400ms both; }
.rs-dust .rs-shard { position:absolute; left:var(--x); top:var(--y); width:var(--size); aspect-ratio:.78;
  transform:translate(-50%,-50%) rotate(var(--angle)); }
.rs-shard::before { content:''; position:absolute; inset:0;
  clip-path:polygon(45% 0,95% 37%,77% 76%,29% 100%,4% 55%);
  background:conic-gradient(from 18deg at 44% 44%,#fff5ae 0 23%,#f2ad33 23% 52%,#b87426 52% 68%,#ffdd72 68%);
  animation:rs-shimmer 650ms var(--lag) both; }
.rs-shard:nth-child(3n)::before { clip-path:polygon(12% 18%,96% 0,60% 95%,24% 72%); }
.rs-shard:nth-child(4n)::before { background:linear-gradient(110deg,#c98022 0 31%,#ffdb6a 31% 69%,#fff7c8 69%); }
.reward-sparkle .rs-gleam { position:absolute; left:var(--x); top:var(--y); width:var(--size); aspect-ratio:1;
  background:linear-gradient(150deg,#efac30 5%,#ffc249 45%,#ae6922 92%); clip-path:polygon(50% 0,62% 37%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 37%);
  animation:rs-twinkle 800ms var(--delay) both; }
.reward-sparkle .rs-gleam::after { content:''; position:absolute; inset:21%; background:#fff9d1; clip-path:inherit; }
.reward-sparkle .rs-count { margin-top:-8%; position:relative; padding:.18em .52em .24em; border-radius:2em;
  font:800 clamp(21px,3.8vmin,30px)/1.1 system-ui,sans-serif; color:#603715;
  background:#fff9da; border:2px solid #c68b35; box-shadow:0 2px 0 #ac702b55; white-space:nowrap; }
.reward-sparkle .rs-who { font-size:.62em; }
.reward-sparkle { animation:rs-exit 1400ms both; }
@keyframes rs-collect {
  0% { transform:scale(.42) rotate(-9deg) }
  37% { transform:scale(1.38) rotate(4deg); filter:drop-shadow(0 0 6px #ffc44dcc) brightness(1.12) }
  63% { transform:scale(.93) rotate(-2deg) }
  78%,100% { transform:scale(1) rotate(0) }
}
@keyframes rs-scatter { 0% {transform:scale(.53) rotate(-8deg)} 38% {transform:scale(1.16) rotate(2deg)}
  72%,100% {transform:scale(.94) rotate(0)} }
@keyframes rs-shimmer { 0% {opacity:.65;transform:scale(.7)} 42% {opacity:1;transform:scale(1.14);filter:brightness(1.2)}
  100% {opacity:1;transform:scale(1)} }
@keyframes rs-twinkle { 0% { transform:scale(.2);opacity:0 } 38% { transform:scale(1.15);opacity:1 } 100% { transform:scale(.5);opacity:0 } }
@keyframes rs-exit { 0% {opacity:0} 12%,83% {opacity:1} 100% {opacity:0} }
@media(prefers-reduced-motion:reduce) {
  .reward-sparkle,.reward-sparkle .rs-gem,.reward-sparkle .rs-dust,.rs-shard::before { animation:none }
  .reward-sparkle .rs-gleam { animation:none; opacity:.8 }
}
`;
const glints = [[3,44,14,120],[13,8,19,220],[77,3,21,95],[88,49,13,280],[72,78,15,330]];
const dustGlints = [[5,49,7,60],[15,70,8,140],[25,38,10,185],[42,47,14,275],[52,23,7,105],[66,37,11,340],[80,13,9,220],[84,60,7,400],[54,75,6,310]];
// Small facets form a loose diagonal spray. Coordinates and sizes are percentages.
const shards = [
  [7,67,3,28],[11,52,4,-15],[15,77,2,20],[19,61,6,12],[20,45,3,-31],[24,72,4,37],
  [26,53,8,-22],[30,33,3,28],[32,64,5,17],[34,44,7,24],[37,76,3,-8],[39,56,10,11],
  [43,37,5,-24],[44,68,6,42],[48,48,7,-19],[52,26,4,25],[54,61,8,-33],[56,40,9,16],
  [61,71,3,30],[63,51,6,32],[66,29,8,-12],[70,40,4,42],[73,58,5,-28],[76,20,4,18],
  [80,46,3,22],[83,31,5,-19],[89,16,3,25],[91,37,2,-16],[12,85,2,30],[60,13,3,-26]
];
function rewardArt(kind) {
  if (kind==='fragment') {
    const cloud=document.createElement('span'); cloud.className='rs-dust';
    for (const [x,y,size,angle] of shards) {
      const shard=document.createElement('i'); shard.className='rs-shard';
      const delay=(x*5+y*3)%550;
      shard.style.cssText='--x:'+x+'%;--y:'+y+'%;--size:'+size+'%;--angle:'+angle+'deg;--lag:'+delay+'ms';
      cloud.append(shard);
    }
    return cloud;
  }
  const gem=document.createElement('img'); gem.className='rs-gem'; gem.alt='';
  gem.src=new URL('reward-star.svg',import.meta.url).href;
  return gem;
}

function next() {
  if (active) return;
  const reward = pending.shift();
  if (!reward) return;
  if (document.hidden || reward.anchor?.closest('[hidden],dialog:not([open])') || reward.anchor?.isConnected === false) {
    next();
    return;
  }
  active = true;
  if (!document.getElementById('reward-sparkle-style')) {
    const style = document.createElement('style');
    style.id = 'reward-sparkle-style'; style.textContent = styles; document.head.append(style);
  }
  const openDialogs = document.querySelectorAll('dialog[open]');
  const host = reward.anchor?.closest('dialog[open]') || openDialogs[openDialogs.length-1] || document.body;
  const burst = document.createElement('div');
  burst.className = 'reward-sparkle'; burst.dataset.reward = reward.kind;
  burst.setAttribute('aria-hidden','true');
  const art = document.createElement('span'); art.className = 'rs-art';
  art.append(rewardArt(reward.kind));
  for (const [x,y,size,delay] of (reward.kind==='fragment'?dustGlints:glints)) {
    const gleam = document.createElement('i'); gleam.className = 'rs-gleam';
    gleam.style.cssText = '--x:'+x+'%;--y:'+y+'%;--size:'+size+'%;--delay:'+delay+'ms';
    art.append(gleam);
  }
  const count = document.createElement('span'); count.className = 'rs-count';
  if (reward.recipient) {
    const who = document.createElement('span'); who.className = 'rs-who';
    who.textContent = reward.recipient+' 號　'; count.append(who);
  }
  count.append('+'+reward.amount);
  burst.append(art,count); host.append(burst);
  // A timer also cleans up on browsers with motion disabled or a closed dialog.
  setTimeout(()=>{ burst.remove(); active=false; next(); },1450);
}

export function celebrateReward(kind,amount,receipt,{anchor,recipient}={}) {
  if (!['fragment','star','coin'].includes(kind) || !Number.isSafeInteger(amount) || amount<=0 || !receipt ||
      typeof document==='undefined' || !document.body || document.hidden) return;
  const key = [location.pathname,new URL(location.href).searchParams.get('class')||'main',kind,receipt].join('|');
  if (!firstDisplay(key)) return;
  pending.push({kind,amount,anchor,recipient});
  next();
}
