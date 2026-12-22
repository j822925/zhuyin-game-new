// An owned furniture copy keeps its original product and room dimensions.
// Only display furniture can present a full-size class prize as a miniature.
export const classPrize=f=>f?.rewardOnly===true&&f.style==='classroom';
export const displayCase=f=>!!f&&(!!f.displayModel||f.role==='display-cabinet'||
 ['gift-watch','display-ocean-bookcase','collection-watch-5'].includes(f.id));
export const canRestOn=(f,host)=>!!f?.small||(classPrize(f)&&displayCase(host));
// Preserve the space already reserved for small items in saved arrangements.
export const displayWidth=f=>classPrize(f)&&!f.small?40:f?.fw||20;
