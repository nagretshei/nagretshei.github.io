"use strict";
/* 每堂最後的「自由創作」。四堂共用同一份作品 S.free，學到哪一堂就多開哪些工具。
   S.free={secs:[段落],order:[段落 id，可重複],cur:正在改的段落,all:聽全部}
   一個段落跟課程的 song 長得一樣，多了 bars 小節數、grid 每 2 小節放哪一塊積木、id、sn 段落名 */
const SHARE=["name","bpm","sw","mix","my"],MAXB=32; // 這幾項所有段落共用
const isF=()=>step().view==="free",emptyGrid=n=>Object.fromEntries(BACK.map(t=>[t,Array(n).fill(null)]));
const hasNotes=s=>s.lead.length>0||BACK.some(t=>s.grid[t].some(Boolean));
function addSec(from,sn){const F=S.free,o=F.secs[0],used=F.secs.map(x=>x.sn);let i=0;while(used.includes("段落 "+String.fromCharCode(65+i)))i++;
 const s={...newSong(),bars:8,grid:emptyGrid(4),...clone(from||{}),id:"s"+ ++F.uid,sn:sn||"段落 "+String.fromCharCode(65+i)};if(o)for(const k of SHARE)s[k]=clone(o[k]);F.secs.push(s);F.order.push(s.id);F.cur=s.id;return s}
function freeS(){if(!S.free){S.free={uid:0,secs:[],order:[],cur:null,all:false};addSec({name:S.song.name})}return S.free}
const secOf=id=>S.free.secs.find(s=>s.id===id),sec=()=>{const F=freeS();return secOf(F.cur)||F.secs[0]};
const share=()=>{if(!isF())return;const s=sec();for(const x of S.free.secs)if(x!==s)for(const k of SHARE)x[k]=clone(s[k])};
const freeList=()=>freeS().order.map(secOf).filter(s=>s&&hasNotes(s));
function freeQ(dl){const F=freeS(),s=sec(),a=ui.aud;
 if(a&&!dl)return{s:{...s,grid:null,own:true,ch:chs(s).map((c,b)=>c||["F","G","Em","Am"][b%4]),dr:a.id==="dmy"?s.dr:null,loops:{...s.loops,[a.t]:a.id},mix:{...s.mix,[a.t]:{...s.mix[a.t],m:false}}},mode:"loop",bars:4,only:[a.t]};
 if(ui.tab==="synth"&&step().L===4&&!dl)return{s,mode:"loop",patch:{lead:s.my},only:ui.band?null:["lead"]};
 let mix=s.mix;if(ui.ab==="before"&&!dl){mix=flat();for(const k in mix)mix[k].m=s.mix[k].m}
 return F.all?{s,mode:"free",list:freeList(),mix}:{s,mode:"loop",mix}}
/* 現在播到「正在改的這一段」的哪裡；播到別段時是 -1 */
const locPos=()=>{const p=posNow();if(p<0||!run||!run.rig.q.list)return p;const z=segAt(run.rig.q,Math.floor(p/16));return z&&z.s===song()?z.b*16+p%16:-1};
const mmss=b=>{const t=Math.round(b*240/sec().bpm);return`${Math.floor(t/60)}:${String(t%60).padStart(2,"0")}`};

/* 把課程裡現在的音樂變成一個段落。編排之後的步驟會照編排存成 16 小節 */
function keep(st){const o=S.song;if(!o.lead.length)return toast("先寫一點旋律再存");const F=freeS(),arr=["arr","mix","daw"].includes(st.view),bars=arr?16:st.bars||8,blank=F.secs.length===1&&!hasNotes(F.secs[0]),C=clone(chs(o)),on=c=>!arr||o.arr.lead[c>>1];
 const d={bars,lead:clone([...o.lead,...(arr?o.lead.map(n=>({...n,s:n.s+128})):[])].filter(n=>n.s<bars*16&&on(n.s>>5))),own:arr||o.own,ch:arr?[...C,...C]:o.own?C.slice(0,bars):Array(bars).fill(null),fix:o.own?null:o.fix||null,color:o.color,snd:o.snd,dr:o.dr,style:o.style,loops:o.loops,
  grid:Object.fromEntries(BACK.map(t=>[t,Array.from({length:bars/2},(_,c)=>(!st.solo||bgOn(o))&&o.loops[t]&&!o.mix[t].m&&(!arr||o.arr[t][c>>1])?t==="drum"&&o.dr?"dmy":o.loops[t]:null)]))};
 if(blank){F.secs=[];F.order=[]}const s=addSec(d);if(blank)for(const k of SHARE)s[k]=clone(o[k]);store();return s}

