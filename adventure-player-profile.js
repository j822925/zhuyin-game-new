import { walkCharacter } from './data/walk-catalog.js';
import { playerStats, nextXP } from './adventure-expedition-model.js';
import { MAX_ENERGY } from './adventure-food-model.js';
import { mediaUrl } from './media-url.js';
import { installProfileSocial } from './adventure-profile-social.js';
import { installProfileSettings } from './adventure-profile-settings.js';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function identityPortrait(id) {
  const role = walkCharacter(id);
  const dedicated = role?.portrait || (id === 'rabbit' && 'assets/profile-portraits/rabbit-v1.webp');
  return {
    name: role?.name || '冒險者',
    image: mediaUrl(dedicated || role?.image || ''),
    isHead: Boolean(dedicated),
    fallback: role?.emoji || '✦'
  };
}

export function profileSummary(state) {
  const hero = state.expedition;
  const stats = playerStats(hero.level);
  return {role: state.companions.active, level: hero.level, hp: hero.hp, maxHp: stats.hp,
    attack: stats.attack, defense: stats.defense, xp: hero.xp, next: nextXP(hero.level),
    energy: state.life.nutrition.energy, stars: state.stars};
}

function bust() {
  const surround = element('span', 'profile-bust');
  const img = element('img'); img.alt = ''; img.draggable = false;
  const fallback = element('span', 'portrait-fallback');
  fallback.setAttribute('aria-hidden','true');
  const ring = element('span', 'portrait-frame'); ring.setAttribute('aria-hidden','true');
  img.onerror = () => { img.hidden = true; fallback.hidden = false; };
  surround.append(fallback,img,ring);
  return surround;
}

export function paintPortrait(holder, id, portraitFor = identityPortrait) {
  if (holder.dataset.role === id) return;
  const portrait = portraitFor(id), image = holder.querySelector('img');
  holder.dataset.role = id; holder.dataset.cut = portrait.isHead ? 'head' : 'full';
  const fallback = holder.querySelector('.portrait-fallback');
  fallback.textContent = portrait.fallback; fallback.hidden = Boolean(portrait.image);
  image.hidden = !portrait.image;
  if (portrait.image) image.src = portrait.image;
  else image.removeAttribute('src');
}

export function createPlayerProfile({state, stop, settings, portraitFor = identityPortrait}) {
  const panel = element('dialog', 'player-profile-sheet');
  panel.id = 'island-player-profile'; panel.setAttribute('aria-labelledby','player-profile-title');
  const head = element('header','profile-sheet-head');
  const heading = element('h2','', '角色狀態'); heading.id = 'player-profile-title';
  const close = element('button','profile-close','✕'); close.type='button'; close.setAttribute('aria-label','收起角色狀態');
  head.append(heading,close);
  const card = element('section','profile-identity');
  const portrait = bust(), identity = element('div');
  const name = element('strong'), level = element('b','profile-level');
  identity.append(name,level); card.append(portrait,identity);
  const experience = element('section','profile-experience'), expTitle = element('strong','','升級進度');
  const expText = element('span'), meter = element('progress');
  meter.setAttribute('aria-label','本級經驗'); experience.append(expTitle,expText,meter);
  const list = element('dl','profile-numbers');
  const fields = {};
  for (const [id,label,icon] of [
    ['hp','生命','♥'],['energy','體力','☀'],['attack','攻擊','⚔'],['defense','防禦','⛨'],['stars','星幣','✦'],['house','房屋','⌂']
  ]) {
    const stat=element('div'),term=element('dt'),symbol=element('span','',icon);
    symbol.setAttribute('aria-hidden','true');term.append(symbol,document.createTextNode(label));
    fields[id]=element('dd');stat.append(term,fields[id]);list.append(stat);
  }
  const overview = element('div','profile-overview');
  overview.append(card,experience,list);
  const syncSettings = settings && installProfileSettings(overview, settings);
  panel.append(head,overview);document.body.append(panel);
  const student=globalThis.ForestStudent;
  if(student?.visitRequest) installProfileSocial({
    panel,overview,heading,
    request:payload=>student.visitRequest(payload),
    thumbnail:id=>{const holder=bust();paintPortrait(holder,id,portraitFor);return holder;}
  });
  let opener;
  function updateButton(button, s) {
    paintPortrait(button.querySelector('.profile-bust'),s.role,portraitFor);
    const value='等級 '+s.level, badge=button.querySelector('.profile-chip-level');
    if(badge.textContent!==value) badge.textContent=value;
    const health=button.querySelector('.profile-chip-health');
    if(health) health.textContent='♥ '+s.hp+'/'+s.maxHp;
    button.setAttribute('aria-label',portraitFor(s.role).name+'，'+value+'，查看角色狀態');
  }
  function fill(s) {
    paintPortrait(portrait,s.role,portraitFor); name.textContent=portraitFor(s.role).name; level.textContent='等級 '+s.level;
    expText.textContent=s.next?s.xp+' / '+s.next+'　還差 '+(s.next-s.xp)+' 點':'已達最高等級';
    meter.max=s.next||1;meter.value=s.next?s.xp:1;
    fields.hp.textContent=s.hp+' / '+s.maxHp;fields.energy.textContent=s.energy+' / '+MAX_ENERGY;
    fields.attack.textContent=s.attack;fields.defense.textContent=s.defense;fields.stars.textContent=s.stars.toLocaleString('zh-TW');
    fields.house.textContent='暖陽村小屋 · 1 間';
  }
  function refresh() {
    const s=profileSummary(state());
    document.querySelectorAll('button.island-profile-button').forEach(b=>updateButton(b,s));
    if(panel.open) fill(s);
  }
  function makeButton({combat=false,stopHere=stop}={}) {
    const b=element('button','island-profile-button');b.type='button';
    b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-controls',panel.id);
    const caption=element('span','profile-chip-caption');caption.append(element('b','profile-chip-level'));
    if(combat) caption.append(element('small','profile-chip-health'));
    b.append(bust(),caption);updateButton(b,profileSummary(state()));
    b.onclick=()=>{stopHere?.();opener=b;fill(profileSummary(state()));syncSettings?.();if(!panel.open)panel.showModal();close.focus({preventScroll:true});};
    return b;
  }
  close.onclick=()=>panel.close();
  panel.addEventListener('click',e=>{if(e.target===panel){const b=panel.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)panel.close();}});
  panel.addEventListener('keydown',e=>e.stopPropagation());
  panel.addEventListener('close',()=>{if(opener?.isConnected)opener.focus({preventScroll:true});});
  return {makeButton,refresh,panel,get open(){return panel.open;}};
}
