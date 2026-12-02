import {mountCastActor} from './adventure-candidate-cast.js';

export function mountSparringCast(hero, enemy, characterId, {outfit, opponent}){
  const player=mountCastActor(hero,{kind:'hero',id:characterId,outfit});
  const foe=mountCastActor(enemy,opponent);
  const allies=new Map();
  for(const ally of hero.parentElement.querySelectorAll('.party-fighter[data-ally]')){
    allies.set(ally.dataset.ally,mountCastActor(ally,{kind:'ally',id:ally.dataset.ally}));
  }
  const team=[player,...allies.values()];
  return {
    begin(result){
      if(result.phase==='attack'){
        const striker=result.ally?allies.get(result.ally):player;
        striker?.play('attack');
        if(!result.correct)foe.play('defend');
      }else{
        foe.play(opponent.beast?'skill':'attack');
        if(result.correct)for(const member of team)member.play('defend');
      }
    },
    contact(result){
      if(!result.damage)return;
      if(result.phase==='attack')foe.hit?.();
      else if(!result.correct)player.hit?.();
    },
    settle(won){
      for(const member of team)member.play(won?'victory':'defeat');
      foe.play(won?'defeat':'victory');
    },
    dispose(){
      for(const actor of [...team,foe])actor.dispose();
    }
  };
}
