"use strict";
const $=s=>document.querySelector(s);
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.textContent=h;return e};
const btn=(c,h,f,lab)=>{const b=el("button",c,h);b.type="button";b.onclick=f;if(lab){b.title=lab;b.setAttribute("aria-label",lab)}return b};
const clone=o=>JSON.parse(JSON.stringify(o)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

// ===== 存檔（只存在這台裝置） =====
const KEY="blockscore-v1"+SID;let S={done:{},songs:{},custom:{},uid:1};
if(!VW)try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&o.songs)S={...S,...o}}catch(e){}
let warned=false;const persist=()=>{if(VW)return;syncDirty();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){if(!warned){warned=true;toast("這個瀏覽器不能存檔，記得下載作品")}}};
getLoop=id=>dice&&dice.loop&&id===dice.loop.id?dice.loop:LOOP[id]||S.custom[id];
const newMix=()=>Object.fromEntries(TRACKS.map(t=>[t.id,{v:.8,m:false,s:false}]));
const mk=(L,c,n)=>({t:getLoop(L).t,loop:L,c,n});
let L=null,D=null,sel=null,pick=null,tab="drum",undo=[],redo=[];
function songOf(lv){if(!S.songs[lv.id]){const sc=SCENES[lv.sc];S.songs[lv.id]={cells:lv.cells,bpm:lv.bpm||sc.bpm,prog:sc.prog,scene:lv.sc,clips:(lv.seed||[]).map(a=>mk(...a)),mix:newMix(),marks:clone(lv.marks||[]),ev:{},name:lv.studio?"我的配樂":lv.n}}return S.songs[lv.id]}

/* 自由創作：S.secs＝所有段落（在 S.songs 裡的名字），S.order＝整首歌的順序，可重複 */
const MAXC=64;
function secs(){const s=songOf(STUDIO);s.sn||(s.sn="段落 A");S.secs=(S.secs||["studio"]).filter(k=>S.songs[k]);S.order=(S.order||["studio"]).filter(k=>S.songs[k]);if(!S.songs[S.cur])S.cur=S.secs[0];return S.secs}
function share(){if(L&&L.studio)for(const k of S.secs)if(S.songs[k]!==D){S.songs[k].bpm=D.bpm;S.songs[k].mix=clone(D.mix)}}
function whole(){let c0=0;const segs=[];for(const k of S.order){const s=S.songs[k],n=s?songEnd(s):0;if(n){segs.push({c0,n,s,k,i:segs.length});c0+=n}}return{segs,bpm:D.bpm,mix:D.mix,name:S.songs.studio.name,clips:segs.flatMap(q=>q.s.clips)}}
const secLen=s=>songEnd(s)*CELL*stepDur(D),mmss=x=>`${Math.floor(x/60)}:${String(Math.floor(x%60)).padStart(2,"0")}`;
const tm=x=>{const d=Math.round(x*10);return`${Math.floor(d/600)}:${String(Math.floor(d/10)%60).padStart(2,"0")}.${d%10}`}; // 分:秒.十分之一
const base=()=>run&&run.kind==="song"?run.c0||0:secOff(); // 現在這段從整首歌的第幾格開始
const timeAt=c=>tm((base()+c)*CELL*stepDur(D));
function times(){const c=$("#ruler").querySelectorAll(".cell small"),b=base(),k=CELL*stepDur(D);c.forEach((e,i)=>e.textContent=tm((b+i)*k));$("#tot").textContent=" / "+tm((L.studio?songEnd(whole()):songEnd(D))*k);const r=$("#clipbar .rng");if(r&&sel)r.textContent=`${timeAt(sel.c)} – ${timeAt(sel.c+sel.n)}`}
const secOff=()=>{if(!L||!L.studio||S.secs.length<2)return 0;const q=whole().segs.find(q=>q.s===D);return q?q.c0:0};
function addSec(from,name){let i=2;while(S.songs["sec"+i])i++;const k="sec"+i,base=clone(from||{cells:8,clips:[],marks:[],prog:D.prog,scene:D.scene}),used=S.secs.map(x=>S.songs[x].sn);let j=0;while(used.includes("段落 "+String.fromCharCode(65+j)))j++;
 S.songs[k]={...base,bpm:S.songs.studio.bpm,mix:clone(S.songs.studio.mix),ev:{},sn:name||"段落 "+String.fromCharCode(65+j)};S.secs.push(k);S.order.push(k);persist();return k}
function openSec(k,keep){if(!keep)halt();S.cur=k;D=S.songs[k];sel=null;undo=[];redo=[];if(!keep)cur=0;persist();transport();drawTime();drawLib()}

// ===== 對話框、提示 =====
const dlg=$("#dlg");
function dialog(title,body,btns,cls){dlg.className=cls||"";dlg.innerHTML="";dlg.append(el("h2","",title));body.forEach(b=>dlg.append(b instanceof Node?b:el("p","",b)));if(btns){const r=el("div","row");btns.forEach(([t,f,c])=>r.append(btn(c||"",t,()=>{dlg.close();f&&f()})));dlg.append(r)}if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
dlg.addEventListener("click",e=>{if(e.target===dlg&&dlg.className!=="roll")dlg.close()});dlg.addEventListener("close",()=>{if(run&&!live())halt();roll=null});
let toastT;function toast(m,ms=2400){const t=$("#toast");t.textContent=m;t.classList.add("show");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("show"),ms)}

// ===== 播放 =====
let ac=null,run=null,timer=0,queue=[];
function audio(){if(!ac){try{if(navigator.audioSession)navigator.audioSession.type="playback"}catch(e){}ac=new(window.AudioContext||window.webkitAudioContext)()}if(ac.state!=="running")ac.resume();return ac}
for(const t of["pointerup","touchend","click"])addEventListener(t,()=>{if(ac&&ac.state!=="running")ac.resume()},true);
/* o: kind, song, from, end(), loop, roll */
async function go(o){halt();audio();const tk=go.tk=(go.tk||0)+1;if(!ENG.ready){toast("樂團正在就位…",9000);await ENG.load;$("#toast").classList.remove("show");if(tk!==go.tk)return}
 run={...o,g:o.from||0,from:o.from||0,t:ac.currentTime+.12,rig:makeRig(ac,o.roll?{...newMix()}:o.song().mix)};if(!ENG.rigA)ENG.rigA=1;const an=ac.createAnalyser();an.fftSize=256;run.rig.lim.connect(an);run.an=an;queue=[];ST.playing=true;ST.bpm=o.song().bpm;if(live())vidSync(run.g,true);paintPlay();timer=setInterval(tick,25);tick()}
function tick(){if(!run)return;if(ac.state!=="running"){run.t=Math.max(run.t,ac.currentTime+.1);return}
 if(run.t<ac.currentTime-.3)run.t=ac.currentTime+.05;
 while(run&&!run.done&&run.t<ac.currentTime+.16){const s=run.song(),end=run.end();if(run.g>=end){queue.push({t:run.t,pass:true,full:run.from===0});if(run.loop&&end>0){run.g=run.base||0;run.from=run.g}else{run.done=true;break}}
  ST.bpm=s.bpm;queue.push({t:run.t,g:run.g});fire(run.rig,s,run.g,run.t,e=>queue.push(e),run.roll&&run.roll());run.t+=stepDur(s);run.g++}}
function halt(){go.tk=(go.tk||0)+1;clearInterval(timer);if(!run)return;const sg=run.kind==="song";run.rig.kill();run=null;if(sg&&L&&D)times();queue=[];ST.playing=false;ST.charge=0;if(!video.paused)video.pause();paintPlay();head(-1)}
let cur=0; // 播放游標（十六分音符）
const live=()=>!!run&&(run.kind==="main"||run.kind==="song");
function play(){if(live()){halt();return}if(!D.clips.length)return toast("先拖一塊積木上來");if(cur>=songEnd(D)*CELL)cur=0;go({kind:"main",song:()=>D,from:cur,end:()=>songEnd(D)*CELL,loop:$("#loop").getAttribute("aria-pressed")==="true"})}
function playAll(from=0){if(run&&run.kind==="song"){halt();return}const w=whole();if(!w.segs.length)return toast("先在段落裡放幾塊積木");go({kind:"song",song:whole,from:from*CELL,end:()=>songEnd(whole())*CELL,loop:false})}
function audition(id){const l=getLoop(id);if(run&&run.kind==="pv"&&run.id===id)return halt();if(live())return;const s={bpm:D.bpm,prog:D.prog,mix:newMix(),clips:[{t:l.t,loop:id,c:0,n:l.fx?1:2}]};go({kind:"pv",id,song:()=>s,end:()=>l.fx?CELL+8:CELL*2,loop:false})}
function paintPlay(){const on=live();$("#play").textContent=on?"■":"▶";$("#play").classList.toggle("on",!!on);$("#play").setAttribute("aria-label",on?"停止":"播放");document.querySelectorAll("#lib .blk").forEach(b=>b.classList.toggle("pv",!!run&&run.kind==="pv"&&run.id===b.dataset.id))}
document.addEventListener("visibilitychange",()=>{if(document.hidden)halt()});

