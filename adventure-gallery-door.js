const door=document.createElement('button');
door.type='button';door.className='gallery-kitchen-door';door.textContent='展示室 ›';door.hidden=true;
const stage=document.getElementById('map-stage'),world=document.getElementById('world');
stage.append(door);
const sync=()=>{door.hidden=world.dataset.area!=='kitchen'||!globalThis.ForestStudent?.currentState;};
let area='';
new MutationObserver(()=>{if(area!==world.dataset.area){area=world.dataset.area;sync();}}).observe(world,{attributes:true,attributeFilter:['data-area']});
sync();
door.onclick=async()=>{
 if(door.disabled||world.dataset.area!=='kitchen')return;
 door.disabled=true;
 try{
  const mod=await import('./adventure-gallery.bundle.js?v=20261129-gallery1');
  await mod.openGallery(globalThis.ForestStudent);
 }catch{door.textContent='重新開啟展示室';}finally{door.disabled=false;}
};
