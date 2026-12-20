// Measured with the connected-component scan and collar registration in
// adventure-art.js. The key is the exact delivery image, not the scene name.
// Each cell has x, y, width, height and optional neck / head anchors.
export const ADVENTURE_ATLASES={
 "assets/adventure-lite/rabbit-cohesive-v3.a838f382b797.webp":{width:1536,height:1024,columns:4,rows:[0,0.5,1],
  cells:[[118,19,253,467,264,107.5,249,126],[484,29,218,459,255,116.5,214,108.5],[841,28,235,459,255,111,229,117],[1189,26,214,462,258,99.5,206,108.5],[118,515,253,464,260,107,249,126],[484,524,218,457,252,116,214,108.5],[841,523,235,456,253,111.5,230,117.5],[1193,520,210,461,257,93.5,204,104.5]]},
 "assets/adventure-lite/forest-atlas-v1.c2eefcffd021.webp":{width:1254,height:1254,columns:2,rows:[0,0.5,1],
  cells:[[49,46,562,554],[654,46,569,555],[128,636,418,578],[709,687,432,485]]},
 "assets/adventure-lite/furniture-v2.ed448a7f66a2.webp":{width:1536,height:1024,columns:3,rows:[0,0.49,1],
  cells:[[103,39,334,441],[519,118,509,354],[1094,208,378,259],[152,513,230,457],[536,558,376,398],[992,618,511,314]]},
 "assets/adventure-lite/rabbit-daisy-walk-v1.2243e2e94e28.webp":{width:1122,height:1402,columns:4,rows:[0,0.20756062767475036,0.4115549215406562,0.615549215406562,0.8145506419400856,1],
  cells:[[100,10,153,276,159,67.5,149,76],[370,12,135,277,156,66,131,67],[619,12,140,275,158,69,135,69],[875,10,138,278,159,66,133,69],[100,295,153,277,157,67,147,76],[369,296,136,276,156,65.5,130,68.5],[618,297,141,275,155,70.5,135,70],[876,295,137,276,157,66.5,132,67.5],[100,580,153,279,158,66.5,147,76],[365,581,140,277,157,69.5,131,72],[619,582,140,277,156,68.5,135,69],[876,581,137,277,157,66.5,133,68],[100,868,153,271,159,66,149,76],[363,870,142,268,156,72,131,74],[619,870,140,269,157,69,135,69],[876,868,139,270,159,67,133,68],[100,1143,153,256,156,66,148,76.5],[367,1144,138,254,155,67.5,131,70],[619,1145,140,255,154,69.5,134,69.5],[876,1144,137,254,156,67,132,68.5]]},
 "assets/adventure-lite/rabbit-daisy-side-eight-v4.61b6e61ddadc.webp":{width:1536,height:1024,columns:4,rows:[0,0.5,1],
  cells:[[81,22,253,487,260,124,221,131],[471,22,236,486,259,121,219,124],[856,22,227,486,259,108.5,220,111.5],[1221,22,240,487,258,128,219,127],[81,525,263,477,257,134,218,136.5],[466,524,250,480,258,135.5,220,137.5],[867,527,239,477,256,109.5,219,111],[1234,526,241,479,257,127.5,221,128]]},
 "assets/adventure-lite/rabbit-daisy-front-back-walk-v1.c7c364c4fdb8.webp":{width:1536,height:1024,columns:4,rows:[0,0.49,1],
  cells:[[91,29,245,451,248,112.5,240,122.5],[458,30,233,453,247,106,228,115.5],[839,31,238,451,247,105.5,233,118],[1208,30,229,454,248,110,223,115],[95,508,233,451,241,116.5,224,114.5],[456,508,232,447,242,115,228,115.5],[837,506,237,456,243,118,232,118.5],[1209,508,233,449,242,117.5,227,116]]},
 "assets/adventure-lite/farm-pond-atlas-v2.4a499d99c346.webp":{width:1536,height:1024,columns:3,rows:[0,0.5,1],
  cells:[[32,26,480,486],[558,68,448,439],[1057,154,451,343],[65,527,447,464],[568,527,424,468],[1102,522,400,474]]},
 "assets/adventure-lite/pond-fish-atlas-v1.762db2687c79.webp":{width:2172,height:724,columns:3,rows:[0,1],
  cells:[[68,121,578,467],[792,121,578,467],[1514,121,595,472]]},
 "assets/adventure-lite/seedling-painted-v1.fc258603ef6a.webp":{width:1254,height:1254,columns:1,rows:[0,1],
  cells:[[268,344,719,707]]},
 "assets/adventure-lite/cooking-atlas-v1.736f23422bc0.webp":{width:1536,height:1024,columns:3,rows:[0,0.5,1],
  cells:[[46,19,426,492],[548,56,443,444],[1064,110,440,371],[25,597,483,348],[587,581,396,372],[1037,574,475,379]]}
};

export function measuredCells(url,image,columns,rows,adaptiveRows){
 const atlas=ADVENTURE_ATLASES[url];
 if(!atlas||adaptiveRows||image.width!==atlas.width||image.height!==atlas.height||
   columns!==atlas.columns||rows.length!==atlas.rows.length||rows.some((y,i)=>y!==atlas.rows[i]))return null;
 return atlas.cells.map(([x,y,w,h,neck,neckCenter,headWidth,headCenter])=>
   neck===undefined?{x,y,w,h}:{x,y,w,h,neck,neckCenter,headWidth,headCenter});
}