// ===== 判斷過關 =====
function facts(){const end=songEnd(D),lay=Array(D.cells).fill(0),ok=D.clips.filter(k=>getLoop(k.loop)&&k.c<D.cells);ok.forEach(k=>{if(k.t!=="fx"&&!D.mix[k.t].m)for(let c=k.c;c<Math.min(D.cells,k.c+k.n);c++)lay[c]++});
 const ids=new Set(ok.map(k=>k.loop)),ev={...D.ev},tr=ev.tried||{};for(const t in tr)ev["tried_"+t]=tr[t].length;ev.progs=(ev.pset||[]).length;
 const x={s:D,ev,lay,end,cells:D.cells,ids,has:t=>ok.some(k=>k.t===t),at:(t,c)=>ok.find(k=>k.t===t&&k.c<=c&&c<k.c+k.n),n:st=>[...ids].filter(i=>COUNT[st](getLoop(i))).length,ins:a=>[...ids].some(i=>a.includes(getLoop(i).ins)),
  own:t=>ok.filter(k=>k.t===t&&S.custom[k.loop]&&!S.custom[k.loop].dice).map(k=>S.custom[k.loop]).sort((a,b)=>b.notes.length-a.notes.length)[0],anyOwn:[...ids].some(i=>S.custom[i]&&!S.custom[i].dice),
  drop:()=>{for(const k of ok)if(k.loop==="x1"&&ok.some(q=>q.loop==="x2"&&q.c===k.c+k.n))return k.c+k.n;return-1}};return x}
let winT=0;
function goals(){const x=facts(),u=$("#goals");let n=0;u.innerHTML="";for(const q of L.goals){const ok=!!q.f(x),c=q.c&&q.c(x),li=el("li",ok?"ok":"",q.t+(c?` ${Math.min(...c)}/${c[1]}`:""));if(ok)n++;u.append(li)}
 if(L.studio)ST.hp=1-Math.min(.8,Math.max(0,...x.lay)*.13);else ST.hp=1-n/L.goals.length;
 if(goals.last!==undefined&&goals.id===L.id&&n>goals.last&&n<L.goals.length){ping();if(n>0)$("#goals").classList.add("hit");setTimeout(()=>$("#goals").classList.remove("hit"),400)}goals.last=n;goals.id=L.id;
 clearTimeout(winT);if(!VW&&!L.studio&&n===L.goals.length&&!S.done[L.id]){const lv=L;winT=setTimeout(()=>{if(L===lv&&!dlg.open&&!S.done[lv.id])win()},700)}
 $("#prog").classList.toggle("glow",L.id==="harm"&&x.has("harm")&&x.ev.progs<2);$("#next").hidden=!!L.studio;$("#next").textContent=S.done[L.id]?"下一關 ▶":"跳過 ▶";meter(x)}
function ping(){const c=audio();const g=c.createGain();g.gain.value=.12;g.connect(c.destination);[84,91].forEach((p,i)=>{const t=c.currentTime+i*.07,e=env(c,g,t,.002,1,.04,.2);osc(c,e,t,t+.35,"square",hz(p))})}
function ev(k,v=true){if(D.ev[k]!==v){D.ev[k]=v;persist()}goals()}
// 真的播出來、而且有和聲在，才算聽過這種和弦進行
function heardProg(){const a=D.ev.pset||(D.ev.pset=[]);if(a.includes(D.prog)||!D.clips.some(k=>k.t==="harm"))return;a.push(D.prog);persist();goals()}
function tried(t,id){const a=((D.ev.tried||={})[t]||=[]);if(!a.includes(id)){a.push(id);persist();goals()}}
function snap(){undo.push(JSON.stringify([D.clips,D.bpm,D.prog,D.scene,D.cells,D.mix,D.marks]));if(undo.length>60)undo.shift();redo=[]}
function back(a,b){if(!a.length)return toast(a===undo?"沒有可以復原的了":"沒有可以重做的了");b.push(JSON.stringify([D.clips,D.bpm,D.prog,D.scene,D.cells,D.mix,D.marks]));[D.clips,D.bpm,D.prog,D.scene,D.cells,D.mix,D.marks]=JSON.parse(a.pop());sel=null;if(live())run.rig.setMix(D.mix);changed();transport();drawTime();drawLib()}
function changed(){share();for(const k of["played","wav","midi"])delete D.ev[k];if(run)run.from=run.kind==="main"?-1:run.from;persist();goals()}

// ===== 積木縮圖 =====
const TH=new Map();
function thumb(l,prog,n=2){const key=l.id+prog+n+(l.rev||0);if(TH.has(key))return TH.get(key);let d="";const W=n*32;
 if(l.fx){d=l.fx==="riser"||l.fx==="rev"||l.fx==="up"?`<path d="M0 22 L${W} 2 L${W} 22Z"/>`:l.fx==="impact"||l.fx==="braam"||l.fx==="down"?`<path d="M0 1 L${W*.12} 1 Q${W*.25} 20 ${W} 22 L0 22Z"/>`:`<path d="M0 14 ${Array.from({length:12},(_,i)=>`L${(i+1)*W/12} ${i%2?18:6}`).join("")} L${W} 22 L0 22Z"/>`}
 else{const ns=render(l,prog),kit=l.kit||l.k;let row;if(kit){const o=Object.keys(KIT).filter(k=>ns.some(n=>n.p===k)).reverse();row=p=>o.length<2?11:2+o.indexOf(p)*18/(o.length-1)}else{const a=ns.map(x=>x.p),lo=Math.min(...a),hi=Math.max(...a);row=p=>hi===lo?11:20-(p-lo)*18/(hi-lo)}
  for(let r=0;r<Math.ceil(W/64);r++)for(const x of ns){const s=x.s+r*64;if(s<W)d+=`<rect x="${s}" y="${row(x.p).toFixed(1)}" width="${Math.min(W-s,Math.max(.8,x.l-.25))}" height="2.4"/>`}}
 const h=`<svg viewBox="0 0 ${W} 24" preserveAspectRatio="none" aria-hidden="true">${d}</svg>`;TH.set(key,h);return h}

// ===== 積木庫 =====
function drawLib(){const T=$("#tabs"),B=$("#lib");T.innerHTML="";B.innerHTML="";if(!L.tr.includes(tab))tab=L.tr[0];
 for(const id of L.tr){const t=TR[id],b=btn("tab"+(id===tab?" on":""),"",()=>{tab=id;pick=null;drawLib()});b.style.setProperty("--c",t.c);b.append(el("i","",t.i),el("b","",t.n),el("small","",t.en));b.setAttribute("aria-pressed",id===tab);T.append(b)}
 $("#tabd").textContent=TR[tab].d;const st=SCENES[D.scene].st,list=[...LOOPS.filter(l=>l.t===tab),...Object.values(S.custom).filter(l=>l.t===tab)];
 for(const l of list){const b=el("button","blk"+(pick===l.id?" sel":"")+((L.star?COUNT[L.star](l):st.includes(l.st))?" rec":""));b.type="button";b.dataset.id=l.id;b.style.setProperty("--c",TR[tab].c);b.innerHTML=thumb(l,D.prog);b.append(el("b","",l.n),el("small","",l.fx?l.en:l.st?STYLES[l.st]:"我的"));b.setAttribute("aria-label",`${l.n}，點一下試聽，拖到軌道上使用`);
  b.onpointerdown=e=>grab(e,l.id,null);b.onclick=e=>{if(e.detail===0)tapBlock(l.id)};
  if(S.custom[l.id]){const w=el("div","cust");w.append(b,btn("x","✕",()=>dropCustom(l.id),"刪掉這塊自己的積木"));B.append(w)}else B.append(b)}
 if(tab!=="fx"){const b=btn("blk new","",()=>openRoll(null,tab));b.style.setProperty("--c",TR[tab].c);b.append(el("b","","＋ 自己寫"),el("small","",tab==="drum"?"鼓的格子":"鋼琴捲簾"));B.append(b)}
 if(tab==="lead"){const b=btn("blk new","",()=>openDice(diceHost()));b.style.setProperty("--c",TR.lead.c);b.append(el("b","","🎲 擲骰子"),el("small","","幫你想一條旋律"));B.append(b)}paintPlay()}
/* 骰子視窗：跟現在的伴奏一起播；放進去就變成自己的積木（要改過音才算「自己寫的」） */
const diceHost=()=>({ins:VOICES.lead,prog:()=>D.prog,play:l=>{const back=[...new Map(D.clips.filter(k=>k.t!=="lead"&&k.t!=="fx").map(k=>[k.t,k])).values()].map(k=>({...k,c:0,n:2}));go({kind:"pv",id:l.id,song:()=>({bpm:D.bpm,prog:D.prog,mix:newMix(),clips:[...back,{t:"lead",loop:l.id,c:0,n:2}]}),end:()=>CELL*2,loop:false})},
 use:(l,open)=>{const id="u"+S.uid++;S.custom[id]={id,t:"lead",n:"骰子 "+(S.uid-1),notes:l.notes,ins:l.ins,prog:l.prog,rev:1,custom:true,dice:true};snap();let a=0;while(a<D.cells&&D.clips.some(k=>k.t==="lead"&&k.c<=a&&a<k.c+k.n))a++;
  if(a<D.cells){let n=1;while(a+n<D.cells&&!D.clips.some(k=>k.t==="lead"&&k.c===a+n))n++;put(id,a,n)}else{changed();drawTime();toast("軌道滿了，先存進積木庫，拖到軌道上用")}drawLib();const c=D.clips.find(k=>k.loop===id);if(open)openRoll(c||{t:"lead",loop:id,c:0,n:2});else if(a<D.cells)toast("放到軌道上了，按 ▶ 聽聽看")}});
