import {furnitureFor,HOME_STYLES} from './data/home-furniture.js';

// One primary shelf per product. Search also knows the common names children
// use for an object even when the shop calls it something else.
export const furnitureGroups=[
 ['sofa','🛋️ 沙發','沙發椅'],
 ['seat','🪑 椅凳','椅子 凳子 坐椅'],
 ['table','🫖 桌几','桌子'],
 ['bed','🛏️ 床鋪','床 睡覺'],
 ['rug','🟫 地毯','毯子 墊子'],
 ['storage','🗄️ 收納','櫃子 置物 整理'],
 ['display','🪟 展示櫃','櫃子 玻璃櫃 陳列架'],
 ['bookshelf','📚 書櫃','書架 書櫃 櫃子'],
 ['kitchen','🍳 廚具','廚房 廚櫃 料理'],
 ['appliance','🔌 電器','電器 家電'],
 ['bath','🛁 衛浴','浴室 廁所 洗澡'],
 ['light','💡 燈具','燈 光 照明'],
 ['wall','🖼️ 鏡與畫','掛畫 鏡子 牆上'],
 ['clock','🕰️ 時鐘','時鐘 時間'],
 ['plant','🪴 花草','植物 盆栽 花草'],
 ['vase','🏺 瓶與杯','瓶子 杯子'],
 ['doll','🧸 娃娃','玩偶 布偶 玩具'],
 ['toy','🧩 玩具','玩具 模型'],
 ['music','🎹 音樂','樂器 音樂'],
 ['pet','🐾 寵物','寵物'],
 ['book','📖 書與文具','閱讀 文具 書本'],
 ['decor','💎 小擺飾','裝飾 擺飾 小物']
].map(([id,label,words])=>({id,label,words}));
const styles=new Map([...HOME_STYLES.map(s=>[s.id,s.name]),['classroom','課堂獎品']]);
const rooms={room:['layout','客廳'],bedroom:['bedroomLayout','臥室'],kitchen:['kitchenLayout','廚房'],bathroom:['bathroomLayout','衛浴']};
const roles={
 sofa:'sofa',chair:'seat','dining-chair':'seat','dining-chair-extra':'seat',
 desk:'table','dining-table':'table',rug:'rug',cabinet:'storage',nightstand:'storage','tv-stand':'storage',
 'display-cabinet':'display',bookcase:'bookshelf','kitchen-wall':'kitchen','kitchen-base':'kitchen',
 'appliance-counter':'kitchen','corner-kitchen':'kitchen',stove:'kitchen',fridge:'appliance',
 sink:'bath',tub:'bath',toilet:'bath',towel:'bath','bath-cabinet':'bath',shower:'bath','glass-door':'bath',
 mirror:'wall',picture:'wall',plant:'plant',lamp:'light',shelf:'storage'
};
export function furnitureGroup(f){
 const name=f.name;
 if(roles[f.role])return roles[f.role];
 if(f.displayModel)return f.displayModel==='console'?'storage':'display';
 if(f.atlas==='collectionWhale'||/寵物|爬爬架|魚缸|水碗|鳥浴盆/.test(name))return 'pet';
 if(/展示櫃/.test(name))return 'display';
 if(/書架|書櫃/.test(name))return 'bookshelf';
 if(/盆栽架|花草架|掛帽架|掛架|三層架|收納|洗衣籃|編織籃|床頭櫃|小物櫃|故事櫃|屏風/.test(name))return 'storage';
 if(/沙發/.test(name))return 'sofa';
 if(/椅|凳/.test(name))return 'seat';
 if(/茶几|茶桌|餐桌|小桌|書桌|寫字桌|展示桌|邊桌|茶推車/.test(name))return 'table';
 if(f.rest==='sleep'||/床$/.test(name))return 'bed';
 if(/毯|地墊|踏墊|圓墊/.test(name))return 'rug';
 if(f.rest==='bath'||f.rest==='toilet'||/洗手台|毛巾|肥皂|馬桶/.test(name))return 'bath';
 if(/冰箱|電視|洗衣機|風扇|電扇|吊扇|掃地機|除溼機|音響|收音機|販賣機|麵包機|微波爐|烤箱|電鍋|快煮壺|果汁機|抽油煙機/.test(name))return 'appliance';
 if(f.cooking||/餐櫃|餐邊櫃|鍋具架/.test(name))return 'kitchen';
 if(/鐘|沙漏|桌曆/.test(name))return 'clock';
 if(/燈$/.test(name))return 'light';
 if(/鏡$|畫$|相框|相片架|留言板/.test(name))return 'wall';
 if(/花盆|盆栽|花箱|蕨盆|椒草盆|仙人掌盆|吊盆|綠葉瓶|苔景盆|森林玻璃罩/.test(name))return 'plant';
 if(/水晶瓶|水晶杯|花瓶|陶瓶|茶杯組/.test(name))return 'vase';
 if(/娃娃$/.test(name))return 'doll';
 if(/火車|積木|拼圖|玩具|不倒翁|陀螺|彈珠台|模型|繞珠|疊疊樂|娃娃屋|纜車/.test(name))return 'toy';
 if(f.play==='music'||f.atlas==='collectionSail'||/拇指琴|唱片機/.test(name))return 'music';
 if(/故事書|圖鑑|書組|書擋|鉛筆筒|畫架|鎮紙|便條夾|膠帶|捲尺/.test(name))return 'book';
 return 'decor';
}

