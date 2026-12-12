import {heroDetailEnabled,loadHeroDetail,detailContext} from './adventure-hero-detail.js';
const folder = 'assets/island-battle-cast-20261202-v2/';
const wardrobeFolder = 'assets/island-battle-cast-20261202-v3/';
const minions = ['field-sprout','field-pebble','field-crab','field-cloud','field-snail','field-calf'];
const duration = {idle:2300, attack:1030, defend:1050, skill:1390, hurt:760, victory:1080, defeat:1080, defeated:1080};

// Load only the actors and outfits used in this fight.
const group = name => import(new URL((['companions','residents'].includes(name)?wardrobeFolder:folder)+name+'/index.js',document.baseURI).href);
export async function prepareCastDrawing(actor) {
  let draw,id,options={}, detail=null, standard=null, adapted=null, lastContext=null;
  if(actor.kind==='hero'){
    const api=await group('companions');
    id=actor.id;
    const role=api.companions.find(r=>r.id===id);
    if(!role)return null;
    const outfit=actor.outfit;
    if(!outfit||outfit===id+'-original'||(id==='rabbit'&&outfit==='daisy'))options.outfit='base';
    else if(outfit===id+'-a'||outfit===id+'-b')options.outfit=outfit.slice(-1);
    else if(outfit===id+'-resident' && Object.hasOwn(role.outfits,'resident'))options.outfit='resident';
    else if(['gardener','rabbit-strawberry','rabbit-wedding','fox-postman','fox-stars','fox-suit','bear-baker','bear-orchard','bear-gentleman'].includes(outfit)){
      await import(new URL(wardrobeFolder+'companions/legacy-outfits.js',document.baseURI).href);
      if(!Object.hasOwn(role.outfits,outfit))return null;
      options.outfit=outfit;
    }
    else if(Object.hasOwn(role.outfits,outfit))options.outfit=outfit;
    else return null;
    const prepared=await api.prepareCompanion(id,{...options,side:'hero'});draw=api.drawCompanion;
    if(heroDetailEnabled(actor)){standard=prepared.image;void loadHeroDetail(id,options.outfit).then(value=>{detail=value;});}
  }else if(actor.kind==='ally'){
    const api=await group('residents');
    id='npc-street-'+actor.id;
    await api.prepareResident(id,{side:'hero'});draw=api.drawResident;
  }else if(actor.kind==='plaza'){
    const api=await group('plaza');
    id='plaza-'+actor.id;
    await api.preparePlaza(id);draw=api.drawPlaza;
  }else if(actor.kind==='shore'){
    const api=await import(new URL('assets/baisha-battle-motion-v1/index.js',document.baseURI).href);
    id='baisha-'+actor.id;
    await api.prepareShore(id);draw=api.drawShore;
  }else if(actor.kind==='local'&&actor.zone==='local-forest'&&actor.id==='mushroom'){
    const api=await group('village');
    id='village-mushroom';
    await api.prepareShore(id);draw=api.drawShore;
  }else{
    const api=await group('islanders');
    switch(actor.kind){
      case 'guardian':id='guardian-'+actor.id+(actor.beast?'-beast':'');break;
      case 'mob':id=minions[actor.id];break;
      case 'local':id='grove-'+actor.id;break;
      case 'study':id='study-'+actor.id;break;
      default:return null;
    }
    if(!id)return null;
    await api.prepareIslander(id);draw=api.drawIslander;
  }
  const ally=actor.kind==='hero'||actor.kind==='ally';
  return {draw(ctx,{action,elapsed,clock,reduced,size,body,anchor,target}){
    const t=action==='idle'?(clock%duration.idle)/duration.idle:Math.min(1,elapsed/duration[action]);
    const height=body*(actor.kind==='hero'?.86:.94);
    const ground=size*.88-body*(actor.kind==='hero'?.04:.01);
    if(detail && lastContext!==ctx){lastContext=ctx;adapted=detailContext(ctx,standard,detail);}
    const frame=draw(adapted||ctx,id,{...options,action:action==='defend'?'guard':action,side:ally?'hero':'enemy',
      t:reduced&&action!=='idle'?(action==='defeat'||action==='defeated'?1:.52):t,clock:reduced?0:clock/1000,
      x:anchor?.x??size*.5,y:anchor?.y??ground,height:anchor?.height??height,target,reducedMotion:reduced,reduced,effects:!reduced});
    if(frame===false)throw Error('Actor could not paint its frame');
  }};
}