function dropCustom(id){dialog("刪掉「"+S.custom[id].n+"」？",["用到這塊積木的地方也會一起消失。"],[["不要刪",null,"big"],["刪掉",()=>{halt();delete S.custom[id];for(const k in S.songs)S.songs[k].clips=S.songs[k].clips.filter(c=>c.loop!==id);undo=[];redo=[];sel=pick=null;changed();drawLib();drawTime()}]])}
function tapBlock(id){const l=getLoop(id);const same=pick===id;pick=same&&!live()?pick:id;tried(l.t,id);document.querySelectorAll("#lib .blk").forEach(b=>b.classList.toggle("sel",b.dataset.id===pick));$("#lane").dataset.want=l.t;document.querySelectorAll(".trk").forEach(r=>r.classList.toggle("want",r.dataset.t===l.t));if(live())toast("點軌道上的格子，就會放進去");else audition(id)}

// ===== 拖拉（滑鼠、手指、觸控筆都一樣） =====
let cd=null;
function grab(e,id,clip,edge){if(e.button||cd)return;e.preventDefault();e.stopPropagation();const l=getLoop(id);cd={id,clip,edge,x0:e.clientX,y0:e.clientY,pid:e.pointerId,moved:false,n:clip?clip.n:Math.min(l.fx?1:2,D.cells)};
 if(clip){const r=$("#lane").getBoundingClientRect();cd.off=Math.floor((e.clientX-r.left)/cw)-clip.c}
 addEventListener("pointermove",dragMove);addEventListener("pointerup",dragEnd);addEventListener("pointercancel",dragEnd)}
function cellAt(x,y){const s=$("#scroll").getBoundingClientRect(),r=$("#lane").getBoundingClientRect();if(y<s.top-30||y>s.bottom+16||x<s.left-10||x>s.right+20)return-1;return clamp(Math.floor((x-r.left)/cw),0,D.cells-1)}
function dragMove(e){if(!cd||e.pointerId!==cd.pid)return;if(!cd.moved){if(Math.hypot(e.clientX-cd.x0,e.clientY-cd.y0)<7)return;cd.moved=true;const l=getLoop(cd.id);if(!cd.edge){cd.g=el("div","ghost",l.n);cd.g.style.setProperty("--c",TR[l.t].c);document.body.append(cd.g)}cd.show=$("#lane").querySelector(`.trk[data-t="${l.t}"]`).appendChild(el("div","drop"));cd.show.style.setProperty("--c",TR[l.t].c);document.body.classList.add("dragging")}
 const sc=$("#scroll"),q=sc.getBoundingClientRect();if(e.clientX>q.right-30)sc.scrollLeft+=10;else if(e.clientX<q.left+30)sc.scrollLeft-=10;
 if(cd.g)cd.g.style.transform=`translate(${e.clientX-46}px,${e.clientY-30}px)`;const c=cellAt(e.clientX,e.clientY);
 if(cd.edge){const r=$("#lane").getBoundingClientRect(),n=clamp(Math.round((e.clientX-r.left)/cw)-cd.clip.c,1,D.cells-cd.clip.c);cd.at=cd.clip.c;cd.n=n}else cd.at=c<0?-1:clamp(c-(cd.clip?cd.off:0),0,D.cells-cd.n>=0?D.cells-(cd.clip?cd.n:1):0);
 cd.show.hidden=cd.at<0;if(cd.at>=0){cd.show.style.left=cd.at*cw+"px";cd.show.style.width=Math.min(cd.n,D.cells-cd.at)*cw-3+"px"}}
function dragEnd(e){if(!cd||e.pointerId!==cd.pid)return;removeEventListener("pointermove",dragMove);removeEventListener("pointerup",dragEnd);removeEventListener("pointercancel",dragEnd);const d=cd;cd=null;d.g&&d.g.remove();d.show&&d.show.remove();document.body.classList.remove("dragging");if(e.type==="pointercancel")return;
 if(!d.moved){if(d.clip){sel=sel===d.clip?null:d.clip;drawTime()}else tapBlock(d.id);return}
 if(d.at===undefined||d.at<0)return;
 if(d.clip){if(d.at===d.clip.c&&d.n===d.clip.n)return;snap();D.clips=D.clips.filter(k=>k!==d.clip);put(d.id,d.at,d.n)}else{snap();tried(getLoop(d.id).t,d.id);put(d.id,d.at,d.n)}}
function put(id,c,n){const l=getLoop(id);n=Math.min(n,D.cells-c);const out=[];for(const k of D.clips){if(k.t!==l.t||k.c+k.n<=c||k.c>=c+n){out.push(k);continue}if(k.c<c)out.push({...k,n:c-k.c});if(k.c+k.n>c+n)out.push({...k,c:c+n,n:k.c+k.n-c-n})}
 const k=mk(id,c,n);out.push(k);D.clips=out;sel=k;changed();drawTime();const b=$("#lane .clip.sel");if(b){b.classList.add("land");const r=b.getBoundingClientRect();boom(r.left+r.width/2,r.top+r.height/2,TR[l.t].c,14)}if(!run&&!d_quiet)audition(id)}
let d_quiet=false;

// ===== 時間軸 =====
let cw=70;
function drawTime(){if(L.studio)secs();const S_=$("#scroll"),W=S_.clientWidth,hw=innerWidth<620?46:136;cw=Math.max(innerWidth<620?46:52,Math.floor((W-hw-2)/D.cells));S_.style.setProperty("--hw",hw+"px");S_.style.setProperty("--cw",cw+"px");
 const R=$("#ruler"),A=$("#lane"),H=$("#heads");R.innerHTML=A.innerHTML=H.innerHTML="";R.style.width=A.style.width=cw*D.cells+"px";
 for(let c=0;c<D.cells;c++){const b=btn("cell",String(c*2+1),()=>seek(c),`從第 ${c*2+1} 小節開始`);b.append(el("small"),el("i"));R.append(b)}
 drawSecs();$("#addbar").hidden=!L.studio;if(L.studio){$("#growbar").onclick=()=>grow(4);$("#cutbar").onclick=()=>grow(-4);$("#barn").textContent=`這段 ${D.cells*2} 小節`}
 for(const m of D.marks||[]){if(m.c>=D.cells)continue;const f=el("div","flag",m.n);f.style.left=m.c*cw+"px";R.append(f)}
 for(const id of L.tr){const t=TR[id],h=el("div","hd");h.style.setProperty("--c",t.c);const n=btn("nm","",()=>{tab=id;pick=null;drawLib()},`${t.n}：${t.d}`);n.append(el("i","",t.i),el("b","",t.n));h.append(n);const m=D.mix[id];
   const bM=btn("ms"+(m.m?" on":""),"M",()=>setMix(id,"m",!m.m),"靜音這一軌"),bS=btn("ms s"+(m.s?" on":""),"S",()=>setMix(id,"s",!m.s),"只聽這一軌");bM.setAttribute("aria-pressed",m.m);bS.setAttribute("aria-pressed",m.s);h.append(bM,bS);H.append(h);
  const r=el("div","trk"+(audible(D,id)?"":" off"));r.dataset.t=id;r.style.setProperty("--c",t.c);r.onclick=e=>{if(e.target!==r)return;const c=clamp(Math.floor((e.clientX-r.getBoundingClientRect().left)/cw),0,D.cells-1);if(pick&&getLoop(pick)&&getLoop(pick).t===id){snap();put(pick,c,Math.min(getLoop(pick).fx?1:2,D.cells-c))}else{sel=null;tab=id;pick=null;drawTime();drawLib();toast("點一塊積木，再點這裡；或直接拖上來")}};
  for(const k of D.clips.filter(k=>k.t===id&&k.c<D.cells)){const l=getLoop(k.loop);if(!l)continue;const n=Math.min(k.n,D.cells-k.c),b=el("div","clip"+(k===sel?" sel":""));b.tabIndex=0;b.setAttribute("role","button");b.setAttribute("aria-label",`${l.n}，第 ${k.c*2+1} 小節，長 ${n*2} 小節`);b.style.left=k.c*cw+"px";b.style.width=n*cw-3+"px";b.innerHTML=l.fx?thumb(l,D.prog,1):thumb2(l,k);b.append(el("b","",l.n));const g=el("span","edge");b.append(g);
   b.onpointerdown=e=>grab(e,k.loop,k,e.target===g||e.clientX>b.getBoundingClientRect().right-12);b.ondblclick=()=>{if(!l.fx)openRoll(k)};b.onkeydown=e=>{if(e.key==="Enter"){sel=k;drawTime()}};r.append(b)}A.append(r)}
 A.append(el("div","ph"));clipbar();times();goals();head(run?undefined:-1)}
