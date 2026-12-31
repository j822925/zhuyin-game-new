import {HARBOR_ZONES} from './harbor-model.js';
import {neighborhoods,neighborhoodArt} from './data/island-neighborhoods.js';
import {outfitAsset,residentRole} from './data/island-wardrobe.js';
import {tag,button,icon} from './harbor-icons.js';
import {playStory} from './harbor-quest-games.js';

export const stories={
 bud:['花芽原野','小徑花籃','🌼','村裡要辦花節了。照著花卡，幫我把花放進籃子吧！','好香呀！我把花籃送去生活舖囉。'],
 stone:['咕咕石巷','石鈴小路','🪨','送貨的車要到玩具店。轉一轉石板，接通小路吧！','石鈴響了，玩具平安送到！'],
 sand:['暖沙灣','浮標引航','🛟','潮水來了。從一號開始，依照數字點浮標，帶船回家。','小船進灣了，謝謝你帶路！'],
 sail:['風帆草原','海風傳球','⚽','竹灣的風好大。看看風往哪裡吹，把球踢向那一面球門。','球進了！下次一起來草原踢球。'],
 shell:['銀貝潮灘','貝殼配對','🐚','退潮了！翻開沙子，找出一模一樣的海邊寶物。','每一對寶物都找到朋友了。'],
 whale:['鯨夢洞','鯨燈回音','🐳','小鯨魚想聽回音。看燈亮的順序，跟著點一次。','小鯨魚聽到熟悉的歌，睡著了。'],
 watch:['玄潮守望','守望路標','🪧','潮水沖走了路牌！看著地圖，指引我繞過岩石到城堡。','送信隊能平安回城了。'],
 port:['暮光燈港','燈塔守夜','🏮','漁船要回港了。點一盞燈，旁邊的燈也會跟著變。讓燈全部亮起來吧！','燈火照亮了港口，船都回來了。'],
 bridge:['星門長橋','星穗連線','🌟','橋上的星圖不見了。從發光的星星開始，照著小圖把星星連起來。','星星又在橋上閃閃發光了！'],
 deep:['幻潮深境','紫潮月石','🌙','水面浮出一輪月亮。照著月影選出石頭，拼回月亮吧！','月光映在海面上，真美。']
};
function portrait(id,sprite=neighborhoods[id].sprite){
 const node=tag('img','hb-resident'),role=residentRole(sprite);
 if(!role){
  const figure=tag('span','hb-resident');
  figure.style.background='url("assets/resident-homes/walk-'+sprite+'.webp") 0 0 / 500% 300% no-repeat';
  return figure;
 }
 node.alt='';node.draggable=false;node.src=outfitAsset(role.id,'portrait');
 node.onerror=()=>node.replaceWith(tag('span','hb-resident',stories[id][2]));return node;
}
function say(text){
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return false;
 const channel=window.speechSynthesis;channel.cancel();
 const request=new SpeechSynthesisUtterance(text);
 request.lang='zh-TW';request.rate=.86;
 const preferred=channel.getVoices().find(v=>/^zh[-_]TW/i.test(v.lang));
 if(preferred)request.voice=preferred;
 channel.speak(request);return true;
}
export function missionBook(kit,errand){
 kit.page('十區集章冊',()=>visit(kit,errand),'book');
 const list=tag('div','hb-passport');
 const done=kit.done(),caption=tag('div','hb-pass-title');
 caption.append(tag('strong','',done.length===10?'旅程完成！':'到各區找居民聊天'),tag('span','',done.length+' / 10'));
 for(const [i,id] of HARBOR_ZONES.entries()){
  const [region,title,emblem]=stories[id],seen=done.includes(id);
  const card=tag('div','hb-stamp');card.setAttribute('role','img');card.dataset.zone=id;
  card.dataset.earned=String(seen);card.setAttribute('aria-label',region+' '+title+(seen?' 已集章':''));
  const pic=tag('span','hb-stamp-pic');pic.append(portrait(id));
  const spot=tag('span','hb-stamp-mark',seen?emblem:String(i+1));
  spot.setAttribute('aria-hidden','true');
  card.append(pic,spot,tag('small','',region),tag('strong','',title));
  list.append(card);
 }
 kit.body.append(caption,list);
}
export function visit(kit,errand){
 const {zone,resident,sprite}=errand;
 if(!HARBOR_ZONES.includes(zone))return;
 const [region,title,emblem,request,thanks]=stories[zone],n=neighborhoods[zone];
 kit.page(region,null,'quest');
 const trip=kit.seq;
 let dispose,ownVoice=false;
 const view=tag('div','hb-visit');view.dataset.zone=zone;
 view.style.backgroundImage='linear-gradient(#1239561a,#102c506b),url("'+(errand.homeArt||neighborhoodArt(zone,true))+'")';
 kit.body.append(view);
 const stop=()=>{if(ownVoice)window.speechSynthesis?.cancel();ownVoice=false;};
 kit.leave(()=>{stop();dispose?.();});
 function listen(text){try{if(ownVoice&&speechSynthesis.speaking){stop();return;}ownVoice=say(text);if(!ownVoice)throw Error();}catch{kit.toast('這台裝置暫時沒有朗讀聲音。');}}
 function talk(earned=false){
  dispose?.();dispose=null;stop();
  const line=earned?thanks:request;
  const chat=tag('div','hb-chat'),side=tag('div','hb-chat-person'),words=tag('div','hb-chat-lines');
  side.append(portrait(zone,sprite),tag('strong','',resident||n.resident));
  const top=tag('div','hb-chat-title');
  top.append(tag('span','',earned?'集章成功　'+kit.done().length+' / 10':n.name),button('聽一聽','sound',()=>listen(line),'hb-listen'));
  words.append(top,tag('h3','',emblem+' '+title),tag('p','',line));
  const row=tag('div','hb-chat-row');
  const done=kit.done().includes(zone);
  row.append(button(done?'再玩一次':'接受委託',done?'retry':'next',start,earned?'':'hb-primary'),
   button('看集章冊','book',()=>missionBook(kit,errand),earned?'hb-primary':''));
  words.append(row);chat.append(side,words);view.replaceChildren(chat);
 }
 function start(){
  stop();dispose?.();view.replaceChildren();
  const panel=tag('div','hb-mini'),bar=tag('div','hb-mini-head');
  bar.append(tag('strong','',emblem+' '+title),button('聽玩法','sound',()=>listen(request),'hb-listen',true),button('重來','retry',start,'hb-listen'));
  const area=tag('div','hb-puzzle'),hint=tag('p','hb-task-hint');hint.setAttribute('role','status');
  panel.append(bar,area,hint);view.append(panel);
  dispose=playStory(zone,area,hint,()=>{
   if(kit.seq!==trip)return;
   if(kit.stamp(zone))talk(true);
   else kit.toast('這次還沒有蓋章，請確認存檔。');
  });
 }
 talk();
}
