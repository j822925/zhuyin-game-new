const cast = {
 female: '花瓣精靈 海泡精靈 月光精靈 彩虹精靈 森林精靈 星河織夢師 泡光領航員 耳語夢巡者 歐若拉燈使 歐泊月姬 花冠之主 耀沙守衛 銀貝女王 星翼女帝 花苗照顧員 編籃師傅 風鈴師 縫帆師 貝殼畫家 菇園主人 繡旗師 觀星員 彩窗工匠 音樂盒師 奶糖貓',
 male: '峨岩小巨人 疾風足球員 海洋探險家 蒼葉劍士 星航太空人 石堡公爵 風帆騎士 鯨冠法師 玄潮守護者 提燈船長 幻潮龍皇 郵差阿橘 捲霧獸 荷葉蛙 蜂蜜熊 星夜貓頭鷹 冰糖企鵝 太陽獅 藍盾機甲 磨坊主人 石匠 浮標畫師 船匠 珍珠收藏家 鯨燈工匠 木雕師 修燈師 鐘錶師 星圖師'
};
export const dialogueCast=new Map(Object.entries(cast).flatMap(([voice,names])=>names.split(' ').map(name=>[name,voice])));
export function dialogueVoice(name=''){
 return dialogueCast.get(name.replace(/^👑\s*/,'').split(/、| · /)[0])||'female';
}
export function invitationReply(outcome,level){
 switch(outcome){
  case 'level': return '我的招式很有威力，我怕一不小心傷到你。等你練到 '+level+' 級，我們就一起出發！';
  case 'joined': return '好呀！我跟在你後面。輪到我時，你答對題目，我就來出招！';
  case 'already': return '我已經在你的隊伍裡了，一起出發吧！';
  case 'full': return '隊伍裡已經有兩位朋友了。你想讓誰先回家休息？';
 }
}
export const partyGoodbye='啊，這麼晚了！我也該回家了。下次出發，記得來找我喔！';
export function cueId(voice,text){
 let hash=2166136261;
 for(const char of text.normalize('NFC').replace(/\s+/g,''))hash=Math.imul(hash^char.codePointAt(0),16777619);
 return (voice==='male'?'m-':'f-')+(hash>>>0).toString(36);
}
