// Preserve saved question paths while refreshing corrected pronunciation assets.
import {SUPPLIED_SYLLABLE_AUDIO,SUPPLIED_LISTENING_AUDIO,SUPPLIED_SOURCE_AUDIO} from './data/supplied-audio.js?v=20260928-all1';
import {TEACHER_AUDIO} from './data/teacher-recordings.js?v=20261212-retakes1';
const publicRoot='https://j822925.github.io/zhuyin-game-new/';
const own=(map,key)=>Object.prototype.hasOwnProperty.call(map,key)?map[key]:undefined;

export function audioSource(source){
 if(typeof source!=='string')return source;
 const end=source.search(/[?#]/),base=end===-1?source:source.slice(0,end);
 // Only translate our public absolute URLs and historical game-relative paths.
 const root=base.startsWith(publicRoot)?publicRoot:'';
 const key=base.slice(root.length);
 if(!key.startsWith('audio/'))return source;
 const legacy=own(SUPPLIED_SYLLABLE_AUDIO,key)??own(SUPPLIED_LISTENING_AUDIO,key)??own(SUPPLIED_SOURCE_AUDIO,key)??key;
 // Saved ㄦ samples predate the teacher bank. Collapse both generations of
 // aliases in one lookup, whether the player visits via a quiz or a replay.
 const alias=legacy==='audio/processed-20260925/s_37.mp3'?'audio/original-er-20260925.wav':legacy;
 const selected=own(TEACHER_AUDIO,key)??own(TEACHER_AUDIO,alias)??alias;
 return selected===key?source:root+selected+source.slice(base.length);
}
