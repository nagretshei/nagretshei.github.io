"use strict";
/* 作業檔：把一關的作品（含自己的影片、錄音）存成一個 .framescore 檔，換電腦或交作業時打開。
   格式：FRAMESCORE1\n ＋ 4 bytes 標頭長度 ＋ JSON 標頭 ＋ 影片 ＋ 各段錄音（Float32, 44.1k 單聲道） */
const MAGIC="FRAMESCORE1\n";
async function saveProject(){if(!V||view)return;halt();const d=clone(D),cu={},recs=[],parts=[];
 for(const q of d.cues)for(const k of q.clips)if(S.custom[k.loop])cu[k.loop]=clone(S.custom[k.loop]);
 if(kind==="mine"&&!V.blob){const r=await DB.get("video");if(r&&r.name===V.name)V.blob=r.blob}
 if(kind==="mine"&&!V.blob)return toast("找不到影片檔，請按「換影片」重新選一次再儲存",5000);
 if(kind==="mine")parts.push(V.blob);
 for(const id of new Set(d.fx.filter(f=>f.k==="rec").map(f=>f.rec)))if(RECS[id]){const x=RECS[id].getChannelData(0).slice();recs.push({id,n:(S.own.find(o=>o.id===id)||{}).n||"錄音",len:x.length});parts.push(x)}
 const h=new TextEncoder().encode(JSON.stringify({v:1,level:L.id,kind,doc:d,custom:cu,recs,video:kind==="mine"?{name:V.name,type:V.blob.type,size:V.blob.size}:null})),n=new Uint8Array(4);new DataView(n.buffer).setUint32(0,h.length,true);
 const b=new Blob([MAGIC,n,h,...parts],{type:"application/octet-stream"}),a=el("a"),u=URL.createObjectURL(b);a.href=u;a.download=`第${L.wk}週_${L.n}_${V.name.replace(/\.[^.]+$/,"")}.framescore`.replace(/[\\/:*?"<>|]/g,"");document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);toast(`作業檔已下載（${(b.size/1048576).toFixed(1)} MB）`,4000)}
/* 別人給的檔案不直接相信：每個欄位重新檢查，只留下認得的內容 */
function cleanProject(h){const N=(x,lo,hi,d)=>typeof x==="number"&&isFinite(x)?clamp(x,lo,hi):d,T=(x,n)=>String(x??"").slice(0,n),A=x=>Array.isArray(x)?x.slice(0,4000):[],bad=()=>{throw new Error("bad")};
 const lv=LEVELS.find(l=>l.id===h.level&&l.ready);if(!lv||!["demo","mine"].includes(h.kind)||!h.doc||typeof h.doc!=="object")bad();
 const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),ids={},cu=[],rid={},recs=A(h.recs).map(r=>{const id="r"+S.uid++;rid[r.id]=id;return{id,n:T(r.n,20),len:Math.floor(N(r.len,1,44100*21,0))||bad()}});
 const src=h.custom&&typeof h.custom==="object"?h.custom:{};
 for(const k of Object.keys(src).slice(0,300)){const l=src[k];if(!l||!has(TR,l.t))continue;const kit=!!l.kit,notes=A(l.notes).map(n=>({s:Math.round(N(n.s,0,63,0)),l:Math.round(N(n.l,1,64,1)),p:kit?(has(KIT,n.p)?n.p:null):Math.round(N(n.p,12,115,60)),v:N(n.v,0,1,1)})).filter(n=>n.p!==null);if(!notes.length)continue;
  const id="u"+S.uid++;ids[k]=id;cu.push({id,custom:true,t:l.t,n:T(l.n,20)||"積木",notes,kit:kit||undefined,ins:!kit&&has(ZH,l.ins)?l.ins:kit?undefined:"pno",prog:has(PROGS,l.prog)?l.prog:"home",root:l.root,vari:l.vari?true:undefined,dice:l.dice?true:undefined})}
 for(const l of cu)l.root=l.root==null?undefined:has(ids,l.root)?ids[l.root]:has(LOOP,l.root)?l.root:undefined;
 const d=h.doc,dur=N(d.dur,.1,600,1);
 const fx=A(d.fx).map(f=>{const o={k:f.k,t:N(f.t,-5,600,0),v:N(f.v,0,1,.7)};if(f.n!=null)o.n=T(f.n,20);if(f.k==="rec"&&has(rid,f.rec))o.rec=rid[f.rec];else if(f.k==="syn"&&f.p)o.p={f0:N(f.p.f0,20,8000,400),f1:N(f.p.f1,20,8000,200),len:N(f.p.len,.03,4,.3),nz:N(f.p.nz,0,1,0),wob:N(f.p.wob,0,1,0)};else if(f.k==="hit"&&has(HITS,f.hit))o.hit=f.hit;else return null;return o}).filter(Boolean);
 const cues=A(d.cues).map(q=>({t:N(q.t,0,dur,0),mood:has(MOODS,q.mood)?q.mood:null,bpm:N(q.bpm,30,260,100),prog:has(PROGS,q.prog)?q.prog:"home",vr:Math.round(N(q.vr,0,1,0)),clips:A(q.clips).map(k=>{const id=has(ids,k.loop)?ids[k.loop]:has(LOOP,k.loop)||has(EX,k.loop)?k.loop:null;if(!id)return null;const t=(LOOP[id]||EX[id]||cu.find(l=>l.id===id)).t;return{t,loop:id,c:Math.round(N(k.c,0,4000,0)),n:Math.round(N(k.n,1,LONG,LONG))}}).filter(Boolean)})).sort((a,b)=>a.t-b.t);if(!cues.length)cues.push(cue(0));cues[0].t=0;
 const mix=newMix();for(const k in mix){const m=d.mix&&d.mix[k];if(m)mix[k]={v:N(m.v,0,1,.8),m:!!m.m,s:!!m.s}}
 const ev={};for(const[k,x]of Object.entries(d.ev||{}))if(/^[a-z0-9]{1,20}$/i.test(k)&&(typeof x==="boolean"||typeof x==="number"&&isFinite(x)))ev[k]=x;
 return{lv,kind:h.kind,cu,recs,doc:{dur,cues,fx,marks:A(d.marks).map(m=>({t:N(m.t,0,dur,0),n:T(m.n,40)})).sort((a,b)=>a.t-b.t),mix,duck:d.duck!==false,ev,ver:lv.ver}}}
async function openProject(f){halt();let P,vb=null,rs=[];try{if(f.size>2e9)throw 0;const top=new Uint8Array(await f.slice(0,16).arrayBuffer());if(new TextDecoder().decode(top.slice(0,12))!==MAGIC)throw 0;const n=new DataView(top.buffer).getUint32(12,true);if(n>2e7)throw 0;const h=JSON.parse(await f.slice(16,16+n).text());P=cleanProject(h);let at=16+n;
  if(P.kind==="mine"){const z=h.video&&h.video.size;if(!(z>0)||at+z>f.size)throw 0;vb=new Blob([f.slice(at,at+z)],{type:/^video\/[\w.+-]+$/.test(h.video.type)?h.video.type:"video/mp4"});vb.fn=String(h.video.name||"影片").slice(0,120);at+=z}
  for(const r of P.recs){if(at+r.len*4>f.size)throw 0;rs.push(new Float32Array(await f.slice(at,at+r.len*4).arrayBuffer()));at+=r.len*4}}catch(e){return toast("這個檔案打不開：不是影格配樂的作業檔，或檔案不完整",5000)}
 const load=async()=>{toast("正在打開…",60000);let v=null;if(vb){try{v=await loadVideo(vb,vb.fn)}catch(e){return toast("作業檔裡的影片這台電腦播不了",5000)}}
  let kept=true;for(const l of P.cu)S.custom[l.id]=l;for(const[i,r]of P.recs.entries()){rs[i].forEach((x,j)=>{if(!(Math.abs(x)<=1))rs[i][j]=0});RECS[r.id]=toBuf(rs[i]);S.own.push({id:r.id,n:r.n});try{await DB.set("rec:"+r.id,rs[i])}catch(e){kept=false}}
  const old=v&&vids.mine;if(v){vids.mine=v;try{await DB.set("video",{blob:vb,name:vb.fn})}catch(e){kept=false}}
  S.docs[P.lv.id+":"+P.kind]=P.doc;if(view){view=null;D=watch.keep}kind=P.kind;persist();enter(P.lv);if(old&&old.url)setTimeout(()=>{URL.revokeObjectURL(old.url);old.url=null},1500);setTimeout(()=>toast(kept?"已打開作業檔":"已打開，但檔案太大，這台電腦記不住，離開前請再存成檔案",4000),900)};
 const warn=[];if(S.docs[P.lv.id+":"+P.kind])warn.push(`這台電腦上第 ${P.lv.wk} 週的${P.kind==="demo"?"示範影片":"自己的影片"}作品會被取代。`);if(vb&&(vids.mine||await DB.get("video")))warn.push("「自己的影片」會換成作業檔裡的影片，其他週也會一起換。");
 if(warn.length)dialog("打開作業檔？",[...warn,"需要保留的話，請先取消，把目前的作品存成檔案。"],[["取消",null],["打開",load,"pri"]]);else load()}
function projectDlg(){const o=el("div","opt"),a=(n,d,f)=>{const b=btn("",n,()=>{dlg.close();f()});b.append(el("small","",d));o.append(b)};a("存成檔案","下載這一關的作品，包含自己的影片和錄音。換電腦或交作業時使用",saveProject);a("開啟檔案","打開之前存的 .framescore 檔，接著做",()=>$("#pfile").click());dialog("作業檔",["平常會自動存在這個瀏覽器，不用每次存檔。",o],[["取消",null]])}
$("#proj").onclick=projectDlg;$("#pfile").onchange=e=>{const f=e.target.files[0];e.target.value="";if(f)openProject(f)};
