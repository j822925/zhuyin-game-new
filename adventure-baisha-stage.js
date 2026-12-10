import {fitPartyFighters} from './adventure-party-art.js';

// The cairn fills the left middle distance in the painted field. Put the stag's
// hoof pivot below its base, or on the foreground of the cropped portrait stage.
export function stagBox(layout,panel,width,height,topStage){
 const lane=topStage?width*.49:layout.player.x<panel.left?layout.player.x-layout.player.width*.65:panel.left;
 const ground=topStage?panel.top-7:height*.87;
 const size=Math.max(1,Math.min(layout.foe.height,ground-5,lane-12));
 const x=Math.max(3,Math.min(lane-size-4,lane*.56-size/2));
 return {x,y:Math.max(1,ground-size),width:size,height:size};
}
export function hoofShadow(ctx,{x,y,height:h}){
 ctx.save();ctx.translate(x,y+1);ctx.scale(h*.38,Math.max(2,h*.038));
 const fade=ctx.createRadialGradient(0,0,0,0,0,1);
 fade.addColorStop(0,'rgba(45,43,28,.40)');fade.addColorStop(.52,'rgba(48,45,25,.24)');fade.addColorStop(1,'rgba(52,47,28,0)');
 ctx.fillStyle=fade;ctx.fillRect(-1,-1,2,2);ctx.restore();
}

// Lay out the actual nodes. The still-image fallback and the animated painters
// consequently use the same front and reserve positions, even after rotation.
export function placeParty(hero,team,front,player,card){
 const put=(node,x,y,w,h)=>Object.assign(node.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
 put(hero,player.x,player.y,player.width,player.height);
 hero.dataset.partySlot='front';
 if(!team)return;
 const allies=[...team.querySelectorAll('.party-fighter')];
 for(const node of allies){node.style.removeProperty('width');node.dataset.partySlot='reserve';}
 fitPartyFighters(team,player,card.top,card.left,card.right,0);
 const lead=allies.find(n=>n.dataset.ally===front);
 if(!lead)return;
 const h=parseFloat(lead.style.height);
 put(hero,parseFloat(lead.style.left),parseFloat(lead.style.top),h*120/144,h);
 put(lead,player.x,player.y,player.width*120/144,player.height);
 lead.dataset.partySlot='front';hero.dataset.partySlot='reserve';
}
