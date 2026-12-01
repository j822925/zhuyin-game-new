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
@keyframes rs-twinkle { 0% { transform:scale(.2);opacity:0 } 38% { transform:scale(1.15);opacity:1 } 100% { transform:scale(.5);opacity:0 } }
@keyframes rs-exit { 0% {opacity:0} 12%,83% {opacity:1} 100% {opacity:0} }
@media(prefers-reduced-motion:reduce) {
  .reward-sparkle,.reward-sparkle .rs-gem { animation:none }
  .reward-sparkle .rs-gleam { animation:none; opacity:.8 }
}
`;
const glints = [[3,44,14,120],[13,8,19,220],[77,3,21,95],[88,49,13,280],[72,78,15,330]];
const icons = {star:'reward-star.svg', coin:'reward-star.svg', fragment:'star-fragment.svg'};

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
  const gem = document.createElement('img'); gem.className = 'rs-gem'; gem.alt = '';
  gem.src = new URL(icons[reward.kind], import.meta.url).href; art.append(gem);
  for (const [x,y,size,delay] of glints) {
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
  if (!Object.hasOwn(icons,kind) || !Number.isSafeInteger(amount) || amount<=0 || !receipt ||
      typeof document==='undefined' || !document.body || document.hidden) return;
  const key = [location.pathname,new URL(location.href).searchParams.get('class')||'main',kind,receipt].join('|');
  if (!firstDisplay(key)) return;
  pending.push({kind,amount,anchor,recipient});
  next();
}
