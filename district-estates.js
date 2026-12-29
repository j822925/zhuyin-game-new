// Each site is measured from its own hand-painted community background.
// Coordinates are percentages of the world, never of the viewport.
export const districts={
 bud:{names:['花藤小屋','雙簷花窗屋','花冠樹屋'],sites:[[63,88,21,30],[87,48,16.5,23]],wall:452,theme:'花園晨光',color:'#9f5045',paper:'#fff2df'},
 stone:{names:['紅瓦石厝','燕尾雙院','望海閣'],sites:[[81,61,20,24],[42,28,17,22]],wall:446,theme:'石牆海景',color:'#985033',paper:'#fff0d8'},
 sand:{names:['椰風藍屋','珊瑚竹亭','紅杉高腳屋'],sites:[[55,62,22,29],[38,37.5,18,25]],wall:394,theme:'椰風竹簾',color:'#146e71',paper:'#fdf2ce'},
 sail:{names:['向日葵屋','船匠工坊','揚帆船屋'],sites:[[62.5,87,21,27],[65.5,63,16,20]],wall:388,theme:'船窗望帆',color:'#2d5376',paper:'#eaf4fb'},
 shell:{names:['珍珠窗屋','扇貝花房','海螺閣'],sites:[[27.7,77,25,34],[82,36,18,24]],wall:425,theme:'貝殼花窗',color:'#925782',paper:'#ffedf8'},
 whale:{names:['暖燈草屋','紫藤鯨居','金鯨燈閣'],sites:[[48,79,19,25],[71.5,72,17.8,22.5]],wall:430,theme:'鯨燈月夜',color:'#2f5576',paper:'#e7f4fa'},
 watch:{names:['徽章石屋','星旗樓','玄岩城堡'],sites:[[33,84,17,24],[67.5,66,14.5,20]],wall:437,theme:'星旗堡壘',color:'#46516d',paper:'#f9eddb'},
 port:{names:['紅瓦街屋','拱廊花宅','燈塔之家'],sites:[[73.5,42,16.5,21],[50,31,17,22]],wall:466,theme:'夕陽港灣',color:'#9c4c25',paper:'#fff0dd'},
 bridge:{names:['星空木屋','月牙書屋','觀星臺'],sites:[[37,88,18,24],[58,58,15,20]],wall:420,theme:'星穗長夜',color:'#364373',paper:'#f1eeff'},
 deep:{names:['玫瑰晶屋','粉晶花殿','虹光琉璃宮'],sites:[[63,84,22,28],[36,72,18,24]],wall:391,theme:'紫晶月色',color:'#784780',paper:'#fff0fa'}
};
export const asset=(id,look='room')=>'assets/district-homes-v1/'+id+'-'+look+'.webp';
export function position(el,id,i){
 const [x,y,w,h]=districts[id].sites[i];
 Object.assign(el.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});
 return el;
}
export function node(tag,css='',text=''){
 const n=document.createElement(tag);n.className=css;
 if(text!=='')n.textContent=text;
 return n;
}
export function btn(label,action,css='',aria=label){
 const b=node('button',css,label);
 b.type='button';b.setAttribute('aria-label',aria);
 b.onclick=action;
 return b;
}
export function pic(src,name='',css=''){
 const p=node('img',css);
 p.alt=name;p.draggable=false;p.src=src;
 return p;
}
export function coins(amount){
 const span=node('span','dh-stars','★ '+amount);
 span.setAttribute('aria-label',amount+' 星幣');
 return span;
}
export function readableError(e){
 const messages={
  forest_tab_changed:'另一個分頁更新了進度，請重新進入探險島。',
  not_available:'這個帳號暫時不能在這裡蓋房子。',
  forest_closed:'老師暫停開放探險島了。',
  login_required:'請回學習廣場重新登入。',
  pending_save:'還在同步探險進度，請稍後再試。',
  insufficient_stars:'星幣還不夠，先去練習吧！',
  price_changed:'價錢更新了，請重新看屋。',
  changed:'這間房子有新進度，請重新查看。',
  already_owned:'這塊地已經蓋好房子了。',
  full:'這間房子的家具已滿。',
  balance_changed:'星幣有新進度，請再確認一次。',
  invalid_layout:'有件家具擺不下，請移一下位置。',
  writes_disabled:'暫停存檔，請稍後再試。'
 };
 return messages[e?.message]||'暫時連不上，請再試一次。';
}