function grow(d){const n=D.cells+d;if(n>MAXC)return toast(`一段最長 ${MAXC*2} 小節，再長可以開新段落`);if(n<2)return toast("已經最短了");snap();D.cells=n;const lost=D.clips.some(k=>k.c+k.n>n);D.clips=D.clips.filter(k=>k.c<n).map(k=>({...k,n:Math.min(k.n,n-k.c)}));if(sel)sel=null;changed();drawTime();if(d>0)$("#scroll").scrollLeft=1e6;else if(lost)toast("超出的積木拿掉了，可以按 ↶ 復原")}
// ---- 段落 ----
function drawSecs(){const b=$("#secs");b.hidden=!L.studio;if(!L.studio)return;b.innerHTML="";const w=whole();b.append(btn("big",run&&run.kind==="song"?"■ 停止":"▶ 播整首",()=>playAll()));
 for(const k of S.secs){const s=S.songs[k],c=btn("sec"+(s===D?" on":""),"",()=>s===D?secMenu(k):openSec(k));c.style.setProperty("--g",SCENES[s.scene].grid);c.setAttribute("aria-pressed",s===D);c.append(el("b","",s.sn),el("small","",(s===D?"⋯ ":"")+(w.segs.filter(q=>q.k===k).map(q=>mmss(q.c0*CELL*stepDur(D))).slice(0,3).join("、")||"沒排入")));b.append(c)}
 b.append(btn("","＋ 新段落",newSec),btn("","🧩 排整首歌",arrange),el("span","tip",w.segs.length?`整首 ${mmss(songEnd(w)*CELL*stepDur(w))}`:""))}
function newSec(){const w=el("div","menu"),add=(h,s,f)=>{const b=btn("",h,()=>{dlg.close();halt();openSec(f())});b.append(el("small","",s));w.append(b)};add("空白段落","從零開始",()=>addSec());if(D.clips.length)add("複製「"+D.sn+"」","改一點點，就是變化段",()=>addSec(D));
 for(const lv of LEVELS){const s=S.songs[lv.id];if(s&&s.clips.length)add("關卡作品："+lv.n,`${SCENES[s.scene].n}・${songEnd(s)*2} 小節`,()=>addSec(s,lv.n.slice(0,8)))}dialog("新段落",["做好的段落會自動存起來，也會排到整首歌的最後面。",w],[["取消",null]])}
function secMenu(k){const s=S.songs[k],i=el("input");i.type="text";i.maxLength=8;i.value=s.sn;i.setAttribute("aria-label","段落名字");const save=()=>{s.sn=i.value.trim()||s.sn;persist();drawSecs()};
 const nm=el("div","row");for(const n of["開場","探索","戰鬥","魔王","勝利","收尾"])nm.append(btn("",n,()=>{i.value=n}));
 dialog("段落",[i,nm],[["完成",save,"big"],["複製一段",()=>{save();halt();openSec(addSec(s))}],...(k!=="studio"?[["刪掉這段",()=>dialog(`刪掉「${s.sn}」？`,["整首歌裡用到它的地方也會一起拿掉。"],[["不要刪",null,"big"],["刪掉",()=>{halt();delete S.songs[k];secs();openSec(S.secs[0])}]])]]:[])])}
function markRow(i){document.querySelectorAll("#dlg .ord").forEach(r=>r.classList.toggle("now",+r.dataset.i===i));drawSecs()}
function arrange(){const box=el("div"),draw=()=>{box.innerHTML="";let t=0,seg=0;const ol=el("div","ords");S.order.forEach((k,i)=>{const s=S.songs[k],n=songEnd(s),r=el("div","ord"+(n?"":" none"));if(n)r.dataset.i=seg++;r.style.setProperty("--g",SCENES[s.scene].grid);const mv=d=>{const j=i+d;if(j<0||j>=S.order.length)return;halt();[S.order[i],S.order[j]]=[S.order[j],S.order[i]];persist();draw();times()};
   r.append(el("b","",s.sn),el("small","",n?`${tm(t)} – ${tm(t+secLen(s))}`:"還是空的，會跳過"),btn("","▲",()=>mv(-1),"往前移"),btn("","▼",()=>mv(1),"往後移"),btn("","✕",()=>{halt();S.order.splice(i,1);persist();draw();times()},"從整首歌拿掉"));t+=secLen(s);ol.append(r)});if(!S.order.length)ol.append(el("p","tip","按下面的段落加進來"));
  const p=el("div","row");p.append(el("span","lb","加到最後："));for(const k of S.secs)p.append(btn("",`＋ ${S.songs[k].sn}`,()=>{if(S.order.length>=40)return toast("最多 40 段");halt();S.order.push(k);persist();draw();times();ol.scrollTop=1e6}));box.append(ol,p,el("p","",`整首 ${mmss(t)}`));drawSecs()};draw();
 dialog("排整首歌",["同一段可以用很多次。最常見的排法：開場 → 戰鬥 → 探索 → 戰鬥 → 收尾。",box],[["▶ 播整首",null,"big"],["⬇ WAV",()=>save("wav",true)],["🎼 MIDI",()=>save("midi",true)],["完成",null]]);dlg.querySelector(":scope > .row:last-child button").onclick=()=>playAll()}
function thumb2(l,k){return thumb(l,D.prog,k.n+k.c%2).replace(/viewBox="0 0 (\d+) 24"/,(_,w)=>`viewBox="${(k.c%2)*32} 0 ${w-(k.c%2)*32} 24"`)}
function meter(x){const c=$("#ruler").children;for(let i=0;i<D.cells;i++)if(c[i])c[i].querySelector("i").style.height=x.lay[i]/5*100+"%"}
function clipbar(){const b=$("#clipbar");b.innerHTML="";if(sel&&!D.clips.includes(sel))sel=null;if(!sel){b.append(el("span","tip",D.clips.length?"點一下軌道上的積木，可以複製、拉長或打開來改":"把下面的積木拖到軌道上"));return}
 const l=getLoop(sel.loop),k=sel;b.append(el("span","nm",l.n),el("span","rng"));if(!l.fx)b.append(btn("hot","✏️ 打開",()=>openRoll(k)));
 b.append(btn("","⧉ 複製",()=>{const c=k.c+k.n;if(c>=D.cells)return toast("右邊沒有空位了");snap();d_quiet=true;put(k.loop,c,Math.min(k.n,D.cells-c));d_quiet=false}),btn("","− 縮短",()=>size(k,-1)),btn("","＋ 拉長",()=>size(k,1)),btn("","🗑",()=>{snap();D.clips=D.clips.filter(x=>x!==k);sel=null;changed();drawTime()},"刪除積木"))}
function size(k,d){const n=clamp(k.n+d,1,D.cells-k.c);if(n===k.n)return;snap();D.clips=D.clips.filter(x=>x!==k);d_quiet=true;put(k.loop,k.c,n);d_quiet=false}
function seek(c){cur=c*CELL;if(live()){halt();play()}else{head(cur);if(D.clips.length)vidSync(cur,false)}}
function head(g){if(g===undefined)return;const p=$("#lane .ph");if(g<0){g=cur}if(p){p.style.transform=`translateX(${g/CELL*cw}px)`}const s=(g+(D&&L?base()*CELL:0))*stepDur(D||{bpm:120});$("#pos").textContent=`${Math.floor(g/16)+1}.${Math.floor(g/4)%4+1}`;$("#sec").textContent=tm(s)}
function setMix(id,k,v){snap();D.mix[id][k]=v;if(k==="s"&&v)D.ev.solo=true;if(live())run.rig.setMix(D.mix);changed();drawTime()}
function mixer(){const w=el("div","mix");for(const id of L.tr){const t=TR[id],m=D.mix[id],r=el("div","ch");r.style.setProperty("--c",t.c);const i=el("input");i.type="range";i.min=0;i.max=1;i.step=.01;i.value=m.v;i.setAttribute("aria-label",t.n+"音量");let first=true;i.oninput=()=>{if(first){snap();first=false}m.v=+i.value;if(run)run.rig.setMix(D.mix);out.textContent=Math.round(m.v*100)};i.onchange=()=>{first=true;changed()};const out=el("output","",Math.round(m.v*100));
   const mb=btn("ms"+(m.m?" on":""),"M",()=>{setMix(id,"m",!D.mix[id].m);mb.classList.toggle("on",D.mix[id].m)},"靜音"),sb=btn("ms s"+(m.s?" on":""),"S",()=>{setMix(id,"s",!D.mix[id].s);sb.classList.toggle("on",D.mix[id].s)},"單獨聽");r.append(el("i","",t.i),el("b","",t.n),i,out,mb,sb);w.append(r)}
 dialog("混音台",["S 只聽這一軌，M 關掉這一軌。",w],[["▶ 播放／停止",()=>{}],["完成",null,"big"]],"");dlg.querySelector(".row button").onclick=()=>play()}

