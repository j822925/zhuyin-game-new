import {decodeSceneImage} from './adventure-image.js';
import {HOME_STYLES,furnitureFor} from './data/home-furniture.js';
import {ZONE_SHOPS} from './data/zone-shops.js';
import {REFERENCE_ROOMS,referenceRoom} from './data/home-reference-plans.js';
import {planOwnedRoom,saveAlbumRoom,roomSignature} from './home-album-model.js';
import {preparePieces} from './home-piece-art.js';
import {prepareTurns} from './home-furniture-turns.js';
import {albumStyle,albumImage,frameFor} from './home-album-art.js';
import {drawItemPicture} from './adventure-item-picture.js';
import {ensureHomeArt,furnitureArtKeys} from './adventure-home-art.js';
import {ensureRoomShell} from './home-room-shells.js';
import {ensureWardrobeArt} from './adventure-wardrobe-art.js';
import {ForestScene} from './adventure-art.js';
import {ROOM_ENTRY,layoutKeyFor} from './adventure-model.js';
import {hasEnergy} from './adventure-food-model.js';
const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''});
const undo=new WeakMap();
const names={case:'玻璃展示高櫃',books:'矮書櫃',lounge:'大沙發',chair:'單人沙發',tv:'電視組',chest:'床尾收納',linen:'毛巾籃'};
export function openHomeReference(state,area,options={}){
 const {art={},save,done,player}=options;
 // The room editor and gallery use separate snapshots. Keep the exhibits
 // read-only here so a later room save cannot replay an older cabinet layout.
 const gallery=()=>(globalThis.ForestStudent?.currentState??state).gallery??null;
 const dialog=node('dialog');dialog.className='home-reference';dialog.setAttribute('aria-label','布置參考圖');
 const head=node('header'),title=node('h2','布置參考圖'),close=node('button',document.querySelector('.island-backpack[open]')?'回到物品':'回到布置');
 close.type='button';close.onclick=()=>dialog.close();head.append(title,close);
 const filters=node('nav');
 function selector(label,values,value){const wrap=node('label',label),select=node('select');select.setAttribute('aria-label',label);
   for(const [id,name] of values)select.add(new Option(name,id));
   select.value=value;select.onchange=()=>show();wrap.append(select);filters.append(wrap);return select;
 }
 const theme=selector('風格',HOME_STYLES.map(s=>[s.id,s.name]),albumStyle(state.wallpaper));
 const rooms=selector('空間',[['album','全屋圖鑑'],...Object.entries(REFERENCE_ROOMS)],'album');
 const photo=node('canvas'),caption=node('h3'),list=node('ul'),message=node('p'),actions=node('footer');
 const details=node('section'),stage=node('div');stage.className='reference-layout';details.append(caption,list);stage.append(photo,details);
 message.setAttribute('role','status');photo.setAttribute('role','img');
 let serial=0;
 function action(text,fn,primary=false){const b=node('button',text);b.type='button';if(primary)b.className='album-primary';b.onclick=fn;actions.append(b);return b;}
 function enter(room){rooms.value=room;show();}
 function paint(img,box=[0,0,img.naturalWidth,img.naturalHeight]){
   photo.width=box[2];photo.height=box[3];photo.getContext('2d').drawImage(img,...box,0,0,box[2],box[3]);
 }
 async function show(preview=false){
   const sample=preview==='sample';
   const current=++serial,style=theme.value,room=rooms.value,overview=room==='album';
   dialog.scrollTop=0;list.scrollTop=0;list.replaceChildren();actions.replaceChildren();message.textContent='';
   stage.classList.toggle('album-overview',overview);photo.width=1280;photo.height=800;photo.onclick=null;
   dialog.classList.remove('album-zoom');
   const label=HOME_STYLES.find(s=>s.id===style).name;
   photo.setAttribute('aria-label',label+'・'+(overview?'全屋圖鑑':REFERENCE_ROOMS[room]+(preview?'擺放預覽':'布置參考圖')));
   try{
     if(overview){
       for(const key of ['room','kitchen','bedroom','bathroom'])action(REFERENCE_ROOMS[key],()=>enter(key),key===area);
       const img=await albumImage(style);if(current!==serial)return;paint(img);
       photo.onclick=e=>{const r=photo.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;enter(y<.49?(x<.5?'room':'kitchen'):(x<.5?'bedroom':'bathroom'));};
       return;
     }
     const plan=referenceRoom(style,room),owned=planOwnedRoom(state,plan,player,gallery());
     const canUse=save&&room===area&&albumStyle(state.wallpaper)===style;
     const {missing,extra,move}=owned.needs;
     for(const id of plan.items){
       const selectedId=id==='honey-complete-lamp'&&owned.layout.some(p=>p.id==='lamp')?'lamp':id;
       const f=furnitureFor(selectedId),status=owned.status.get(id),row=node('li'),thumb=node('canvas'),text=node('span');
       thumb.width=200;thumb.height=170;thumb.setAttribute('aria-hidden','true');
       const shop=ZONE_SHOPS.find(z=>z.products.some(i=>i.kind==='furniture'&&i.id===id));
       const where=f.starter?'初始家具':(shop?.name||'家具店')+'　✦ '+f.price;
       const section=Object.keys(plan.sections).find(k=>plan.sections[k].includes(id));
       const extra=names[section]&&plan.sections[section][0]===id?names[section]+' · ':'';
       const note=({elsewhere:f.starter?'已擺在別處，請先收回':('已擺在別處，可收回或再買一件 · '+where),surface:'先準備檯面',blocked:'暫時無法放置'})[status];
       const name=node('strong',f.name+(status==='ready'?' ✓':''));
       const position=plan.layout.find(p=>p.id===id);
       const support=position?.on?'擺在'+furnitureFor(position.on).name+' · ':'';
       text.append(name,node('small',support+extra+(note||where)));row.append(thumb,text);list.append(row);
       void drawItemPicture(thumb,art,{kind:'furniture',id:selectedId,area:room,roomStyle:style}).catch(()=>thumb.remove());
     }
     caption.textContent=plan.title+'　'+owned.layout.length+'／'+plan.items.length;
     action('全屋圖鑑',()=>enter('album'));action('放大',e=>{
       e.currentTarget.textContent=dialog.classList.toggle('album-zoom')?'縮小':'放大';
     });
     if(room!=='corner'&&preview!==true)action(sample?'看原圖鑑':'看實際擺放',()=>show(sample?false:'sample'),!sample);
     if(!preview){
       if(canUse){
         const last=undo.get(state);
         if(last&&last.area===room&&owned.signature===last.after)action('復原上次布置',()=>{
           if(roomSignature(state,room,gallery())!==last.after||!hasEnergy(state)){message.textContent='房間有變動，請重新查看。';return;}
           const now=state[last.key];state[last.key]=last.before;
           if(save()!==true){state[last.key]=now;message.textContent='沒有存好，保留目前的布置。';return;}
           undo.delete(state);dialog.close();done?.();
         });
         if(owned.ok&&save)action('預覽我的布置',()=>show(true),true);
         const cost=[missing?'缺少的家具 ✦ '+missing:'',extra?'另買同款 ✦ '+extra+'（也可以先收回）':'',move?'初始家具需先收回 '+move+' 件':''].filter(Boolean).join('，');
         message.textContent=!hasEnergy(state)?'先吃點東西再布置。':cost?cost+'。'+(owned.ok?'可先擺已有的家具。':''):!owned.ok?'請先準備這間房的家具。':'圖鑑是設計原畫。預覽會顯示實際家具，每件都能獨立移動。';
       }else if(room!=='corner'&&save)message.textContent=room!==area?'到'+REFERENCE_ROOMS[room]+'就能照圖擺放。':'先在物品裡換上'+label+'風格。';
     }
     if(room==='corner'){
       const image=new Image();image.src='assets/home-guides-20261212/'+style+'-corner.webp';await decodeSceneImage(image);if(current===serial)paint(image);return;
     }
     if(!preview){const img=await albumImage(style);if(current===serial)paint(img,frameFor(style,room));return;}
     if(!sample)action('返回圖鑑',()=>show());
     const display=sample?plan.layout:owned.layout;
     const draft={...state,wallpaper:style,[layoutKeyFor(room)]:display};
     await Promise.all([ensureRoomShell(art,style,room),ensureHomeArt(art,['furniture',...furnitureArtKeys(display)]),room==='bedroom'?ensureWardrobeArt(art,style):null,
       preparePieces(art,display),prepareTurns(display)]);
     if(current!==serial)return;
     const renderer={area:room,editing:true,player:ROOM_ENTRY,reduced:{matches:true},art};
     ForestScene.prototype.renderRoom.call(renderer,photo.getContext('2d'),0,draft);
     if(sample){
       caption.textContent=plan.title+' · '+display.length+' 件';
       message.textContent='完整示範，不會購買或更動你的小屋。';
       if(canUse&&owned.ok)action('預覽我的布置',()=>show(true),true);
       return;
     }
     caption.textContent='我的'+REFERENCE_ROOMS[room]+'　'+owned.layout.length+' 件';
     message.textContent='只擺這間，花費 0 星幣。'+(owned.stored.length?'原有 '+owned.stored.length+' 件會收回物品欄。':'')+'其他房間不變。';
     action('確認布置',e=>{
       const before=state[owned.key];e.currentTarget.disabled=true;
       if(!saveAlbumRoom(state,plan,owned,save,player,gallery())){message.textContent='沒有變更，請返回圖鑑再試一次。';return;}
       undo.set(state,{key:owned.key,area:room,before,after:roomSignature(state,room,gallery())});
       dialog.close();done?.();
     },true);
   }catch{message.textContent='圖片暫時沒載入。';action('重試',()=>show(preview));}
 }
 dialog.append(head,filters,stage,message,actions);document.body.append(dialog);
 dialog.addEventListener('close',()=>{serial++;dialog.remove();},{once:true});
 dialog.addEventListener('keydown',e=>e.stopPropagation());dialog.showModal();show();close.focus();
}