// ---- 修改 ----
const editF=f=>{snap();f(S.free);done(true)};
function openSec(id){const r=run&&!S.free.all;halt();S.free.cur=id;ui.page=0;ui.br={};store();draw();if(r)play()}
function setBars(n){edit(s=>{s.bars=n;s.lead=s.lead.filter(x=>x.s<n*16).map(x=>({...x,l:Math.min(x.l,n*16-x.s)}));s.ch=Array.from({length:n},(_,i)=>s.ch[i]||null);for(const t of BACK)s.grid[t]=Array.from({length:n/2},(_,i)=>s.grid[t][i]||null)},false);ui.page=Math.min(ui.page,n/4-1);draw()}
const TABOF={harm:["comp","back"],pulse:["comp","back"],bass:["bass","back"],drum:["drum","back"]};
const tabsOf=L=>[["mel","旋律"],["back","背景"],...(L>1?[["chord","和弦"],["comp","和弦的彈法"]]:[]),...(L>2?[["drum","鼓"],["bass","低音"]]:[]),...(L>3?[["synth","合成器"],["mix","混音"],["daw","搬進 DAW"]]:[])];

// ---- 畫面 ----
function miniSvg(ns,W,H,lo,hi){const q=document.createElementNS("http://www.w3.org/2000/svg","svg");q.setAttribute("viewBox",`0 0 ${W} ${H}`);q.setAttribute("preserveAspectRatio","none");q.setAttribute("aria-hidden","true");q.innerHTML=ns.map(n=>`<rect x="${n.s*W/32}" y="${((hi-n.p)/Math.max(8,hi-lo)*(H-5)).toFixed(1)}" width="${Math.max(2,n.l*W/32-1)}" height="4" rx="1" fill="currentColor"/>`).join("");return q}
let paint=null,ptype="mouse";
addEventListener("pointerdown",e=>ptype=e.pointerType,true);
const endPaint=()=>{if(!paint)return;paint=null;done(true)};addEventListener("pointerup",endPaint);addEventListener("pointercancel",endPaint);
function timeline(){const s=sec(),L=step().L,n=s.bars/2,tabs=tabsOf(L).map(t=>t[0]),cells=i=>Array.from({length:n},(_,c)=>i(c)),lane=(c,k)=>h("div",{className:"lane",c},k),ps=s.lead.map(x=>x.p),lo=Math.min(...ps),hi=Math.max(...ps),C=chs(s),ph=h("div",{id:"ph"});
 const label=t=>{const m=s.mix[t.id].m;return h("button",{className:"fl"+(m?"":" on"),c:t.c,"aria-pressed":!m,"aria-label":`${t.n}${m?"關著":"開著"}`,onclick:()=>edit(x=>x.mix[t.id].m=!m)},t.n,h("small",{},m?"關":"開"))};
 const put1=(t,c,el,v)=>{s.grid[t][c]=v;if(v)fixCh(s);if(v)s.mix[t].m=false;el.classList.toggle("on",!!v);el.textContent=v?LOOP[v].n:""};
 const begin=(t,c,el)=>{if(ui.aud)halt();snap();const now=s.grid[t][c],br=ui.br[t]||(t==="drum"&&s.dr?"dmy":s.grid[t].find(Boolean)||defLoop(s,t));const v=now&&(now===br||!ui.br[t])?null:br;put1(t,c,el,v);ui.tab=TABOF[t].find(x=>tabs.includes(x));return v};
 const cell=(t,c)=>{const v=s.grid[t][c],e=h("button",{className:"cl"+(v?" on":""),"data-t":t,"data-c":c,"aria-pressed":!!v,"aria-label":`${T_[t].n} 第 ${c*2+1}–${c*2+2} 小節：${v?LOOP[v].n:"空的"}`,onpointerdown:x=>{if(x.pointerType!=="mouse"||x.button)return;x.preventDefault();paint={t,v:begin(t,c,e)}},onpointerenter:()=>{if(paint&&paint.t===t&&s.grid[t][c]!==paint.v)put1(t,c,e,paint.v)},onclick:x=>{if(x.detail&&ptype==="mouse")return;begin(t,c,e);done(true)}},v?LOOP[v].n:"");return e};
 const box=h("div",{className:"arr free",style:`min-width:${86+n*66}px`},h("span"),lane(null,cells(c=>h("button",{className:"sh","aria-label":`從第 ${c*2+1} 小節播放`,onclick:()=>{S.free.all=false;play(c*32);draw()}},`▶ ${c*2+1}`))),
  label(TRK[0]),lane(T_.lead.c,cells(c=>{const ns=s.lead.filter(x=>x.s>>5===c).map(x=>({...x,s:x.s%32}));return h("button",{className:"cl ld"+(ns.length?" on":""),"aria-label":`旋律 第 ${c*2+1}–${c*2+2} 小節`,onclick:()=>{ui.tab="mel";ui.page=c>>1;ui.touch=performance.now();draw()}},ns.length?miniSvg(ns,60,34,lo,hi):null)})),
  h("span",{className:"mu cn"},"用的和弦"),lane(null,cells(c=>h("button",{className:"cn",disabled:L<2,"aria-label":`和弦 第 ${c*2+1}–${c*2+2} 小節`,onclick:()=>{ui.tab="chord";ui.page=c>>1;ui.touch=performance.now();draw()}},[0,1].map(i=>{const k=s.lead.length||s.own||s.fix?C[c*2+i]:null;return h("b",{style:k?`color:${CHD[k].c}`:""},k||"–")})))),
  BACK.map(t=>{const l=lane(T_[t].c,cells(c=>cell(t,c)));if(s.mix[t].m)l.style.opacity=.45;return[label(T_[t]),l]}).flat(),ph);
 painters.push(()=>{const p=locPos(),l=box.children[1];ph.style.display=p>=0&&!ui.aud?"block":"none";if(p>=0)ph.style.left=l.offsetLeft+p/(s.bars*16)*l.clientWidth+"px"});return h("div",{className:"arr-s",style:"overflow-x:auto"},box)}