// ===== 控制列 =====
function transport(){$("#bpm").value=D.bpm;$("#bpmv").textContent=D.bpm;$("#prog").value=D.prog;$("#scene").textContent=SCENES[D.scene].i+" "+SCENES[D.scene].n;ST.sc=SCENES[D.scene];document.body.style.setProperty("--grid",ST.sc.grid)}
for(const k in PROGS){const o=el("option","",`${PROGS[k].n}　${PROGS[k].ch.join(" ").replace("Bb","B♭")}`);o.value=k;$("#prog").append(o)}
$("#prog").onchange=e=>{snap();D.prog=e.target.value;if(!live()&&D.clips.length)toast(PROGS[D.prog].d+"。按 ▶ 聽聽看差別");changed();drawTime();drawLib()};
let bpmS=false;$("#bpm").oninput=e=>{if(!bpmS){snap();bpmS=true}D.bpm=+e.target.value;$("#bpmv").textContent=D.bpm;times();head(run?undefined:-1)};$("#bpm").onchange=()=>{bpmS=false;changed();drawSecs();times()};
$("#play").onclick=play;$("#rew").onclick=()=>seek(0);$("#loop").onclick=e=>{const b=e.currentTarget,v=b.getAttribute("aria-pressed")!=="true";b.setAttribute("aria-pressed",v);if(run&&run.kind==="main")run.loop=v};
$("#undo").onclick=()=>back(undo,redo);$("#redo").onclick=()=>back(redo,undo);$("#mixb").onclick=mixer;
$("#map").onclick=()=>showMap();$("#info").onclick=()=>intro();$("#next").onclick=()=>nextLevel();
function nextLevel(){const i=LEVELS.indexOf(L);i+1<LEVELS.length?enter(LEVELS[i+1]):showMap()}
$("#scene").onclick=()=>scenes();
function demoSong(k){const c=SCENES[k];return{cells:8,bpm:c.bpm,prog:c.prog,scene:k,clips:c.demo.map(a=>mk(...a)),mix:newMix(),marks:[]}}
function scenes(){const w=el("div","cards");for(const k in SCENES){const c=SCENES[k],d=el("div","card"+(D.scene===k?" on":""));d.style.setProperty("--a",c.sky[1]);d.style.setProperty("--g",c.grid);d.append(el("h3","",c.i+" "+c.n),el("p","",c.d),el("small","",`BPM ${c.bpm}　${PROGS[c.prog].n}和弦`));const r=el("div","row");
  const lb=btn("","▶ 聽示範",()=>{const on=run&&run.kind==="demo"&&run.id===k;halt();w.querySelectorAll(".lis").forEach(x=>x.textContent="▶ 聽示範");if(on)return;const s=demoSong(k);ST.sc=c;go({kind:"demo",id:k,song:()=>s,end:()=>8*CELL,loop:false});lb.textContent="■ 停止"});lb.classList.add("lis");
  r.append(lb,btn("big","用這個場景",()=>{snap();D.scene=k;D.bpm=c.bpm;D.prog=c.prog;dlg.close();changed();transport();drawTime();drawLib()}));
  if(L.studio)r.append(btn("","拆開示範來改",()=>{snap();const s=demoSong(k);Object.assign(D,{scene:k,bpm:s.bpm,prog:s.prog,clips:s.clips,cells:Math.max(D.cells,8)});dlg.close();sel=null;changed();transport();drawTime();drawLib();toast("載入了！不喜歡可以按 ↶ 復原")}));d.append(r);w.append(d)}
 dialog("選場景",[w],[["關閉",null]],"wide");dlg.addEventListener("close",()=>{if(D)transport()},{once:true})}
$("#more").onclick=()=>{const w=el("div","menu"),add=(h,s,f)=>{const b=btn("",h,()=>{dlg.close();f()});b.append(el("small","",s));w.append(b)};
 add("⬇ 下載 WAV","聲音檔，直接放進剪輯軟體",()=>save("wav"));add("🎼 下載 MIDI","音符檔，給 GarageBand、Logic 等 DAW",()=>save("midi"));
 add("🎬 放進我的影片","邊看遊戲畫面邊編曲，影片不會上傳",()=>$("#file").click());if(video.src)add("✖ 收起影片","回到戰鬥畫面",closeVideo);
 add("🚩 在這裡插旗子","記住影片裡發生事情的時間",addFlag);add("📦 帶入作品","把其他關卡做的拿來接著用",bring);
 if(!L.studio&&D.clips.length)add("🧩 存成段落","放進自由創作，跟其他段落接成一整首",()=>{const lv=L;secs();addSec(D,lv.n.slice(0,8));toast("存好了！在「自由創作」裡可以接成一整首",3500)});
 add("🧹 清空重來","可以按 ↶ 復原",()=>{halt();snap();D.clips=[];sel=null;cur=0;changed();drawTime()});dialog("更多",[w],[["關閉",null]])};
$("#dl").onclick=()=>L.studio&&whole().segs.length>1?dialog("下載作品",[`整首 ${mmss(songEnd(whole())*CELL*stepDur(D))}，或只要「${D.sn}」這一段。`,"WAV 是聲音，MIDI 是音符，可以用 DAW 繼續編。"],[["⬇ 整首 WAV",()=>save("wav",true),"big"],["🎼 整首 MIDI",()=>save("midi",true),"big"],["⬇ 這段 WAV",()=>save("wav")],["🎼 這段 MIDI",()=>save("midi")],["取消",null]]):dialog("下載作品",["WAV 是聲音，直接拖進剪輯軟體就能當配樂。","MIDI 是音符，用 GarageBand、Logic、Cubase 打開可以繼續編。"],[["⬇ WAV",()=>save("wav"),"big"],["🎼 MIDI",()=>save("midi"),"big"],["取消",null]]);
async function save(k,all){const lv=L,s=clone(all?whole():D);if(!s.clips.length)return toast("先放幾塊積木再下載");if(k==="wav"&&songEnd(s)*CELL*stepDur(s)>900)return toast("超過 15 分鐘了，WAV 請分段下載；MIDI 可以整首下載",5000);if(!all&&lv.studio&&S.secs.length>1)s.name=(S.songs.studio.name||"我的配樂")+" "+D.sn;halt();let blob;if(k==="wav"){toast("正在混音…",60000);try{blob=wavBlob(await renderWav(s,p=>toast(`正在混音… ${Math.round(p*100)}%`,60000)))}catch(e){console.error(e);return toast("這次沒有成功，再按一次試試")}}else blob=new Blob([midiBytes(s)],{type:"audio/midi"});
 const a=el("a"),u=URL.createObjectURL(blob);a.href=u;a.download=`${(s.name||"我的配樂").replace(/[\\/:*?"<>|]/g,"")}.${k==="wav"?"wav":"mid"}`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);toast(k==="wav"?"下載好了，放進影片試試！":"MIDI 下載好了，用 DAW 打開看看！");if(L===lv)ev(k)}
function bring(){const w=el("div","menu");let n=0;for(const lv of[...LEVELS,STUDIO]){const s=S.songs[lv.id];if(lv===L||!s||!s.clips.length)continue;n++;const b=btn("",(lv.studio?"":`${LEVELS.indexOf(lv)+1} `)+lv.n,()=>{dlg.close();halt();snap();D.clips=clone(s.clips).filter(k=>L.tr.includes(k.t)&&k.c<D.cells).map(k=>({...k,n:Math.min(k.n,D.cells-k.c)}));Object.assign(D,{bpm:s.bpm,prog:s.prog,scene:s.scene});sel=null;changed();transport();drawTime();drawLib();toast("帶進來了，接著改吧")});b.append(el("small","",`${SCENES[s.scene].n}・${s.clips.length} 塊積木`));w.append(b)}dialog("帶入作品",[n?"會換掉現在軌道上的積木（可以按 ↶ 復原）。":"還沒有其他作品。",w],[["取消",null]])}

// ===== 影片（只在這台裝置播放） =====
const video=$("#vid");
$("#file").onchange=e=>{const f=e.target.files[0];e.target.value="";if(!f)return;closeVideo();video.src=URL.createObjectURL(f);video.hidden=false;ST.video=true;video.volume=.25;video.onerror=()=>{closeVideo();toast("這個影片格式打不開，轉成 MP4 再試試",4000)};video.onloadedmetadata=()=>{const n=Math.ceil(video.duration/(stepDur(D)*CELL));toast(`影片 ${Math.round(video.duration)} 秒，在這個速度大約是 ${n} 格`,5000);vidSync(cur,false)}};
function closeVideo(){if(video.src){video.pause();URL.revokeObjectURL(video.src);video.removeAttribute("src");video.load()}video.onerror=null;video.hidden=true;ST.video=false}
function vidSync(g,p){if(!video.src)return;const t=(g+(run&&run.kind==="song"?0:secOff()*CELL))*stepDur(D);if(t<(video.duration||0)){if(Math.abs(video.currentTime-t)>.12)video.currentTime=t;if(p&&video.paused)video.play().catch(()=>{})}else video.pause()}
function addFlag(){const c=clamp(Math.floor(cur/CELL),0,D.cells-1),i=el("input");i.type="text";i.maxLength=10;i.placeholder="例如：打到魔王";i.setAttribute("aria-label","旗子名稱");const old=(D.marks||[]).find(m=>m.c===c);if(old)i.value=old.n;dialog(`旗子：第 ${c*2+1} 小節`,[`時間 ${timeAt(c)}。先點軌道最上面的時間，可以換位置。`,i],[["插旗",()=>{snap();D.marks=(D.marks||[]).filter(m=>m.c!==c);D.marks.push({c,n:i.value.trim()||"重點"});changed();drawTime()},"big"],...(old?[["拿掉旗子",()=>{snap();D.marks=D.marks.filter(m=>m.c!==c);changed();drawTime()}]]:[]),["取消",null]])}

