const shapes={
 back:'M20 12H4m7-7-7 7 7 7',next:'M4 12h16m-7-7 7 7-7 7',
 close:'M6 6l12 12M6 18 18 6',plus:'M12 4v16M4 12h16',minus:'M4 12h16',
 anchor:'M12 8v13M9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M3 14c0 10 18 10 18 0M1 16l2-3 3 2m12 0 3-2 2 3M8 11h8',
 ship:'M2 15q10 2 20-1l-4 6H6zM12 3v13M9 4 3 12h6zM15 5l5 7h-5zM4 22q3-2 5 0 3-2 6 0 3-2 5 0',
 home:'M2 11 12 3l10 8M5 10v11h5v-7h4v7h5V10',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 5-3 10-1V5q-6-2-10 1v14M6 9l2 .4M6 13l2 .4',
 sound:'M2 9h4l5-4v14l-5-4H2zM15 8q4 4 0 8m3-11q7 7 0 14',
 check:'M3 12l6 6L21 5',
 spark:'M12 2l2.3 7L22 12l-7.7 2.6L12 22l-2.6-7.4L2 12l7.4-3z',
 star:'M12 2l3 6.6 7 .9-5 5 1.2 7L12 18l-6.2 3.5L7 14.5l-5-5 7-.9z',
 heart:'M12 21Q2 14 2 8a5.4 5.4 0 0 1 10-2 5.4 5.4 0 0 1 10 2q0 6-10 13z',
 box:'M12 2l10 5.5v9L12 22 2 16.5v-9zM2 7.5 12 13l10-5.5M12 13v9M7 5l10 5',
 erase:'M3 12 13 2l9 8-11 11H8l-5-5q-2-2 0-4zM7 9l9 8M9 21h13',
 turn:'M5 10C3 6 8 4 12 4c12 0 13 14 3 15l-1 2M5 4v6h6M5 14v6m-3-3h6',
 undo:'M9 4 3 10l6 6M3 10h11q7 0 7 6v3',redo:'M15 4l6 6-6 6m6-6H10q-7 0-7 6v3',
 fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M9 12h6m-3-3v6',
 walk:'M12 5a2 2 0 1 1 4 0 2 2 0 1 1-4 0M6 14l1-4 6-2 3 4 4 1M13 8l-2 7 4 3 1 4m-5-7-3 5-4 1',
 people:'M5 8a3 3 0 1 0 6 0 3 3 0 1 0-6 0M2 20v-2c0-6 12-6 12 0v2zM15 5a3 3 0 1 1 0 6m2 3q5 0 5 4v2h-4',
 lamp:'M6 8h12v10H6zM5 8l3-4h8l3 4M12 4V2M5 20h14M12 11v4',
 template:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 hand:'M6 13V6a1.4 1.4 0 0 1 3 0v6-8c0-2 3-2 3 0v8-7c0-2 3-2 3 0v7-4c0-2 3-2 3 0v7q0 7-6 7H9q-4 0-7-9c-1-3 2-4 4 0z',
 camera:'M2 7h5l2-3h6l2 3h5v13H2zm6 6a4 4 0 1 1 8 0 4 4 0 1 1-8 0',
 info:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.2',
 retry:'M4 10A8 8 0 1 1 5 17M4 4v6h6',
};
export function icon(id,px=24){
 const ns='http://www.w3.org/2000/svg',el=document.createElementNS(ns,'svg'),line=document.createElementNS(ns,'path');
 for(const [attr,v] of Object.entries({width:px,height:px,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))el.setAttribute(attr,v);
 line.setAttribute('d',shapes[id]||shapes.star);el.append(line);return el;
}
export function tag(name,cls='',text=''){
 const e=document.createElement(name);if(cls)e.className=cls;if(text)e.textContent=text;return e;
}
export function button(name,shape,click,cls='',compact=false){
 const b=tag('button','hb-control '+cls);b.type='button';b.setAttribute('aria-label',name);b.title=name;
 if(shape)b.append(icon(shape));if(!compact)b.append(tag('span','',name));b.onclick=click;return b;
}
