import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {ADVENTURE_ATLASES,measuredCells} from '../data/adventure-atlas-cells.js';
import {adventureMediaUrl} from '../adventure-media.js';

const images={
 "rabbit-cohesive-v3.png": "55b33ed01c43baa2ee568f578bcfe315b62d5606c84c84fa2efdf28b7c43e217",
 "forest-atlas-v1.png": "e3125bfc5f8edf6ea1a2e1d8dd17276d3471d5112c2c3c5c9e28cd7a567eb8cd",
 "furniture-v2.png": "477be4412592bdd43a3480c27efe3c740330bb66a2cd08b8e9a5c284b3425681",
 "rabbit-daisy-walk-v1.png": "eb9d5dd43df525255a11f1c30fc00849e944db0215d7058c445c575151bb3b22",
 "rabbit-daisy-side-eight-v4.png": "1092c40cf8dfe123a9443b67e075ca07f2785b6e08b8dc516e381084c12318c6",
 "rabbit-daisy-front-back-walk-v1.png": "126748367c8fe4d9a5952cc3503e1478ea6e1cc46dfe0d180dec48c40268d8de",
 "farm-pond-atlas-v2.png": "4d4c94e6d6c4fa0fe3262663d352ebff4686f17948cc7a80d575b23782024cd8",
 "pond-fish-atlas-v1.png": "87f9aa3e6534c51926edd24f77a082d2f3a403182812c2036bc58dc416a39ef1",
 "seedling-painted-v1.png": "5da31d845fe2701d3f379e2a65ae4c436830bdc03bda6e30c301be1ae8230b26",
 "cooking-atlas-v1.png": "52f5906b9a6870f799f3264eb2c089434c10cc7fe0f852465b44c68beb20abf7"
};

test('startup atlas bounds and collar anchors match the measured, unchanged art',()=>{
 let count=0,anchors=0;
 for(const [source,hash] of Object.entries(images)){
  const url=adventureMediaUrl('assets/adventure-prototype/'+source);
  const {width,height,columns,rows}=ADVENTURE_ATLASES[url];
  const data=readFileSync(new URL('../'+url,import.meta.url));
  assert.equal(createHash('sha256').update(data).digest('hex'),hash,url);
  const cells=measuredCells(url,{width,height},columns,rows,false);
  assert.equal(cells.length,columns*(rows.length-1));
  for(const c of cells){
   assert.ok(c.x>=0&&c.y>=0&&c.w>0&&c.h>0&&c.x+c.w<=width&&c.y+c.h<=height);
   if(c.neck!=null){
    assert.ok(c.neck>0&&c.neck<c.h&&c.neckCenter<=c.w&&c.headWidth>0&&c.headCenter<=c.w);
    anchors++;
   }
   count++;
  }
 }
 assert.equal(count,70);
 assert.equal(anchors,44);
});

test('different art or grid always falls back to scanning and copies never share mutations',()=>{
 const [url,a]=Object.entries(ADVENTURE_ATLASES)[0];
 const lookup=(u=url,image=a,n=a.columns,r=a.rows,adaptive=false)=>measuredCells(u,image,n,r,adaptive);
 assert.equal(lookup(url+'?v=changed'),null);
 assert.equal(lookup(url,{width:1,height:1}),null);
 assert.equal(lookup(url,a,a.columns+1),null);
 assert.equal(lookup(url,a,a.columns,[0,.49,1]),null);
 assert.equal(lookup(url,a,a.columns,a.rows,true),null);
 lookup()[0].neck=0;
 assert.ok(lookup()[0].neck>0);
});
