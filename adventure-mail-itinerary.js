import {postRoute,postScenes,lampGuide} from './data/baisha-mail-story.js';
import {zoneById} from './data/adventure-zones.js';
import {stageFor} from './adventure-baisha-mail-run.js';

// Cursor indices in the existing saved final letter sequence. Never insert
// extra steps into that list: returning players must keep their place.
export function finalStop(c){
 if(c.quests.deep!=='done'||c.ended)return null;
 const cursor=c.steps.ending||0;
 return cursor>=13?'shell':cursor>=8?'port':'home';
}

export function itinerary(c,eligible,area){
 if(!eligible)return '先和星風島的十位守護者交朋友，集滿十張好友卡。';
 if(c.mail.stage==='new')return c.letterIntro?'到送信小屋門前，聽阿橘說說發生了什麼事。':'到星風島大地圖上的送信小屋找阿橘。';
 if(c.mail.stage==='search')return [
  '找找阿橘遺失的兩封信。一封蓋著葉印，一封畫著小螃蟹。',
  '已經找到葉印信了。再找找畫著小螃蟹的信吧。',
  '已經找到小蟹信了。再找找蓋著葉印的信吧。',
  '兩封信都找到了！回送信小屋找阿橘吧。'
 ][c.mail.letters];
 if(c.ended)return '信都送到了。下次散步時，可以到送信小屋找阿橘。';
 if(c.phase==='promise')return '到星風島的星門長橋找星翼女帝，向她借晨星燈。';
 if(!c.bridgeReady)return '沿著星門長橋走到橋的另一頭，和阿橘一起看明信片。';
 const abroad=c.island==='baisha';
 const home=abroad?(area==='shore'?'走到星門長橋，回星風島。':'從入口走回月沙島大地圖，再過星門長橋，回星風島。'):'';
 const outward=abroad?'':'走過星門長橋，到月沙島。';
 if(c.battle)return outward+'到'+postScenes[c.battle.id].place+'，走近妖怪，繼續挑戰。';
 const stop=finalStop(c);
 if(stop==='home')return home+'回送信小屋，把大家寫的信交給阿橘。';
 if(stop==='port')return outward+'到暖燈碼頭的岸燈旁，和大家一起吃飯。';
 if(stop==='shell')return outward+'到貝鈴亭的瓜田找兩姊妹。';
 const active=postRoute.filter(id=>['item','active'].includes(stageFor(c,id)));
 const tasks=active.filter(id=>stageFor(c,id)==='item');
 if(tasks.length){
  const task=postScenes[tasks.includes(area)?area:tasks[0]];
  return outward+'到'+task.place+'，找找'+task.thing+'。'+task.task+'。';
 }
 const known=active.filter(id=>c.met.includes(id)||c.lamps.includes(id));
 const next=known.includes(area)?area:known.includes(c.held)?c.held:known[0];
 if(next){
  if(c.held===next)return outward+'提著星燈，到'+postScenes[next].place+'找妖怪。';
  const z=zoneById(lampGuide(next));
  return home+'到'+z.name+'找'+z.boss+(c.lamps.includes(next)?'換燈。':'借星燈。');
 }
 const places=active.map(id=>postScenes[id].place);
 if(places.length>1)return outward+'可以先去'+places.slice(0,-1).join('、')+'，也可以先去'+places.at(-1)+'。看看妖怪身上亮著什麼圖案。';
 return outward+'到'+(places[0]||postScenes.fog.place)+'，看看妖怪身上的光。';
}