/* 積木盤：點一塊＝拿在手上並試聽，再點上面的格子放進去 */
function palette(t){const s=sec(),br=ui.br[t],ls=[...loopsOf(t).filter(l=>l.id!=="dmy"||s.dr)];
 return[h("div",{className:"row",style:"margin:14px 0 8px"},h("h2",{style:`color:${T_[t].c};margin:0 6px 0 0`},T_[t].n),h("button",{disabled:!br,onclick:()=>{if(ui.aud)halt();edit(x=>{fixCh(x);x.grid[t].fill(br);x.mix[t].m=false})}},"整段都放這塊"),h("button",{disabled:!s.grid[t].some(Boolean),onclick:()=>edit(x=>x.grid[t].fill(null))},"清空"+T_[t].n)),
  h("div",{className:"blks",c:T_[t].c},ls.map(l=>h("button",{className:"blk"+(br===l.id?" on":""),"aria-pressed":br===l.id,"aria-label":`${l.n}，${l.g}`,onclick:()=>{ui.br[t]=l.id;if(!run||ui.aud)play(0,{t,id:l.id});draw()}},h("b",{},l.n),h("small",{},l.g),thumb(l))))]}
const FT={
mel(){const s=sec(),o=ui.page*64;return[h("div",{className:"row top"},pages(),lens(),tog("black","顯示黑鍵")),rollCanvas(),h("div",{className:"row",style:"margin:12px 0"},ui.page?h("button",{onclick:()=>edit(x=>x.lead=[...x.lead.filter(n=>n.s>>6!==ui.page),...x.lead.filter(n=>n.s<64).map(n=>({...n,s:n.s+o}))].sort((a,b)=>a.s-b.s))},"把第 1–4 小節複製到這裡"):null,dice4(),clear4(),s.own?null:refit()),sounds(),keyboard("lead")]},
back(){const s=sec();return[h("p",{className:"mu",style:"margin-bottom:10px"},"點一種風格，整段換成一組配好的背景。低音和鼓關著的時候，點左邊的名字就會打開。"),s.own?null:h("div",{className:"row top"},refit()),h("div",{className:"stys sm"},Object.entries(STY).map(([k,y])=>h("button",{className:"sty"+(s.style===k?" on":""),c:y.c,"aria-pressed":s.style===k,onclick:()=>{edit(x=>{const b=x.bpm,w=x.sw;setStyle(x,k);if(S.free.secs.length>1)Object.assign(x,{bpm:b,sw:w});BACK.forEach((t,i)=>x.grid[t].fill(y.l[i]))});ui.br={};head();draw();if(ui.aud)halt();if(!run)play()}},h("b",{},y.n),h("span",{},y.d)))),step().L===1?["harm","pulse"].map(palette):null].flat(3)},
chord(){const s=sec();return[h("div",{className:"row top"},pick([[false,"電腦配和弦"],[true,"自己配"]],s.own,v=>edit(x=>{if(v)x.ch=[...chs(x)];else x.fix=fitCh(x);x.own=v}),T_.harm.c),h("span",{className:"lab",style:"margin-left:8px"},"和弦的音"),pick([[false,"三個音"],[true,"加顏色音"]],s.color,v=>edit(x=>x.color=v),T_.harm.c)),
 h("div",{className:"row top"},pages(),lens(),h("button",{className:ui.look?"on":"",c:"#ee7383","aria-pressed":!!ui.look,onclick:()=>{ui.look=!ui.look;const n=clashes(s).length;if(ui.look)toast(n?`有 ${n} 個音在打架，用紅框標出來了`:"沒有找到明顯打架的音");draw()}},"找出打架的音")),
 h("div",{className:"chwrap"},rollCanvas(),s.own?slots():null),s.own?h("div",{className:"pal","aria-label":"和弦積木"},Object.entries(CHD).map(([k,c])=>chip(k,c)),h("button",{onclick:()=>edit(x=>x.ch=x.ch.map((c,b)=>b>>2===ui.page?null:c))},"清空這 4 格")):mini()]},
comp:()=>["harm","pulse"].flatMap(palette),
bass:()=>palette("bass"),
drum(){const s=sec(),b=ui.br.drum||s.grid.drum.find(Boolean)||defLoop(s,"drum");return[...palette("drum"),h("div",{className:"row",style:"margin-top:16px"},h("button",{className:s.dr?"":"pri",disabled:b==="dmy",onclick:()=>{if(ui.aud)halt();edit(x=>{x.loops.drum=b;x.dr=null;drInit(x);x.grid.drum=x.grid.drum.map(v=>v===b||v==="dmy"?"dmy":v)},false);ui.br.drum="dmy";draw()}},b==="dmy"?"正在改「我的鼓」":`拿「${LOOP[b].n}」來改成我的鼓`)),...(s.dr?gridBody():[])]},
synth:()=>VIEW.synth(),mix:()=>mixView(),daw:()=>VIEW.daw()};
function freeView(){const st=step(),F=freeS(),s=sec(),tabs=tabsOf(st.L);if(!tabs.some(t=>t[0]===ui.tab))ui.tab="mel";if(ui.page>=s.bars/4)ui.page=0;
 const secBtn=x=>h("button",{className:"sx"+(x===s?" on":""),"aria-pressed":x===s,onclick:()=>x!==s&&openSec(x.id)},h("b",{},x.sn),h("small",{},`${x.bars} 小節`)),cap=()=>F.secs.length>=20&&(toast("最多 20 段"),true);
 const ord=h("div",{className:"row ords"},F.order.map((id,i)=>{const x=secOf(id),mv=d=>editF(f=>{const j=i+d;[f.order[i],f.order[j]]=[f.order[j],f.order[i]]});return h("span",{className:"od"+(hasNotes(x)?"":" none"),"data-i":i},h("button",{disabled:!i,"aria-label":`${x.sn} 往前`,onclick:()=>mv(-1)},"◀"),h("b",{},x.sn),h("button",{disabled:i===F.order.length-1,"aria-label":`${x.sn} 往後`,onclick:()=>mv(1)},"▶"),h("button",{"aria-label":`從順序拿掉 ${x.sn}`,onclick:()=>editF(f=>f.order.splice(i,1))},"×"))}));
 painters.push(()=>{let k=-1;const p=posNow();if(p>=0&&run&&run.rig.q.list){const z=segAt(run.rig.q,Math.floor(p/16));if(z){let n=-1;F.order.some((id,i)=>{if(hasNotes(secOf(id)))n++;if(n===z.i){k=i;return true}})}}[...ord.children].forEach((e,i)=>e.classList.toggle("now",i===k))});
 return[h("div",{className:"row"},F.secs.map(secBtn),h("button",{onclick:()=>{if(cap())return;halt();snap();addSec();ui.page=0;ui.br={};ui.tab="mel";done(true)}},"＋ 新段落")),
 h("div",{className:"row fbar"},h("input",{type:"text",className:"tx",maxLength:10,value:s.sn,"aria-label":"段落名稱",onchange:e=>{const v=e.target.value.trim();if(v)edit(x=>x.sn=v)}}),h("span",{className:"row bars"},h("button",{"aria-label":"減少 4 小節",disabled:s.bars<=4,onclick:()=>setBars(s.bars-4)},"−"),h("b",{},`${s.bars} 小節`),h("button",{"aria-label":"增加 4 小節",disabled:s.bars>=MAXB,onclick:()=>setBars(s.bars+4)},"＋")),
  h("button",{onclick:()=>{if(cap())return;halt();snap();addSec(s);ui.page=0;done(true);toast("複製好了，改一點點就是變化段")}},"複製這段"),h("button",{onclick:()=>{if(cap())return;halt();snap();if(keep({view:"free"})){ui.page=0;head();done(true);toast("課程裡的音樂帶進來了")}}},"帶入課程的音樂"),h("button",{disabled:F.secs.length<2,onclick:()=>{halt();editF(f=>{f.secs=f.secs.filter(x=>x!==s);f.order=f.order.filter(i=>i!==s.id);f.cur=f.secs[0].id});toast("刪掉了，按「復原」可以拿回來")}},"刪掉這段")),
 timeline(),
 h("div",{className:"row tabs",role:"group","aria-label":"工具"},pick(tabs,ui.tab,v=>{const y=run&&(ui.aud||v==="synth"||ui.tab==="synth");if(y)halt();ui.tab=v;ui.ab="after";ui.look=false;live();draw()})),h("div",{className:"ft"},...FT[ui.tab]().flat(3).filter(Boolean)),
 h("h2",{},"段落的順序"),ord,h("div",{className:"row",style:"margin-top:8px"},h("span",{className:"lab"},"加到最後"),F.secs.map(x=>h("button",{"aria-label":`加到最後 ${x.sn}`,onclick:()=>{if(F.order.length>=40)return toast("最多排 40 段");editF(f=>f.order.push(x.id))}},`＋ ${x.sn}`)),h("b",{style:"margin-left:8px"},`全部 ${mmss(freeList().reduce((a,x)=>a+x.bars,0))}`)),
 h("div",{className:"row",style:"margin-top:12px"},h("span",{className:"lab"},"播放和下載"),pick([[false,"這一段"],[true,"全部"]],!!F.all,v=>{halt();F.all=v;store();draw()}))]}
