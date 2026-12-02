// Coordinates are measured on the tightly cropped current in-game artwork.
// Keeping hands, tools and independent casting hands distinct avoids moving a shield like a staff.
const humans = [
 // id, attack tool, tint, second tint, face center, working hand, end of tool, guarding hand, off-hand tip, celebration, eye offsets in source px
 ['bud','vine','#d6ef90','#74bb80',[.51,.117],[.26,.29],[.21,.045],[.83,.38],[.91,.34],'blossom',[[-8,1],[8,-6]]],
 ['stone','rune','#e6b979','#ba594e',[.5,.09],[.79,.36],[.79,.88],[.31,.40],[.24,.64],'salute',[[-4,-3],[14,-2]]],
 ['sand','shield','#ffd057','#d57638',[.51,.092],[.75,.40],[.85,.27],[.29,.37],[.22,.56],'standard',[[-14,4],[0,-3]]],
 ['sail','wind','#a9efef','#779fbd',[.5,.085],[.32,.37],[.24,.60],[.76,.12],[.76,.04],'flourish',[[-12,-1],[5,-10]]],
 ['shell','pearl','#f9d6ff','#c3a0e5',[.50,.115],[.71,.29],[.76,.077],[.32,.39],[.19,.50],'curtsy',[[-12,-1],[7,-8]]],
 ['whale','tide','#8bddff','#6d91e1',[.55,.14],[.74,.31],[.79,.21],[.18,.33],[.09,.27],'orbit',[[-9,-17],[13,-12]]],
 ['watch','shield','#84e7e6','#4e94ad',[.52,.12],[.77,.49],[.81,.37],[.24,.36],[.13,.65],'salute',[[-4,-13],[15,-8]]],
 ['port','lantern','#ffce7b','#e48854',[.48,.127],[.25,.48],[.23,.62],[.72,.14],[.78,.07],'flourish',[[8,-15],[18,-9]]],
 ['bridge','star','#ffe49b','#d29bea',[.54,.18],[.32,.34],[.265,.13],[.79,.35],[.88,.33],'standard',[[-7,-7],[10,-7]]],
 ['deep','tide','#74dfef','#7289d2',[.53,.145],[.27,.34],[.22,.25],[.74,.40],[.81,.36],'orbit',[[-6,-7],[10,-2]]],
];
// nose, two independently articulated parts (paw, wing, tail, antenna, shell, etc), crown/head, groundedness.
const beasts=[
 ['bud','vine','ears',[.59,.34],[.74,.58],[.80,.22],[.43,.68],[.18,.06],[.48,.32],.97,'front', 'blossom'],
 ['stone','rune','wings',[.52,.40],[.79,.58],[.92,.78],[.24,.60],[.09,.84],[.52,.34],.96,'front','standard'],
 ['sand','shield','claws',[.51,.28],[.22,.63],[.31,.82],[.82,.68],[.91,.83],[.50,.33],.93,'front','salute'],
 ['sail','wind','wings',[.89,.17],[.48,.40],[.16,.14],[.60,.74],[.69,.91],[.78,.22],.94,'right','soar'],
 ['shell','pearl','petals',[.50,.42],[.75,.62],[.97,.48],[.26,.61],[.05,.48],[.51,.39],.93,'front','bloom'],
 ['whale','tide','tail',[.06,.25],[.63,.47],[.98,.52],[.26,.48],[.20,.69],[.24,.32],.80,'left','orbit'],
 ['watch','rune','shell',[.06,.44],[.19,.69],[.11,.87],[.73,.59],[.84,.36],[.18,.44],.93,'left','salute'],
 ['port','lantern','arms',[.45,.39],[.80,.65],[.87,.41],[.23,.62],[.11,.43],[.49,.38],.96,'front','juggle'],
 ['bridge','star','wings',[.50,.27],[.73,.42],[.95,.13],[.24,.43],[.05,.11],[.50,.29],.95,'front','soar'],
 ['deep','tide','tail',[.09,.31],[.65,.49],[.88,.34],[.32,.59],[.19,.67],[.22,.32],.86,'left','coil']
];
const small=[
 ['field-sprout','vine','leaves',[.28,.70],[.47,.28],[.18,.065],[.53,.22],[.85,.16],[.40,.65],.94,'left','blossom'],
 ['field-pebble','rune','wing',[.05,.42],[.66,.49],[.89,.64],[.41,.32],[.57,.07],[.30,.38],.95,'left','hop'],
 ['field-crab','shield','claws',[.15,.49],[.28,.62],[.09,.89],[.46,.68],[.37,.91],[.27,.53],.93,'left','salute'],
 ['field-cloud','wind','cloud',[.19,.70],[.66,.61],[.94,.51],[.45,.33],[.50,.065],[.28,.67],.83,'left','orbit'],
 ['field-snail','pearl','feelers',[.19,.58],[.26,.27],[.35,.05],[.10,.30],[.06,.08],[.20,.54],.96,'left','bloom'],
 ['field-calf','tide','tail',[.13,.44],[.72,.50],[.91,.12],[.35,.65],[.42,.89],[.23,.47],.79,'left','soar'],
 ['study-ribbon-moth','pearl','wings',[.26,.38],[.55,.40],[.92,.19],[.33,.54],[.64,.83],[.26,.40],.84,'left','soar'],
 ['study-ink-cuttle','ink','arms',[.24,.49],[.31,.71],[.17,.94],[.49,.69],[.44,.92],[.32,.46],.87,'left','juggle'],
 ['study-coral-horse','tide','fins',[.13,.37],[.69,.54],[.91,.52],[.51,.75],[.44,.94],[.38,.36],.86,'left','coil'],
 ['study-bead-armadillo','rune','shell',[.11,.55],[.30,.68],[.27,.89],[.73,.50],[.89,.59],[.23,.52],.93,'left','salute'],
 ['grove-mushroom','vine','cap',[.70,.51],[.74,.68],[.85,.73],[.49,.31],[.18,.30],[.58,.48],.96,'native','hop'],
 ['grove-acorn','rune','cap',[.68,.49],[.78,.68],[.89,.72],[.54,.25],[.40,.067],[.58,.49],.97,'native','salute'],
 ['grove-cloud','wind','cloud',[.69,.60],[.77,.68],[.91,.72],[.48,.27],[.66,.15],[.58,.54],.83,'native','orbit'],
 ['grove-mushroom-chief','star','cap',[.70,.49],[.73,.68],[.85,.75],[.46,.29],[.14,.25],[.58,.46],.96,'native','standard'],
 ['grove-acorn-chief','vine','cap',[.70,.48],[.73,.68],[.87,.76],[.49,.25],[.59,.075],[.59,.47],.97,'native','flourish'],
 ['grove-cloud-chief','star','cloud',[.69,.62],[.78,.70],[.91,.72],[.47,.29],[.70,.15],[.60,.54],.83,'native','soar']
];
const colors=Object.fromEntries(humans.map(r=>[r[1],[r[2],r[3]]]));
colors.ink=['#81dbcc','#5369aa'];
export const profiles={};
for(const [id,style,color,shadow,head,hand,tip,other,otherTip,celebration,eyes] of humans){
 profiles['guardian-'+id]={style,color,shadow,head,hand,tip,other,otherTip,celebration,eyes,sector:'human',native:'front',mass:.96,nose:head};
}
for(const [id,style,sector,nose,hand,tip,other,otherTip,head,mass,native,celebration] of beasts){
 const [, ,color,shadow]=humans.find(h=>h[0]===id);
 profiles['guardian-'+id+'-beast']={style,color,shadow,sector,nose,hand,tip,other,otherTip,head,mass,native,celebration};
}
for(const [id,style,sector,nose,hand,tip,other,otherTip,head,mass,native,celebration] of small){
 const [color,shadow]=colors[style];
 profiles[id]={style,color,shadow,sector,nose,hand,tip,other,otherTip,head,mass,native,celebration};
}
