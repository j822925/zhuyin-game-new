// Shared original illustrations for the shop, inventory, free placement and guides.
export const ALBUM_ART={albumFurniture:{src:'assets/home-album-v1/furnishings.webp',cells:[
 [42,10,425,501],[523,135,490,288],[1123,6,310,490],
 [8,675,487,207],[516,518,501,486],[1116,521,320,495]
].map(([x,y,w,h])=>({x,y,w,h}))}};
export const ALBUM_FURNITURE=[
 ['hood','月桂抽油煙機',60,208,118,12,{wall:true,shopZone:'port',zoneShop:true}],
 ['trunk','月桂床尾收納箱',50,143,180,65],
 ['looking-glass','月桂落地穿衣鏡',50,238,100,46],
 ['slats','原木浴室踏墊',20,81,177,65,{flat:true}],
 ['armchair','月桂單人沙發',85,198,164,77,{shopZone:'watch',zoneShop:true}],
 ['side-table','月桂綠葉邊桌',35,145,78,45]
].map(([id,name,price,height,fw,fh,options],index)=>({
 id:'album-'+id,name,style:'moon',price,height,fw,fh,index,priceVersion:'20261212',atlas:'albumFurniture',...options
}));