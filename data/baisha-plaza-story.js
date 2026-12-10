import {CONCEPT_BATTLES} from './concept-battle-catalog.js';
import {shoreEnemies} from './baisha-enemies.js';

export const empressCommission=[
 '你看，橋那頭有三點星光。我今早點的燈，只剩這三點還看得見。',
 '霧森鹿王一搖鹿角，白霧就纏上星燈。通梁的孩子連回家的路都找不到了。',
 '你願意帶引路星過橋，幫我點亮第一盞燈嗎？先讓大家看得見橋頭。'
];

// Mission IDs are also save and exhibit IDs. The cast only changes who the child meets.
const scenes={
 fog:{
   actor:'mist-stag',
   greeting:'霧森鹿王低下頭。兩枝鹿角之間，纏著三縷星光。「只要燈不亮，就沒有人走得出我的霧。」',
   aftermath:'鹿角上的星光落回燈裡。女帝指向岸邊：「看！這邊是榕根路，那邊是潮灘。更遠的地方，還要有人替我們探路。」'
 },
 bud:{
   actor:'vine-mantis',
   request:'我給每籃小苗都掛了名牌。藤蔓螳螂把它們纏成一團了！你能去通梁榕根路，把名牌掛回去嗎？',
   greeting:'藤蔓螳螂勾起一條藤。「你猜，哪張名牌才是這棵小苗的？」籃子被吊得更高了。',
   aftermath:'藤圈鬆開，名牌落在榕根旁。小苗的籃子也慢慢降到了地上。',
   ending:'名牌一掛好，小苗就送對了家。最後一籃要走石岔口，那裡的路石好像翻倒了。'
 },
 sand:{
   actor:'coral-captain',
   request:'小船怎麼歪了一邊？小蟹說，珊瑚海盜長拿走了繩上的浮子。你能去通梁潮灘幫牠找回來嗎？',
   greeting:'珊瑚海盜長把浮子頂在帽子上。「這頂帽子在海上也不會沉！」旁邊的小蟹急得直揮鉗子。',
   aftermath:'浮子從帽沿滾進沙裡。小蟹夾住繩頭，等你一起把小船繫好。',
   ending:'浮子繫好了！小船穩穩浮起來。小蟹爬到船頭，指著風旗坡上一面倒轉的旗。'
 },
 stone:{
   actor:'sandstone-tortoise',
   request:'送苗的孩子繞了三圈，又回到原地。砂岩巨龜把石岔口的路石翻了面。你能替孩子找回那三聲回音嗎？',
   greeting:'砂岩巨龜用背頂起路石，往地上一放。咚！回音竟然指向了來時的路。',
   aftermath:'巨龜把背上的最後一塊石頭放下。路石上露出三道朝海的小刻痕。',
   ending:'你把三道刻痕朝向海。咚、咚、咚，回音領著孩子走對了路，還驚動了夢灣裡一條小尾巴。'
 },
 sail:{
   actor:'storm-griffin',
   request:'暴風小獅鷲在風旗坡練飛，風旗被吹得一直打轉。船長還等著看風向，可以請你把旗轉向港口嗎？',
   greeting:'暴風小獅鷲拍一下翅膀，風旗就轉一圈。海上的船收起帆，誰也猜不出港口在哪邊。',
   aftermath:'翅膀停下來了。你握住垂下的旗繩，第一次聽清楚從港口吹來的風。',
   ending:'風旗對準港口，第一艘船靠岸了。船長喊：「貝棚怎麼沒歌聲？候船棚的岸燈也該點了！」'
 },
 shell:{
   actor:'pearl-shell',
   request:'你聽，後寮的貝鈴只剩空殼聲。珍珠貝精把鈴心的珍珠藏進殼裡了，能幫我找回最後一個音嗎？',
   greeting:'珍珠貝精把殼合得緊緊的。一顆珍珠在裡面滾動，發出很小、很亮的「叮」。',
   aftermath:'殼張開了，珍珠滾回貝鈴旁。你伸手一接，掌心裡還留著那個音。',
   ending:'叮！有了珍珠，貝鈴又能唱完整首歌。霧裡的人聽見了，也跟著哼起最後一句。'
 },
 whale:{
   actor:'nightmare-unicorn',
   request:'夢灣裡的小鯨一直在夢中繞圈。夢魘獨角獸把牠熟悉的搖籃曲變了調。能去找夢石，把歌唱回來嗎？',
   greeting:'夢魘獨角獸用角輕碰夢石。每當小鯨游到夢的出口，海浪就把牠送回起點。',
   aftermath:'獨角的影子淡去。夢石傳出兩個熟悉的音，小鯨在等你唱下一句。',
   ending:'你唱完搖籃曲，小鯨終於舒開尾巴，安心睡了。岸上的人沿著歌聲，走向瞭望岸。'
 },
 watch:{
   actor:'mirror-countess',
   request:'冰鏡女爵把暗礁照成一條平路。居民快走到瞭望岸了，請你在真正能走的地方插上安全旗。',
   greeting:'冰鏡女爵轉動手鏡，水裡多出一條亮路。你丟下一顆小石子，亮路竟濺起了水花。',
   aftermath:'鏡光一收，尖尖的暗礁露出水面。旁邊的石灘才是居民能走的路。',
   ending:'你插好安全旗，走得最慢的居民也過了岸。隊尾的孩子還回頭數了數，每一個人都在。'
 },
 port:{
   actor:'abyss-angler',
   request:'深海燈籠魚把頭上的光晃來晃去，末班船追著它繞圈。可以去後寮候船棚，替船長點起真正的岸燈嗎？',
   greeting:'深海燈籠魚往左游，末班船就往左轉。船上的人喊：「港口怎麼自己跑走了？」',
   aftermath:'搖晃的小光點沉入浪裡。候船棚的岸燈還立在原地，等你把它點亮。',
   ending:'岸燈亮起，末班船直直駛回碼頭。船長搖鈴三下，向還在霧裡的人報平安。'
 },
 deep:{
   id:'deep',name:shoreEnemies.deep.name,image:'assets/baisha-minions/deep.webp',
   request:'岸燈亮了，最後一隊人卻還沒回來。迷途霧蛟把潮道藏進了霧裡。你願意去找回信星盤，帶大家回家嗎？',
   greeting:'貝鈴忽然靜了。迷途霧蛟從浪裡昂起頭，一口氣吹出三條一模一樣的路。「哪一條，才是回家的路？」',
   aftermath:'你封住了迷途霧蛟，兩條假路化成了白霧。叮、叮、叮！順著貝鈴聲，你看見石頭上閃閃發亮的回信星盤。',
   ending:'你舉著星盤，等最後一位居民也跨過潮道。女帝收下回信，指向海面：「下次，換你帶我去中屯吧！」'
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