// ===== 鋼琴捲簾／鼓格 =====
let roll=null;
const NOTE=["C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B"];
const DEF={bass:["acid",33,57],harm:["pno",48,79],pulse:["pluck",52,84],lead:["saw",60,86]};
const VOICES={bass:["acid","str","pizz","tri","brsL"],harm:["str","pno","choir","pad","gtr"],pulse:["pluck","spic","sqr","hrp","glk"],lead:["saw","tpt","str","sqr","fl","gtrL"]};
const ZH={acid:"合成低音",str:"弦樂",pizz:"撥弦",tri:"像素低音",brsL:"低音銅管",pno:"鋼琴",choir:"合唱",pad:"太空",gtr:"破音吉他",pluck:"霓虹",spic:"弦樂短弓",sqr:"8-bit",hrp:"豎琴",glk:"鐘琴",saw:"雷射",tpt:"小號",fl:"長笛",gtrL:"吉他獨奏",brsS:"銅管短音",hn:"法國號",trm:"發抖弦樂",timp:"定音鼓",sub:"超低音"};
function openRoll(clip,trk){halt();const l=clip&&getLoop(clip.loop),t=clip?clip.t:trk,kit=t==="drum";const ns=l?clone(render(l,D.prog)):[];
 let rows;if(kit){const u=[...new Set(ns.map(n=>n.p))],base=u.length&&u.every(k=>["ck","cs","ch"].includes(k))||!u.length&&D.scene==="chip"?["ck","cs","ch","crash","tick"]:["kick","snare","hat","ohat","clap","crash","taiko","taikoS"];rows=[...new Set([...u,...base])].slice(0,10);const o=Object.keys(KIT);rows.sort((a,b)=>o.indexOf(b)-o.indexOf(a))}
 else{let[,lo,hi]=DEF[t];if(ns.length){const a=ns.map(n=>n.p),mn=Math.min(...a),mx=Math.max(...a),c=(mn+mx)/2;lo=Math.min(mn-2,Math.round(c-12));hi=Math.max(mx+2,lo+24)}rows=[];for(let p=hi;p>=lo;p--)rows.push(p)}
 const bpv=innerWidth>=1000?4:innerWidth>=600?2:1;roll={clip,src:l,t,kit,ns,orig:JSON.stringify(ns),ins:l?l.ins:kit?null:DEF[t][0],rows,len:t==="lead"?4:t==="harm"?16:2,page:0,bpv,pos:-1,drag:null,cell0:clip?clip.c-clip.c%2:0,band:true};
 if(l)D.ev.opened=true;const R=roll,bar=el("div","rbar"),cv=el("canvas","rcv"),bt=(h,f,lab)=>{const b=btn("",h,f,lab);bar.append(b);return b};
 const pb=bt("▶ 聽",()=>{if(run&&run.kind==="roll"){halt();pb.textContent="▶ 聽";return}const s=()=>({...D,clips:D.clips.filter(k=>k!==R.clip),mix:Object.fromEntries(Object.entries(D.mix).map(([k,m])=>[k,{...m,m:k!==R.t&&m.m,s:false}]))});go({kind:"roll",song:s,from:R.cell0*CELL,base:R.cell0*CELL,end:()=>(R.cell0+2)*CELL,loop:true,roll:()=>({t:R.t,notes:R.live||(R.live=R.ns.map(n=>({...n}))),ins:R.ins,kit:R.kit,band:R.band})});pb.textContent="■ 停"});pb.className="big";
 const bb=bt("🎧 跟伴奏",()=>{R.band=!R.band;bb.setAttribute("aria-pressed",R.band)});bb.setAttribute("aria-pressed",true);
 if(!kit){const g=el("div","seg");for(const[n,h]of[[1,"1/16"],[2,"1/8"],[4,"1/4"],[8,"1/2"],[16,"1/1"]]){const b=btn("",h,()=>{R.len=n;[...g.children].forEach(x=>x.setAttribute("aria-pressed",x===b))},`音符長度 ${h}`);b.setAttribute("aria-pressed",R.len===n);g.append(b)}bar.append(g);const v=el("select");v.setAttribute("aria-label","音色");for(const k of new Set([R.ins,...VOICES[t]])){const o=el("option","",ZH[k]||k);o.value=k;v.append(o)}v.value=R.ins;v.onchange=()=>{R.ins=v.value;one(R.rows[Math.floor(R.rows.length/2)])};bar.append(v)}
 const pg=el("div","seg");if(bpv<4){const n=4/bpv;for(let i=0;i<n;i++){const b=btn("",bpv===1?`${i+1}`:`${i*2+1}–${i*2+2}`,()=>{R.page=i;[...pg.children].forEach(x=>x.setAttribute("aria-pressed",x===b));rdraw()},`第 ${i*bpv+1} 小節`);b.setAttribute("aria-pressed",i===0);pg.append(b)}bar.append(el("span","lb","小節"),pg)}
 bt("重複第 1 小節",()=>{R.ns=R.ns.filter(n=>n.s<16);const a=R.ns.map(n=>({...n,l:Math.min(n.l,16-n.s)}));R.ns=[0,1,2,3].flatMap(b=>a.map(n=>{const m={...n,s:n.s+b*16};if(!kit&&b)return morph1(m,0,b);return m}));touch()},"把第 1 小節複製到後面，並配合和弦");bt("清空",()=>{R.ns=[];touch()});
 const row=el("div","row"),name=el("input");name.type="text";name.maxLength=8;name.value=l?(S.custom[l.id]?l.n:l.n.slice(0,6)+" 改"):"我的"+TR[t].n;name.setAttribute("aria-label","積木名字");row.append(name,btn("","不改了",()=>dlg.close()),btn("big","完成",()=>saveRoll(name.value)));
 dialog(l?"打開積木："+l.n:"自己寫"+TR[t].n,[el("p","tipp",kit?"點格子就會打鼓，再點一次拿掉。按住滑過去可以連續打。":"點空格放音符，點音符拿掉，拖音符可以移動，拉右邊變長。亮的橫排是和弦音，一定好聽。"),bar,cv,row],null,"roll");R.cv=cv;bindRoll(cv);rdraw();persist();goals()}
