"use strict";
/* 把作品自動傳給老師。學生第一次用專屬連結（#s=代碼）打開後，這個瀏覽器就記住他是誰；沒有連結就只存在自己的電腦。
   #view 是老師看作品用的：資料由教師頁傳進來，不存、也不傳。#out 讓這個瀏覽器不再連到任何學生。
   音樂製作課和方塊戰歌共用同一份（改這裡，上線.command 會複製過去），各自的設定在 sync_app.js。要在 app.js 之前載入 */
const TEACHER="https://interval.zoelin.me",API=TEACHER+"/songlab/api/",LINKKEY=SYNC.link,VW=location.hash==="#view",ls=(k,v)=>{try{return v===undefined?localStorage.getItem(k):localStorage.setItem(k,v)}catch(e){return null}};
let LINK=null;const sidOf=l=>l?"-"+l.t.slice(0,8):"";
if(!VW&&location.protocol.startsWith("http")){let old=null;try{old=JSON.parse(ls(LINKKEY))}catch(e){}LINK=old;if(location.hash==="#out"){history.replaceState(null,"",location.pathname);localStorage.removeItem(LINKKEY);LINK=old=null}
 const m=location.hash.match(/^#s=([\w-]{16,64})$/);
 if(m){history.replaceState(null,"",location.pathname);if(!old||old.t!==m[1]){LINK={t:m[1],dev:old&&old.dev||Math.random().toString(36).slice(2,10)};
  /* 還沒有連結時做的作品（只給第一位），或舊連結失效的作品，複製到新連結底下；原本的留著 */
  const from=old?old.bad?sidOf(old):null:"";if(from!==null)for(const k of SYNC.keys){const v=ls(k+from);if(v&&!ls(k+from+"-given")&&!ls(k+sidOf(LINK))){ls(k+sidOf(LINK),v);ls(k+from+"-given","1")}}
  ls(LINKKEY,JSON.stringify(LINK))}}}
window.SID=sidOf(LINK);
let syT=null,syLast="",syBusy=false,syWait=8000;
const syShow=(t,bad)=>{const e=document.getElementById("syn");if(e){e.textContent=t;e.classList.toggle("bad",!!bad)}},syName=()=>LINK&&LINK.name?LINK.name+"　":"";
const syCall=(p,o={})=>fetch(API+p+"?app="+SYNC.app,{...o,headers:{Authorization:"Bearer "+LINK.t,...(o.body?{"Content-Type":"application/json"}:{})}});
const syBad=()=>{LINK.bad=1;ls(LINKKEY,JSON.stringify(LINK));syShow("連結失效，請跟老師要新的",true)};
/* app.js 每次存檔都會叫這裡；停手 8 秒後才傳 */
function syncDirty(){if(!LINK||LINK.bad||syT)return;if(syWait===8000)syShow(syName()+"老師看得到你的作品");syT=setTimeout(()=>{syT=null;syncSend()},syWait)}
async function syncSend(last){if(!LINK||LINK.bad||SYNC.blank(SYNC.get()))return;const body=JSON.stringify({dev:LINK.dev,s:SYNC.get()});if(body===syLast)return;if(syBusy&&!last)return syncDirty();syBusy=true;
 try{const r=await syCall("work",{method:"POST",body,keepalive:!!last&&body.length<50000});if(r.status===401)return syBad();if(r.status===429)return syncDirty();if(!r.ok)throw r.status;syLast=body;syWait=8000;syShow(syName()+"已傳給老師 ✓")}
 catch(e){syWait=Math.min(120000,syWait*2);syShow(syName()+"還沒傳出去，會再試",true);syncDirty()}finally{syBusy=false}}
async function syncStart(){if(!LINK)return;if(LINK.bad)return syBad();syShow(syName()+"老師看得到你的作品");
 try{const r=await syCall("me");if(r.status===401)return syBad();if(!r.ok)throw r.status;const m=await r.json();LINK.name=m.name;ls(LINKKEY,JSON.stringify(LINK));syShow(syName()+(syLast?"已傳給老師 ✓":"老師看得到你的作品"));
  if(m.has&&SYNC.blank(SYNC.get())){const w=await syCall("work");if(w.ok){const x=await w.json();if(SYNC.blank(SYNC.get())){SYNC.put(x);SYNC.toast("接上你上次的作品")}}}}catch(e){}
 syncSend()}
addEventListener("online",()=>{syWait=8000;syncSend()});addEventListener("pagehide",()=>syncSend(true));document.addEventListener("visibilitychange",()=>{if(document.hidden)syncSend(true)});
/* 老師看作品：等教師頁把資料傳進來 */
function viewStart(){addEventListener("message",e=>{if(e.origin!==TEACHER||e.source!==parent||!e.data||e.data.songlab!=="work")return;const x=e.data.data;SYNC.stop();if(!SYNC.ok(x))return syShow("這一份打不開",true);SYNC.put(x);syShow(`${e.data.name}　${e.data.day}（在這裡改不會存）`)});if(parent!==window)parent.postMessage({songlab:"ready"},TEACHER)}
