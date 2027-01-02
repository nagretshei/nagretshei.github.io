"use strict";
/* 方塊戰歌給 sync.js 的設定。學生自己的影片只在他的電腦，不在 S 裡，所以不會傳出去 */
const SYNC={app:"blockscore",link:"blockscore-link",keys:["blockscore-v1"],get:()=>S,
 blank:s=>!Object.keys(s.done).length&&!Object.keys(s.songs).length&&!Object.keys(s.custom).length,
 ok:x=>x&&x.songs&&x.done&&x.custom,
 /* 老師看作品時直接打開學生停在的那一關 */
 put:x=>{S={done:{},songs:{},custom:{},uid:1,...x};const l=VW&&(S.at==="studio"?STUDIO:LEVELS.find(l=>l.id===S.at));if(l&&(l.studio||S.songs[l.id]))enter(l);else showMap()},stop:()=>halt(),toast:t=>toast(t)};