function morph1(n,a,b){const A=PROGS[D.prog].ch[a],B=PROGS[D.prog].ch[b];let p=n.p;if(A===B)return n;if(inChord(p,A)){for(let d=0;d<4;d++){if(inChord(p-d,B)){p-=d;break}if(inChord(p+d,B)){p+=d;break}}}else if(!inScale(p,B))p+=inScale(p-1,B)?-1:1;return{...n,p}}
function touch(){if(roll){roll.live=null;rdraw()}}
function one(p){const c=audio();if(!ENG.ready||run)return;const r=one.r||(one.r=makeRig(c,newMix()));if(roll.kit)hit(r,c.currentTime+.01,p,1);else note(r,c.currentTime+.01,roll.t,roll.ins,p,.3,1)}
function rgeo(){const r=roll,cv=r.cv,W=cv.clientWidth,H=cv.clientHeight,kw=r.kit?62:44;return{W,H,kw,sw:(W-kw)/(r.bpv*16),rh:H/r.rows.length,s0:r.page*r.bpv*16}}
function rdraw(){const R=roll;if(!R||!R.cv)return;const dpr=Math.min(2,devicePixelRatio||1),h=R.kit?Math.min(innerHeight*.5,R.rows.length*40):Math.min(innerHeight*.56,R.rows.length*17);R.cv.style.height=h+"px";const{W,H,kw,sw,rh,s0}=rgeo(),g=R.cv.getContext("2d"),c=TR[R.t].c;R.cv.width=W*dpr;R.cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle="#090b16";g.fillRect(0,0,W,H);g.textBaseline="middle";g.font=`${R.kit?12:Math.min(11,rh*.8)}px system-ui`;
 R.rows.forEach((p,i)=>{const y=i*rh;for(let b=0;b<R.bpv;b++){const ch=PROGS[D.prog].ch[b+R.page*R.bpv],x=kw+b*16*sw;if(R.kit){g.fillStyle=i%2?"#11152a":"#0d1022";g.fillRect(x,y,16*sw,rh)}else{g.fillStyle=inChord(p,ch)?"#2a3563":inScale(p,ch)?"#141930":"#0a0c18";g.fillRect(x,y,16*sw,rh)}}
  if(R.kit){g.fillStyle="#1b2140";g.fillRect(0,y,kw-2,rh-1);g.fillStyle="#dfe5ff";g.fillText(KIT[p][0],6,y+rh/2)}else{const bl=[1,3,6,8,10].includes(p%12);g.fillStyle=bl?"#1b1f33":"#e9ecfa";g.fillRect(0,y,kw-2,rh-.7);g.fillStyle=bl?"#8f97ba":"#222a4a";if(rh>9||p%12===0)g.fillText(NOTE[p%12]+(p%12===0?p/12-1:""),6,y+rh/2)}
  g.fillStyle="#ffffff0d";g.fillRect(kw,y,W,1)});
 for(let i=0;i<=R.bpv*16;i++){g.fillStyle=i%16===0?"#ffffff88":i%4===0?"#ffffff38":"#ffffff12";g.fillRect(kw+i*sw,0,i%16===0?1.5:1,H)}
 if(!R.kit)for(let b=0;b<R.bpv;b++){g.fillStyle="#ffffff99";g.font="700 12px system-ui";g.fillText(PROGS[D.prog].ch[b+R.page*R.bpv].replace("b","♭"),kw+b*16*sw+5,9)}
 for(const n of R.ns){const i=R.rows.indexOf(n.p),x=kw+(n.s-s0)*sw;if(i<0||n.s+n.l<=s0||n.s>=s0+R.bpv*16)continue;const now=R.pos>=n.s&&R.pos<n.s+Math.max(n.l,2);g.fillStyle=now?"#fff":c;g.globalAlpha=(n.v||1)<.7?.6:1;const w=Math.max(4,n.l*sw-1.5);g.beginPath();g.rect(Math.max(kw,x+.5),i*rh+1,x<kw?w-(kw-x):w,rh-2);g.fill();g.globalAlpha=1;if(!R.kit&&w>12){g.fillStyle="#0006";g.fillRect(x+w-3,i*rh+1,2.5,rh-2)}}
 if(R.pos>=s0&&R.pos<s0+R.bpv*16){g.fillStyle="#fff";g.fillRect(kw+(R.pos-s0)*sw,0,2,H)}}
function bindRoll(cv){const at=e=>{const q=cv.getBoundingClientRect(),G=rgeo(),x=e.clientX-q.left,y=e.clientY-q.top;return{x,key:x<G.kw,f:(x-G.kw)/G.sw+G.s0,s:clamp(Math.floor((x-G.kw)/G.sw)+G.s0,G.s0,G.s0+roll.bpv*16-1),p:roll.rows[clamp(Math.floor(y/G.rh),0,roll.rows.length-1)]}};
 cv.onpointerdown=e=>{if(e.button||roll.drag)return;e.preventDefault();const a=at(e),R=roll;if(a.key)return one(a.p);try{cv.setPointerCapture(e.pointerId)}catch(_){}const n=[...R.ns].reverse().find(n=>n.p===a.p&&n.s<=a.s&&a.s<n.s+n.l);
  if(R.kit){if(n)R.ns=R.ns.filter(x=>x!==n);else{R.ns.push({s:a.s,l:1,p:a.p,v:1});one(a.p)}R.drag={id:e.pointerId,paint:!n,p:a.p}}
  else if(n){const edge=n.l>1&&a.f>n.s+n.l-Math.min(1,n.l*.3);R.drag={id:e.pointerId,n,edge,ds:a.s-n.s,moved:false}}
  else{const m={s:a.s,l:Math.min(R.len,64-a.s),p:a.p,v:1};R.ns.push(m);one(a.p);R.drag={id:e.pointerId,n:m,fresh:true,moved:true,s0:a.s}}touch()};
 cv.onpointermove=e=>{const d=roll&&roll.drag;if(!d||e.pointerId!==d.id)return;const a=at(e),R=roll;if(R.kit){const n=R.ns.find(n=>n.p===d.p&&n.s===a.s);if(d.paint&&!n)R.ns.push({s:a.s,l:1,p:d.p,v:1});else if(!d.paint&&n)R.ns=R.ns.filter(x=>x!==n);else return}
  else if(d.edge){const l=clamp(a.s-d.n.s+1,1,64-d.n.s);if(l===d.n.l)return;d.moved=true;d.n.l=l}else if(d.fresh){const l=a.s-d.s0+1;if(l<=R.len||l===d.n.l){if(a.p===d.n.p)return;d.n.p=a.p;one(a.p)}else d.n.l=clamp(l,1,64-d.n.s)}
  else{const s=clamp(a.s-d.ds,0,64-d.n.l);if(s===d.n.s&&a.p===d.n.p)return;d.moved=true;if(a.p!==d.n.p)one(a.p);d.n.s=s;d.n.p=a.p}touch()};
 const up=e=>{const d=roll&&roll.drag;if(!d||e.pointerId!==d.id)return;roll.drag=null;if(d.n){if(!d.moved&&!d.edge&&e.type==="pointerup")roll.ns=roll.ns.filter(x=>x!==d.n);else roll.ns=roll.ns.filter(x=>x===d.n||x.p!==d.n.p||x.s+x.l<=d.n.s||x.s>=d.n.s+d.n.l)}touch()};cv.onpointerup=up;cv.onpointercancel=up}
function saveRoll(name){const R=roll;if(!R.ns.length)return toast("先放幾個音符吧");R.ns.sort((a,b)=>a.s-b.s);const old=new Set(JSON.parse(R.orig).map(n=>`${n.s},${n.l},${n.p}`)),nw=new Set(R.ns.map(n=>`${n.s},${n.l},${n.p}`));const diff=Math.max([...nw].filter(k=>!old.has(k)).length,[...old].filter(k=>!nw.has(k)).length);
 if(R.src&&!diff&&R.ins===R.src.ins&&name.trim()===R.src.n){dlg.close();return}
 const mine=R.src&&S.custom[R.src.id],id=mine?R.src.id:"u"+S.uid++;S.custom[id]={id,t:R.t,n:name.trim()||"我的積木",notes:R.ns,kit:R.kit||undefined,ins:R.ins||undefined,prog:D.prog,rev:(mine?R.src.rev||0:0)+1,custom:true};snap();
 const c=R.clip;if(R.src)D.ev.edited=(D.ev.edited||0)+diff;dlg.close();tab=R.t;
 if(c&&D.clips.includes(c)){if(mine)sel=c;else{const from=c.loop;D.clips=D.clips.map(k=>k===c?{...k,loop:id}:k);sel=D.clips.find(k=>k.loop===id&&k.c===c.c);const n=D.clips.filter(k=>k.loop===from).length;if(n)toast("只換了這一塊，其他同名的積木沒有動")}changed();drawTime()}
 else{const free=c=>!D.clips.some(k=>k.t===R.t&&k.c<=c&&c<k.c+k.n);let a=0;while(a<D.cells&&!free(a))a++;if(a<D.cells){let n=1;while(a+n<D.cells&&free(a+n))n++;d_quiet=true;put(id,a,n);d_quiet=false;toast("放到軌道上了，按 ▶ 聽聽看")}else{changed();drawTime();toast("存進積木庫了，拖到軌道上用")}}
 drawLib();const p=$("#play").getBoundingClientRect();boom(p.left,p.top,TR[R.t].c,40)}

