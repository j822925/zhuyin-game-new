import {currentClass} from './class-context.js?v=20261023-exam1';
function attach(){
 const home=document.querySelector('#home');
 const label=home?.querySelector('.setup #seat')?.closest('label');
 if(!label)return;
 if(window.schoolTeacherPreview||new URL(location.href).searchParams.get('demo')==='1'){observer.disconnect();return;}
 const dest=(file,version='20261221-class3')=>file+'?class='+encodeURIComponent(currentClass)+'&v='+version;
 if(!home.querySelector('#classroom-bell-entry')){
   const style=document.createElement('style');
   style.textContent=`
    #home .setup #classroom-bell-entry,#home .setup #little-clock-entry,#home .setup #whiteboard-entry,#home #classroom-home-entry{
     display:inline-flex;align-items:center;justify-content:center;gap:6px;text-decoration:none;box-sizing:border-box;
     padding:4px 14px;border-radius:18px;background:#fff2bd;color:#62441c;min-height:50px;
     font-size:18px;font-weight:800;border:2px solid #dfb360;box-shadow:inset 0 2px #ffffef,0 4px #c69d58;touch-action:manipulation}
    #home #classroom-home-entry{background:#fffbef;color:#5d4a78;border-color:#c6afd5;box-shadow:0 4px #b396c7;min-height:60px;width:100%;grid-column:1/-1;font-size:22px;margin:2px 0 5px}
    #home #classroom-bell-entry:active,#home #classroom-home-entry:active{transform:translateY(3px)}
    #home .setup #whiteboard-entry{background:#e1f4ec;border-color:#81b6a5;color:#285849;box-shadow:inset 0 2px #fff,0 4px #79a394}
    #home .setup #little-clock-entry{background:#e8f4ff;border-color:#9fbdda;color:#265272;box-shadow:inset 0 2px #fff,0 4px #88aabc}
    #home .setup #little-clock-entry:active,#home .setup #whiteboard-entry:active{transform:translateY(3px)}
    @media(max-width:790px){#home .setup:has(#whiteboard-entry){gap:10px}#home .setup #whiteboard-entry,#home .setup #classroom-bell-entry{padding:4px 9px}}
    @media(max-width:620px){#little-clock-entry span,#whiteboard-entry span{display:none}}
    @media(max-width:620px){#home .setup:has(#classroom-bell-entry){gap:10px}#home .setup #classroom-bell-entry{padding:4px 9px}#classroom-bell-entry span{display:none}}
   `;
   document.head.append(style);
   const bell=document.createElement('a');bell.href=dest('classroom-bell.html');bell.id='classroom-bell-entry';bell.setAttribute('aria-label','搶答鈴');
   bell.innerHTML='<img alt="" width="34" height="34" src="classroom-bell.svg"><span>搶答鈴</span>';
   const board=document.createElement('a');board.href=dest('whiteboard.html','20261222-board1');
   board.id='whiteboard-entry';board.setAttribute('aria-label','小白板');
   board.innerHTML='<img alt="" width="34" height="34" src="whiteboard.svg"><span>小白板</span>';
   const clock=document.createElement('a');clock.href=dest('little-clock.html','20261223-clock1');
   clock.id='little-clock-entry';clock.setAttribute('aria-label','小時鐘');
   clock.innerHTML='<img alt="" width="34" height="34" src="little-clock.svg"><span>小時鐘</span>';
   label.before(board,clock,bell);
 }
 const row=home.querySelector('#island-challenge .island-battle-links');
 if(!row&&!home.hasAttribute('data-plaza-ready'))return;
 if(!home.querySelector('#classroom-home-entry')){
   const quiz=document.createElement('a');quiz.id='classroom-home-entry';quiz.href=dest('classroom.html');
   quiz.innerHTML='<span aria-hidden="true">🙋</span> 加入全班問答';
   if(row)row.after(quiz);else label.closest('.setup').after(quiz);
 }
 observer.disconnect();
}
const observer=new MutationObserver(attach);
observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-plaza-ready']});
attach();