const normalized=text=>String(text).normalize('NFKC').toLowerCase().replace(/[檯臺]/g,'台').replaceAll('濕','溼').replaceAll('傢俱','家具');
const special=f=>!HOME_STYLES.some(s=>s.id===f.style)||f.zoneShop||f.giftOnly;
const searchText=(product,group)=>normalized([
 product.name,group.label,group.words,styles.get(product.style),/茶(几|桌)/.test(product.name)?'茶几 茶桌':'',
 product.small?'小物 桌上':'',product.wall?'壁掛 牆上':'',product.rewardOnly?'課堂 獎勵':'',
 product.cooking?'煮飯 廚房 料理':'',product.role==='tv-stand'?'電視櫃':'',
 product.ceiling?'天花板':'',product.name.includes('音響')?'喇叭':''
].join(' '));

// The inventory counts products; the editor positions specific copies. Resolve
// both views from exactly the same owned ids, with the gallery taking priority.
export function ownedFurniture(state,area='room',displayed=new Set((state.gallery?.items||[]).map(i=>i.id))){
 const locations=new Map(),products=new Map();
 for(const [room,[key,label]]of Object.entries(rooms)){
  for(const item of state[key]||[])locations.set(item.id,{location:area===room?'here':'away',room,label});
 }
 for(const id of state.furnitureOwned||[]){
  const product=furnitureFor(id);if(!product)continue;
  if(!products.has(product.id)){
   const category=furnitureGroup(product),group=furnitureGroups.find(g=>g.id===category);
   products.set(product.id,{product,group,search:searchText(product,group),copies:[]});
  }
  const place=displayed.has(id)?{location:'gallery',label:'展示室'}:locations.get(id)||{location:'stored',label:'收納中'};
  const name=product.name+(product.id===id?'':'・第'+id.slice(id.lastIndexOf('__')+2)+'件');
  products.get(product.id).copies.push({id,name,...place});
 }
 return [...products.values()];
}

export function furnitureSections(rows,{group='all',style='all',location='all',quantity='all',query=''}={}){
 const words=normalized(query).split(/\s+/).filter(Boolean);
 const byGroup=new Map();
 for(const row of rows){
  const f=row.product;
  if(group!=='all'&&row.group.id!==group)continue;
  if(style==='special'?!special(f):style!=='all'&&style!==f.style)continue;
  if(quantity==='single'&&row.copies.length!==1||quantity==='many'&&row.copies.length<2)continue;
  if(!words.every(word=>row.search.includes(word)))continue;
  const matches=row.copies.filter(c=>location==='all'||location===c.location||location==='placed'&&['here','away'].includes(c.location));
  if(!matches.length)continue;
  if(!byGroup.has(row.group.id))byGroup.set(row.group.id,{...row.group,items:[],count:0});
  const section=byGroup.get(row.group.id);
  section.items.push({...row,matches});section.count+=matches.length;
 }
 return furnitureGroups.map(g=>byGroup.get(g.id)).filter(Boolean);
}

export function preferredCopy(matches){
 for(const location of ['stored','here','away']){
  const chosen=matches.find(c=>c.location===location);
  if(chosen)return chosen.id;
 }
 return null;
}

// Keep the same controls mounted while typing. Replacing the input during
// composition would close the iPad keyboard or discard an unfinished syllable.
export function createFurnitureFinder(onChange){
 function node(tag,label){const el=document.createElement(tag);if(label)el.setAttribute('aria-label',label);return el;}
 const root=node('div','找家具');root.className='home-finder';root.setAttribute('role','group');
 const top=node('div'),bottom=node('div');root.append(top,bottom);
 const selects={};
 function select(parent,key,label,choices){
  const el=node('select',label);el.dataset.find=key;selects[key]=el;
  for(const [value,text]of choices){const option=node('option');option.value=value;option.textContent=text;el.append(option);}
  el.value='all';el.onchange=onChange;parent.append(el);return el;
 }
 const types=select(top,'group','家具分類',[['all','🪑 全部家具'],...furnitureGroups.map(g=>[g.id,g.label])]);
 const input=node('input','搜尋家具');input.type='search';input.placeholder='找家具';input.maxLength=40;input.enterKeyHint='search';
 const clear=node('button','清除家具篩選');clear.type='button';clear.textContent='↺';clear.title='全部重設';
 top.append(input,clear);
 const themes=select(bottom,'style','家具風格',[['all','全風格'],...styles,['special','特色商品']]);
 select(bottom,'location','擺放位置',[['all','全位置'],['stored','已收納'],['placed','擺放中'],['here','這間房'],['away','別間房'],['gallery','展示中']]);
 select(bottom,'quantity','持有數量',[['all','件數'],['single','1 件'],['many','2 件以上']]);
 let composing=false,previous='';
 function changed(){if(composing||input.value===previous)return;previous=input.value;onChange();}
 input.oncompositionstart=()=>{composing=true;};
 input.oncompositionend=()=>{composing=false;changed();};
 input.oninput=changed;
 root.addEventListener('keydown',event=>event.stopPropagation());
 function reset(){for(const el of Object.values(selects))el.value='all';input.value=previous='';composing=false;}
 clear.onclick=()=>{reset();onChange();};
 function results(rows){
  const groups=new Set(rows.map(row=>row.group.id)),availableStyles=new Set(rows.map(row=>row.product.style));
  if(rows.some(row=>special(row.product)))availableStyles.add('special');
  for(const [control,available]of [[types,groups],[themes,availableStyles]]){
   for(const option of control.options||[])option.hidden=option.value!=='all'&&!available.has(option.value);
   if(control.value!=='all'&&!available.has(control.value))control.value='all';
  }
  const filters=Object.fromEntries(Object.entries(selects).map(([key,el])=>[key,el.value]));
  return furnitureSections(rows,{...filters,query:input.value});
 }
 reset();
 return {root,reset,results};
}