// ===== 全螢幕碎片、過關畫面 =====
const fx=$("#boom"),fg=fx.getContext("2d");let bits=[];
function boom(x,y,c,n,pw=1){if(calm)n=Math.ceil(n/5);for(let i=0;i<n&&bits.length<700;i++){const a=Math.random()*6.283,v=(80+Math.random()*320)*pw;bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-140*pw,s:3+Math.random()*8*pw,r:Math.random()*6,w:(Math.random()-.5)*14,c:Math.random()<.2?"#fff":c,t:1})}}
function fanfare(){const c=audio();if(!ENG.ready)return;const r=makeRig(c,newMix()),t=c.currentTime+.05;fxHit(r,t,"impact",2);[[0,"tpt",60],[.16,"tpt",64],[.32,"tpt",67],[.48,"tpt",72]].forEach(([d,i,p],k)=>note(r,t+d,"lead",i,p,k===3?.4:.12,1));for(const[d,l,ch]of[[.48,.42,[53,57,60,65]],[.95,.42,[55,59,62,67]],[1.42,2.2,[48,55,60,64,67,72]]]){ch.forEach(p=>{note(r,t+d,"harm",p<60?"brsL":"tpt",p,l,.7);note(r,t+d,"harm","str",p,l,.7)});hit(r,t+d,"taiko",1);hit(r,t+d,"bd",1)}[76,79].forEach((p,i)=>note(r,t+1.42,"lead","tpt",p,2.1,i?.7:1));hit(r,t+1.42,"clash",1);for(let i=0;i<8;i++)hit(r,t+1.42+i*.09,"msn",.5+i*.06);for(let i=0;i<7;i++)note(r,t+1.5+i*.07,"pulse","glk",[72,76,79,84,88,91,96][i],.6,.8)}
const xp=()=>LEVELS.filter(l=>S.done[l.id]).length,rank=n=>RANKS[Math.min(RANKS.length-1,Math.floor(n*(RANKS.length-1)/LEVELS.length))];
function win(){const lv=L,a=xp();S.done[lv.id]=true;persist();const b=xp();halt();ST.hp=0;ST.hpv=0;stageWin();fanfare();document.body.classList.add("quake");setTimeout(()=>document.body.classList.remove("quake"),900);
 const W=innerWidth,H=innerHeight,cs=TRACKS.map(t=>t.c);for(let k=0;k<(calm?2:9);k++)setTimeout(()=>boom(W*(.1+.8*Math.random()),H*(.15+.5*Math.random()),cs[k%6],60,1.5),k*190);
 const w=$("#win");w.innerHTML="";w.hidden=false;const fin=b===LEVELS.length,box=el("div","wbox");box.append(el("div","rays"),el("div","stamp",fin?"傳說達成":"任務完成"),el("div","en",fin?"ALL MISSIONS CLEAR":"MISSION COMPLETE"),el("div","sr","S"));const x=el("div","xp"),i=el("i");i.style.width=a/LEVELS.length*100+"%";x.append(i);const up=rank(a)!==rank(b);box.append(x,el("div","rk",(up?"升級！":"")+rank(b)+`　${b}/${LEVELS.length}`),el("p","daw",lv.daw));if(up)box.querySelector(".rk").classList.add("up");const r=el("div","row");r.append(btn("big",lv===LEVELS.at(-1)?"看任務地圖":"下一關 ▶",()=>{endWin();nextLevel()}),btn("","留在這裡繼續玩",()=>{endWin();ST.dead=0;goals()}));box.append(r);w.append(box);setTimeout(()=>i.style.width=b/LEVELS.length*100+"%",900);r.firstChild.focus({preventScroll:true})}
function endWin(){$("#win").hidden=true;$("#win").innerHTML=""}

// ===== 地圖、進關 =====
function showMap(){halt();endWin();closeVideo();L=D=null;clearTimeout(winT);$("#game").hidden=true;const m=$("#mapv");m.hidden=false;m.innerHTML="";const h=el("header"),n=xp();h.append(el("h1","","方塊戰歌"),el("p","sub","BLOCKSCORE　幫你的遊戲影片做配樂"));const x=el("div","xp"),i=el("i");i.style.width=n/LEVELS.length*100+"%";x.append(i);h.append(x,el("p","rk",`${rank(n)}　${n}/${LEVELS.length}`));m.append(h);
 const st=btn("studio","",()=>enter(STUDIO));st.append(el("b","","🎛️ 自由創作"),el("span","","不闖關，直接做自己的配樂"));m.append(st);
 WORLDS.forEach((w,wi)=>{const s=el("section","world");s.append(el("h2","",`${w.i} ${w.n}`),el("p","",w.d));const g=el("div","lv");LEVELS.forEach((l,k)=>{if(l.w!==wi)return;const b=btn("node"+(S.done[l.id]?" done":""),"",()=>enter(l));b.style.setProperty("--g",SCENES[l.sc].grid);b.style.setProperty("--a",SCENES[l.sc].sky[1]);b.append(el("i","",String(k+1)),el("b","",l.n),el("small","",S.done[l.id]?"★ 完成":SCENES[l.sc].i+" "+SCENES[l.sc].n));g.append(b)});s.append(g);m.append(s)});m.append(el("p","foot","每一關都可以直接玩，不用照順序。管弦樂取樣：VSCO 2 Community Edition（CC0 公有領域）。"));scrollTo(0,0)}
function enter(lv){halt();endWin();if(dlg.open)dlg.close();closeVideo();clearTimeout(winT);L=lv;if(lv.studio){secs();D=S.songs[S.cur]}else D=songOf(lv);S.at=lv.id;persist();sel=pick=null;undo=[];redo=[];cur=0;tab=lv.tr.at(-1)==="fx"?"drum":lv.tr.find(t=>!D.clips.some(k=>k.t===t))||lv.tr[0];goals.last=undefined;Object.assign(ST,{dead:0,hpv:1,P:[],R:[],L:[],charge:0});
 $("#mapv").hidden=true;$("#game").hidden=false;$("#title").textContent=(lv.studio?"":`${LEVELS.indexOf(lv)+1} `)+lv.n;transport();stageSize();drawLib();drawTime();scrollTo(0,0);if(!D.ev.seen){D.ev.seen=true;persist();intro()}if(innerHeight<480&&innerWidth>innerHeight)toast("手機直著拿，比較好操作",3500)}
function intro(){const u=el("ul","mis");L.goals.forEach(g=>u.append(el("li","",g.t)));const d=el("p","daw",L.daw);dialog((L.studio?"":`任務 ${LEVELS.indexOf(L)+1}　`)+L.n,[...L.say,...(L.goals.length?[u]:[]),...(L.daw?[d]:[])],[["開始！",null,"big"],...(L.studio?[["選場景",scenes]]:[])])}

// ===== 每一格畫面 =====
let last=performance.now();
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;
 if(run&&ac){const T=ac.currentTime-(ac.outputLatency||0);while(run&&queue.length){let bi=-1;for(let i=0;i<queue.length;i++)if(queue[i].t<=T&&(bi<0||queue[i].t<queue[bi].t))bi=i;if(bi<0)break;const e=queue.splice(bi,1)[0];
   if(e.g!==undefined){run.at=e;if(run.kind==="roll"){if(roll){roll.pos=e.g%64;rdraw()}}else if(run.kind==="main"){cur=e.g;if(e.g%16===0)vidSync(e.g,true);if(e.g%4===0)heardProg()}else if(run.kind==="song"){const w=whole(),q=segAt(w,e.g);if(q){if(run.c0!==q.c0){run.c0=q.c0;if(q.s!==D)openSec(q.k,true);else times()}if(run.row!==q.i){run.row=q.i;markRow(q.i)}cur=e.g-q.c0*CELL;if(e.g%16===0)vidSync(e.g,true)}}}
   else if(e.pass){if(run.kind==="main"){if(e.full&&!D.ev.played)ev("played");if(!run.loop){halt();cur=0;head(0)}}else if(run.kind==="song"){halt();cur=0;head(0);markRow(-1)}else if(run.kind!=="roll"&&run.done){const k=run.kind;halt();if(k==="demo")dlg.querySelectorAll(".lis").forEach(x=>x.textContent="▶ 聽示範")}}
   else stageHit(e)}
  if(live()&&run.at){head((run.kind==="song"?cur:run.at.g)+Math.min(1,(T-run.at.t)/stepDur(D)));follow()}}
 if(L){stageDraw(dt,now)}
 if(bits.length||fx.dirty){if(fx.width!==innerWidth||fx.height!==innerHeight){fx.width=innerWidth;fx.height=innerHeight}fg.clearRect(0,0,fx.width,fx.height);fx.dirty=bits.length>0;for(const p of bits){p.vy+=700*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.w*dt;p.t-=dt*.7;fg.save();fg.translate(p.x,p.y);fg.rotate(p.r);fg.globalAlpha=clamp(p.t*2,0,1);fg.fillStyle=p.c;fg.fillRect(-p.s/2,-p.s/2,p.s,p.s);fg.fillStyle="#0003";fg.fillRect(-p.s/2,p.s*.15,p.s,p.s*.35);fg.restore()}bits=bits.filter(p=>p.t>0)}
 requestAnimationFrame(frame)}
function follow(){const s=$("#scroll");if(s.scrollWidth<=s.clientWidth+4||cd)return;const x=cur/CELL*cw,v=s.clientWidth-parseInt(s.style.getPropertyValue("--hw"));if(x<s.scrollLeft||x>s.scrollLeft+v-cw*.5)s.scrollLeft=Math.max(0,x-cw*.5)}
let ow=innerWidth;addEventListener("resize",()=>{if(!L)return;stageSize();if(roll){roll.bpv=innerWidth>=1000?4:innerWidth>=600?2:1;roll.page=0;rdraw()}if(innerWidth!==ow){ow=innerWidth;drawTime()}});
addEventListener("keydown",e=>{if(!L||e.target.closest("input,select"))return;const m=e.metaKey||e.ctrlKey;if(e.code==="Space"){if(dlg.open||!$("#win").hidden)return;e.preventDefault();document.activeElement.blur();play()}else if(m&&e.key.toLowerCase()==="z"&&!dlg.open){e.preventDefault();e.shiftKey?back(redo,undo):back(undo,redo)}else if((e.key==="Backspace"||e.key==="Delete")&&sel&&!dlg.open){e.preventDefault();snap();D.clips=D.clips.filter(x=>x!==sel);sel=null;changed();drawTime()}});
stageInit($("#stage"));showMap();requestAnimationFrame(frame);if(VW)viewStart();else syncStart();
