// Only this bounded depth is public. The temporary before/after anchor stays
// in the editor. On disk, array order resolves equal depths (also for copies).
export function layerFields(p){
 return !p?.on&&Number.isFinite(p?.layer)&&p.layer>=0&&p.layer<=800?{layer:p.layer}:{};
}

// A table and its contents are painted together. Rugs never hide chairs and
// wall decorations stay behind the floor. No coordinates or hit boxes move.
export function homeGroups(items,lookup){
 const groups=new Map();
 for(const item of items)if(!item.on){
  const f=lookup(item.id),band=f.wall?0:f.flat?1:2;
  const depth=band===2?(layerFields(item).layer??item.y):0;
  groups.set(item.id,{id:item.id,band,depth,items:[item]});
 }
 for(const item of items)if(item.on)groups.get(item.on)?.items.push(item);
 return [...groups.values()].sort((a,b)=>a.band-b.band||a.depth-b.depth);
}

// Pick the next overlapping neighbour in the requested direction. Ignore
// distant furniture, even if its feet happen to fall between these two.
export function layerNeighbours(groups,id,project){
 const at=groups.findIndex(g=>g.id===id);
 if(at<0)return {};
 const current=groups[at];
 const boxes=group=>group.items.flatMap(item=>{
  const r=project(item);
  return r.parts||[r];
 });
 const chosen=boxes(current);
 function find(step){
  for(let i=at+step;groups[i]?.band===current.band;i+=step){
   const touches=boxes(groups[i]).some(r=>chosen.some(s=>
    r.x<s.x+s.w&&s.x<r.x+r.w&&r.y<s.y+s.h&&s.y<r.y+r.h));
   if(touches)return groups[i];
  }
 }
 return {up:find(1),down:find(-1)};
}

export function previewLayer(placement,peer,up){
 if(!peer||placement.on||peer.id===placement.id)return;
 if(peer.band===2)placement.layer=peer.depth;
 placement.layerMove={id:peer.id,after:up};
}

// Insert immediately beside the target. Matching the target's depth gives
// exact one-step movement even for dozens of items on a common baseline.
export function insertAtLayer(row,item,placement,previous){
 const anchor=placement.layerMove;
 const index=anchor?row.findIndex(p=>!p.on&&p.id===anchor.id):-1;
 if(index>=0&&!item.on)row.splice(index+Number(!!anchor.after),0,item);
 else if(previous>=0)row.splice(previous,0,item);
 else row.push(item);
}

// A depth-only change must not run grid snapping or reorganise a full shelf.
export function onlyLayerChanged(item,placement){
 return !!(item&&placement.layerMove&&!item.on&&!placement.on&&item.x===placement.x&&item.y===placement.y&&
  (item.facing||'front')===(placement.facing||'front')&&item.mount===placement.mount&&item.turn===placement.turn);
}
