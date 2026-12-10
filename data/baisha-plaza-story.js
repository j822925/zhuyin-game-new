import {CONCEPT_BATTLES} from './concept-battle-catalog.js';
import {shoreEnemies} from './baisha-enemies.js';
import {fogErrands} from './baisha-fog-errands.js';

export const empressCommission=[
 '你看，橋那頭有三點星光。我今早點的燈，只剩這三點還看得見。',
 '霧森鹿王一搖鹿角，白霧就纏上星燈。通梁的孩子連回家的路都找不到了。',
 '你願意帶引路星過橋，幫我點亮第一盞燈嗎？先讓大家看得見橋頭。'
];

// Mission IDs are also save and exhibit IDs. The cast only changes who the child meets.
const scenes={
 fog:{
   actor:'mist-stag',
   greeting:'哼！看見我鹿角上的三點星光了嗎？只要我不還，誰也別想走出這片霧！',
   challenge:['就你一個？我搖一下鹿角，你連自己的腳印都找不回來！','哼哼！就算你帶了夥伴，也贏不了我！一起在我的霧裡繞圈吧！哈哈哈！'],
   aftermath:'快看，那棵大榕樹露出來了！樹下是榕根路。再看海邊，那片淺淺的水就是潮灘。更遠的地方還有霧，我們先從這兩條路找起吧！'
 },
 bud:{
   actor:'vine-mantis',
   greeting:'想把名牌掛回小苗身上？先問問我這對大鉗子答不答應！',
   challenge:['你解一個結，我就再纏兩個。看誰的手快！','人多又怎樣？我的藤一拉，你們手上的名牌就全換了！'],
   aftermath:'藤圈鬆開，名牌落在榕根旁。小苗的籃子也慢慢降到了地上。',
 },
 sand:{
   actor:'coral-captain',
   greeting:'站住！這片潮灘歸我管。瞧，連拴船的浮子都在本船長的帽子上！',
   challenge:['想拿走浮子？先追上我的船再說吧！','都上船了？我才不還浮子。你們就抱著歪歪的小船打轉吧！'],
   aftermath:'浮子從帽沿滾進沙裡。小蟹夾住繩頭，等你一起把小船繫好。',
 },
 stone:{
   actor:'sandstone-tortoise',
   greeting:'咚！聽見了嗎？路石早被我翻過來了。跟著回音走，只會走回我面前！',
   challenge:['你儘管挑一條路。等你繞回來，我還在這裡等你！','分頭找路也沒用！我用龜殼一撞，每條路的回音都一樣！'],
   aftermath:'巨龜把背上的最後一塊石頭放下。路石上露出三道朝海的小刻痕。',
 },
 sail:{
   actor:'storm-griffin',
   greeting:'敢上我的風旗坡？我一拍翅膀，連風旗都得倒著指！',
   challenge:['抓緊你的帽子！下一陣風就讓你倒退三步！','排好隊了嗎？看我一陣風，把你們的隊伍吹成一團！'],
   aftermath:'翅膀停下來了。你握住垂下的旗繩，第一次聽清楚從港口吹來的風。',
 },
 shell:{
   actor:'pearl-shell',
   greeting:'聽，叮！最後一顆珍珠在我殼裡。少了它，貝鈴可就唱不完啦！',
   challenge:['你再靠近一步，我就把殼扣緊。看你去哪裡找那個音！','一起喊也沒用！你們喊得越響，我的殼就閉得越緊！'],
   aftermath:'殼張開了，珍珠滾回貝鈴旁。你伸手一接，掌心裡還留著那個音。',
 },
 whale:{
   actor:'nightmare-unicorn',
   greeting:'噓，小鯨正做著我編的夢。只要我改一個音，出口就會變成起點。',
   challenge:['你認得回去的路？閉上眼再看一次，它已經不在了！','想一起叫醒小鯨？我一碰夢石，你們的歌就會走調！'],
   aftermath:'獨角的影子淡去。夢石傳出兩個熟悉的音，小鯨在等你唱下一句。',
 },
 watch:{
   actor:'mirror-countess',
   greeting:'那條閃閃發亮的路漂亮吧？那是我的鏡子照出來的。敢踩上去嗎？',
   challenge:['看仔細了，小探險家。你猜鏡裡哪個我才是真的？','你們指的竟是同一條路？呵呵，那正是我要你們選的！'],
   aftermath:'鏡光一收，尖尖的暗礁露出水面。旁邊的石灘才是居民能走的路。',
 },
 port:{
   actor:'abyss-angler',
   greeting:'那艘船把我的燈當成岸燈了。看！我往左一游，它就離港口更遠了！',
   challenge:['想替船長帶路？嘿嘿，你分得出哪盞燈在岸上嗎？','再多雙眼睛也沒用！我一起一落，你們看見的港口就跑了！'],
   aftermath:'搖晃的小光點沉入浪裡。候船棚的岸燈還立在原地，等你把它點亮。',
 },
 deep:{
   id:'deep',name:shoreEnemies.deep.name,image:'assets/baisha-minions/deep.webp',
   greeting:'三條潮道，只有一條能回家。我一吐霧，連星盤都找不到北！',
   challenge:['想帶星盤回去？只要潮水再漲一次，你的腳印就全沒了！','帶了幫手又如何？猜錯一條路，你們就得一起留在我的霧裡！哈哈哈！'],
   aftermath:'你封住了迷途霧蛟，兩條假路化成了白霧。叮、叮、叮！順著貝鈴聲，你看見石頭上閃閃發亮的回信星盤。',
 }
};

const cast=new Map(CONCEPT_BATTLES.map(actor=>[actor.id,actor]));
for(const scene of Object.values(scenes)){
 if(!scene.actor)continue; // The last encounter uses the original shore art and motion.
 const actor=cast.get(scene.actor);
 scene.name=actor.name;
 scene.image=actor.image;
}
export const plazaStory=scenes;
for(const [id,errand] of Object.entries(fogErrands)){
 scenes[id].request=errand.ask(scenes[id].name);scenes[id].ending=errand.end;
}
