"use strict";
/* 音樂製作課給 sync.js 的設定：存在哪、怎樣算空白、怎麼打開一份作品 */
const SYNC={app:"songlab",link:"songlab-link",keys:["songlab2","songlab-open"],get:()=>S,
 blank:s=>!s.song.lead.length&&!s.song.style&&!Object.keys(s.done).length&&!(s.free&&s.free.secs.some(x=>x.lead.length||Object.values(x.grid).flat().some(Boolean))),
 ok:x=>x&&x.v===2&&x.song&&STEPS.some(s=>s.id===x.step),
 put:x=>{halt();S=x;undoS=[];start()},stop:()=>halt(),toast:t=>toast(t)};
