import {plazaStory} from './baisha-plaza-story.js';

// The original shore cast has different bodies and tricks. Both paths meet the same final dragon.
const original={
 fog:['這片霧聽我的！想點亮星燈？看我一口氣把光捲走！','你跟得上我的霧嗎？轉個彎，你就找不到橋了！','夥伴再多也沒用！我把霧捲成圈，你們就繞到天黑吧！'],
 bud:['噓，聽見翅膀的聲音了嗎？那些名牌，早讓我的絲纏住了！','你解得開第一張，也解不開最後一張！','一起來也好！看我的絲把每個結再纏一圈！'],
 sand:['別找了！小船的浮子在我鉗子底下，這片沙灘的寶貝都歸我！','想跟我比誰挖得快？等你挖到底，我早就換地方了！','盡管一起挖吧！等潮水一來，你們連沙洞都找不到！'],
 stone:['聽到了嗎？當然沒有！路石的回音，全被我鎖進石甲裡了！','你再跺一次腳試試？這條岔路才不會回答你！','你們一起喊也白費力氣！有我在，回音就出不來！'],
 sail:['敢跟我的翅膀比快？連山坡上的風旗都得聽我的！','旗子指哪你就往哪走？哈哈，那你可要一直後退囉！','排成一隊也站不穩！我的逆風馬上就到！'],
 shell:['別敲了！那個最亮的音早被我吞了，就藏在這圈螺殼裡！','豎起耳朵吧。你聽得到，偏偏就是拿不到！','你們就算一起唱，也補不回我吞掉的那個音！'],
 whale:['看，小鯨又游回來了！我編的夢，一圈裡頭還有一圈。','想鑽進來找牠？小心你自己也找不到出口！','你們儘管牽緊手，一起闖進我織好的夢吧！'],
 watch:['瞭望岸的暗礁都被我的霧藏好了。眼前那條亮路，你敢信嗎？','你的安全旗要插在哪裡？可別一腳踏進浪裡！','讓夥伴幫你看也沒用！只要我甩甩尾巴，暗礁就不見了！'],
 port:['岸燈的光在我背上！船長跟著我，就永遠也靠不了岸！','想追回這道光？先看看下一道浪把我送到哪兒吧！','你們都盯著我吧！我一潛下去，看誰還認得港口！']
};
export function foeLines(id,opponent,partySize=0){
 const scene=opponent||(id==='deep'&&plazaStory.deep);
 const [greeting,solo,team]=scene?[scene.greeting,...scene.challenge]:original[id];
 return [greeting,partySize>0?team:solo];
}
