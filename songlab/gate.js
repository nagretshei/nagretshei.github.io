"use strict";
/* 每堂課的密碼鎖。打開過的課記在這台電腦的瀏覽器，老師換密碼後會自動鎖回去 */
const OPENKEY="songlab-open"+(window.SID||""),openSet=()=>{try{return JSON.parse(localStorage.getItem(OPENKEY))||[]}catch(e){return[]}},LK=window.LOCK||[];
const isOpen=L=>typeof VW!=="undefined"&&VW||!LK[L-1]||openSet().includes(LK[L-1].h);
const markOpen=L=>localStorage.setItem(OPENKEY,JSON.stringify([...new Set([...openSet(),LK[L-1].h])]));
async function tryCode(L,t){const k=LK[L-1],e=new TextEncoder(),c=t.normalize("NFKC").replace(/\s/g,"").toLowerCase(),key=await crypto.subtle.importKey("raw",e.encode(c),"PBKDF2",false,["deriveBits"]),b=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:e.encode(k.s),iterations:200000},key,256);return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")===k.h}
