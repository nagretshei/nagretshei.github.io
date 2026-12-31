"use strict";
const $=s=>document.querySelector(s);
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.textContent=h;return e};
const calm=matchMedia("(prefers-reduced-motion:reduce)").matches;
// ===== 音 =====
// 位置 s、長度 l 的單位都是半拍；r 是音階由低到高第幾個音
const SCALES={five:[60,62,64,65,67],major:[60,62,64,65,67,69,71,72],nine:[60,62,64,65,67,69,71,72,74],cminor:[60,62,63,65,67],aminor:[57,59,60,62,64,65,68,69]};
const SCALE_NAME={five:"☀️ 大調",major:"☀️ 大調",cminor:"🌙 小調",aminor:"🌙 小調"};
const isMinor=s=>s==="cminor"||s==="aminor";
const PC={0:["Do","C","#ff5d6c",0],2:["Re","D","#ff9a3d",1],3:["Mi♭","E♭","#c9a24a",2],4:["Mi","E","#ffd93b",2],5:["Fa","F","#6fdc6a",3],7:["Sol","G","#35d6cf",4],8:["Sol♯","G♯","#39a9e0",4],9:["La","A","#7f9bff",5],11:["Si","B","#c58bff",6]};
const info=m=>{const p=PC[m%12];return{n:p[0]+(m>=72?"˙":""),l:p[1],c:p[2],b:p[3],sad:m%12===3||m%12===8}};
const freq=m=>440*2**((m-69)/12);
const CHORDS={maj:[{n:"I",t:"Do Mi Sol",b:48,v:[55,60,64],c:"#ff8c97"},{n:"IV",t:"Fa La Do",b:41,v:[57,60,65],c:"#8fe58b"},{n:"V",t:"Sol Si Re",b:43,v:[55,59,62],c:"#6fe3dd"},{n:"V7",t:"Sol Si Re Fa",b:43,v:[55,59,62,65],c:"#6fe3dd"}],
 min:[{n:"i",t:"La Do Mi",b:45,v:[57,60,64],c:"#a9b9ff"},{n:"iv",t:"Re Fa La",b:50,v:[57,62,65],c:"#ffbd80"},{n:"V",t:"Mi Sol♯ Si",b:40,v:[56,59,64],c:"#ffe87f"},{n:"V7",t:"Mi Sol♯ Si Re",b:40,v:[56,59,62,64],c:"#ffe87f"}]};
const chordOf=(song,i)=>i===null||i===undefined?null:CHORDS[isMinor(song.scale)?"min":"maj"][i];
const KIND={Q:["問句","#ffd93b"],A:["A","#ff8c97"],B:["B","#a9b9ff"],V:["A′","#ffbd80"]};
const TIMBRES={box:"音樂盒",wood:"木琴",bubble:"泡泡"},SPEEDS={slow:["🐢 慢",72],mid:["🐈 中",104],fast:["🐇 快",144]};
const LEN_NAME={1:"八分音符，半拍",2:"四分音符，1 拍",4:"二分音符，2 拍",8:"全音符，4 拍"};

// ===== 存檔 =====
const KEY="melody-stars-v2";
let S={timbre:"box",speed:"mid",done:{},drafts:{},shelf:[],all:false,uid:1};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.drafts)S={...S,...s};
  else{const o=JSON.parse(localStorage.getItem("melody-stars-v1"));if(o&&Array.isArray(o.song)){S.drafts.five={scale:"five",name:o.name||"",ev:{},chords:[],notes:o.song.flatMap((r,i)=>r===null?[]:[{s:i*2,l:2,r:4-r}])};
    if(TIMBRES[o.timbre])S.timbre=o.timbre;if(SPEEDS[o.speed])S.speed=o.speed}}}catch(e){}
let warned=false;
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){if(!warned){warned=true;toast("這個瀏覽器不能存檔，記得下載作品")}}};
// 和弦每半小節一格，"-" 是長積木的後半；一小節一個的寫法會自動展開
const expand=(ch,bars)=>ch.length===bars?ch.flatMap(x=>[x,x===null?null:"-"]):ch;
const clone=o=>JSON.parse(JSON.stringify(o));
function sample(k){const d=SAMPLES[k],notes=[];let s=0;d.tune.split("|").forEach(b=>b.trim().split(/\s+/).forEach(x=>{if(x==="-")notes[notes.length-1].l+=2;else notes.push({s,l:2,r:+x});s+=2}));
  return{id:"sample"+k,kind:k,name:d.name,song:{meter:4,bars:d.chords.length,scale:d.scale,notes,chords:expand(d.chords,d.chords.length)}}}
const itemsOf=k=>[...S.shelf.filter(i=>i.kind===k).reverse(),sample(k)];
const findItem=id=>S.shelf.find(i=>i.id===id)||(String(id).startsWith("sample")?sample(id.slice(6)):null);

// ===== 角色 =====
const BODY=['<path d="M50 14 Q92 14 92 60 Q92 92 50 92 Q8 92 8 60 Q8 14 50 14Z"/>',
 '<path d="M52 6 Q58 22 74 38 Q90 54 86 71 Q79 93 50 93 Q21 93 14 71 Q10 54 26 38 Q44 22 52 6Z"/>',
 '<path d="M50 7 Q57 7 61 18 L67 31 L82 33 Q96 36 90 47 L78 60 L82 77 Q83 93 69 88 L50 80 L31 88 Q17 93 18 77 L22 60 L10 47 Q4 36 18 33 L33 31 L39 18 Q43 7 50 7Z"/>',
 '<path d="M50 9 Q64 7 68 22 Q84 18 89 33 Q93 45 82 53 Q95 66 84 79 Q73 91 60 83 Q50 98 38 85 Q23 91 14 78 Q7 64 19 54 Q5 44 12 31 Q20 18 33 23 Q37 9 50 9Z"/>',
 '<path d="M18 38 L22 12 L42 25 Q50 23 58 25 L78 12 L82 38 Q94 58 82 77 Q70 92 50 92 Q30 92 18 77 Q6 58 18 38Z"/>',
 '<path d="M24 40 Q12 6 30 6 Q42 8 43 32 L57 32 Q58 8 70 6 Q88 6 76 40 Q92 54 86 74 Q76 93 50 93 Q24 93 14 74 Q8 54 24 40Z"/>',
 '<path d="M50 92 Q6 66 8 38 Q12 14 34 16 Q46 18 50 30 Q54 18 66 16 Q88 14 92 38 Q94 66 50 92Z"/>'];
const creature=o=>`<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="${o.c}" stroke="#2a1640" stroke-opacity=".28" stroke-width="3" stroke-linejoin="round">${BODY[o.b]}</g>
<ellipse cx="31" cy="44" rx="8" ry="4.500" fill="#fff" opacity=".5" transform="rotate(-28 31 44)"/>
<g class="eyes-o" fill="#2a1640"><circle cx="36" cy="56" r="5.500"/><circle cx="64" cy="56" r="5.500"/><circle cx="38" cy="54" r="1.900" fill="#fff"/><circle cx="66" cy="54" r="1.900" fill="#fff"/></g>
<g class="eyes-h" fill="none" stroke="#2a1640" stroke-width="4" stroke-linecap="round"><path d="M30 58 Q36 49 42 58M58 58 Q64 49 70 58"/></g>
<g fill="#ff4f86" opacity=".45"><ellipse cx="26" cy="66" rx="6" ry="4"/><ellipse cx="74" cy="66" rx="6" ry="4"/></g>
<path class="eyes-o" d="${o.sad?"M44 71 Q50 65 56 71":"M44 65 Q50 71 56 65"}" fill="none" stroke="#2a1640" stroke-width="3.500" stroke-linecap="round"/><path class="eyes-h" d="M42 64 Q50 82 58 64Z" fill="#2a1640"/></svg>`;
$("#cat").innerHTML=`<svg viewBox="0 0 100 80"><path d="M82 62 Q102 54 93 33" fill="none" stroke="#fff6e6" stroke-width="9" stroke-linecap="round"/>
<ellipse cx="54" cy="61" rx="33" ry="17" fill="#fff6e6"/><path d="M11 27 L15 3 L32 15 Q39 13 46 15 L62 3 L66 27 Q72 55 39 56 Q5 55 11 27Z" fill="#fff6e6"/>
<path d="M17 17 L19 9 L26 14ZM60 17 L58 9 L51 14Z" fill="#ff9db5"/><g fill="#2a1640"><ellipse cx="27" cy="33" rx="4" ry="5"/><ellipse cx="51" cy="33" rx="4" ry="5"/></g>
<path d="M33 41 Q36 45 39 41 Q42 45 45 41" fill="none" stroke="#2a1640" stroke-width="2.600" stroke-linecap="round"/><path d="M36.500 38h5l-2.500 3z" fill="#ff7c9c"/>
<path d="M27 56 Q40 64 55 55" fill="none" stroke="#ff5d6c" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="63" r="4.500" fill="#ffd93b"/><g fill="#fff6e6"><circle cx="34" cy="75" r="5"/><circle cx="72" cy="75" r="5"/></g></svg>`;
const noteIcon=l=>`<svg viewBox="0 0 24 26" aria-hidden="true"><ellipse cx="9" cy="20" rx="5.500" ry="4" transform="rotate(-18 9 20)" fill="${l>=4?"none":"currentColor"}" stroke="currentColor" stroke-width="2.200"/>${l<8?'<path d="M14 19V3" stroke="currentColor" stroke-width="2.200"/>':""}${l===1?'<path d="M14 3Q15 9 20 11" fill="none" stroke="currentColor" stroke-width="2.600"/>':""}</svg>`;

// ===== 狀態 =====
let L=null,D=null; // 目前關卡、目前草稿
let len=2,page=0,bpp=1,cells=[],keys=[],heads=[],slots=[],noteEls=new Map(),geo={cw:50,ch:50};
const song=()=>({meter:L.meter,bars:L.bars,scale:D.scale,notes:D.notes,chords:D.chords,poly:L.poly});
const rows=()=>SCALES[D.scale],barT=()=>L.meter*2,total=()=>L.bars*barT();
const pages=()=>Math.ceil(L.bars/bpp);
for(const i of S.shelf)i.song.chords=expand(i.song.chords,i.song.bars);
for(const l of LEVELS)if(l.lane&&S.drafts[l.id])S.drafts[l.id].chords=expand(S.drafts[l.id].chords,l.bars);
function draft(lv){let d=S.drafts[lv.id];if(!d){d=S.drafts[lv.id]=lv.train?{cars:[],name:"",ev:{}}:{notes:[],chords:Array(lv.lane?lv.bars*2:0).fill(null),scale:lv.scales[0],name:"",ev:{}};
  if(lv.need)loadSource(lv,d,itemsOf(lv.need)[0])}return d}
function loadSource(lv,d,it){d.src=it.id;d.base=clone(it.song.notes);d.ev={};const n=clone(it.song.notes);
  if(lv.lock)d.notes=[...n.filter(x=>x.s<lv.lock*8),...d.notes.filter(x=>x.s>=lv.lock*8)];
  else{d.notes=n;d.chords=!lv.plainChords&&it.song.chords.length===lv.bars*2?[...it.song.chords]:Array(lv.bars*2).fill(null)}}

// ===== 檢查目標 =====
function facts(){const ev=D.ev;if(L.train){return{ev,cars:D.cars,k:D.cars.map(id=>(findItem(id)||{}).kind)}}
  const n=[...D.notes].sort((a,b)=>a.s-b.s||a.r-b.r),B=barT(),R=rows().length,last=n[n.length-1];let steps=0,leaps=0;
  for(let i=1;i<n.length;i++){const d=Math.abs(n[i].r-n[i-1].r);if(d===1)steps++;else if(d>1)leaps++}
  const inBar=b=>n.filter(x=>x.s>=b*B&&x.s<(b+1)*B),sig=b=>inBar(b).map(x=>[x.s-b*B,x.l,x.r].join()).join("|"),k=x=>[x.s,x.l,x.r].join(),base=(D.base||[]).map(k),cur=n.map(k);
  const kept=base.filter(x=>cur.includes(x)).length;
  return{n,ev,last,full:D.chords.every(x=>x!==null),seq:D.chords.filter((x,i,a)=>typeof x==="number"&&x!==a.slice(0,i).filter(y=>typeof y==="number").pop()),inBar,steps,leaps,rest:total()-n.reduce((a,x)=>a+x.l,0),at:(b,beat)=>n.some(x=>x.s===b*B+beat*2),
    eachBar:f=>Array.from({length:L.bars},(_,b)=>b).every(f),home:!!last&&(last.r===0||last.r===7),same:(a,b)=>!!sig(a)&&sig(a)===sig(b),
    stack:(beat,want)=>n.filter(x=>x.s===beat*2).map(x=>x.r).join()===want.join(),hearts:D.chords.filter((_,b)=>fits(b)).length,
    diff:Math.max(base.length,cur.length)-kept,keep:base.length?kept/base.length:0}}
function fits(h){const c=typeof D.chords[h]==="number"&&chordOf(D,D.chords[h]);if(!c)return false;const e=h*4+(D.chords[h+1]==="-"?8:4),f=D.notes.filter(x=>x.s>=h*4&&x.s<e).sort((a,z)=>a.s-z.s)[0];if(!f)return true;
  const pc=rows()[f.r]%12;return[c.b,...c.v].some(m=>m%12===pc)}
function goals(){if(L.compare){$("#hang").classList.toggle("todo",!D.ev.hang);$("#solve").classList.toggle("todo",!!D.ev.hang&&!D.ev.solve)}const g=L.goals(facts()),ul=$("#goals");ul.innerHTML="";g.forEach(([t,ok])=>{const li=el("li",ok?"ok":"",t);ul.append(li)});
  const all=g.every(x=>x[1]),i=LEVELS.indexOf(L);
  if(all&&!S.done[L.id]){S.done[L.id]=true;persist();celebrate()}
  if(LEVELS[i+1]){const b=el("button",S.done[L.id]?"":"skip",S.done[L.id]?"下一關 →":"跳到下一關 →");b.id="next";b.onclick=()=>enter(LEVELS[i+1]);const li=el("li");li.style.listStyle="none";li.className="nx";ul.append(b)}}
function event(k){if(!D.ev[k]){D.ev[k]=true;persist()}goals()}
// 改了內容，就要重新聽、重新存
function changed(){for(const k of["played","saved","five","cminor","tap","wav"])delete D.ev[k];persist();goals()}
const YAY=["太棒了！","超級厲害！","大成功！","你好會！","哇！好棒！"];
function celebrate(){const lv=L,i=LEVELS.indexOf(lv),nx=LEVELS[i+1];stop();party(lv.tap&&D.stars||3,lv.id==="concert"?"你是作曲家！":"點亮一顆新的星星！",4200,()=>{if(L!==lv||run||dlg.open||tapping||mic)return;
    dialog(`<div class="mates">${[0,4,7].map(x=>creature(info(60+x))).join("")}</div>`,"過關了！",[lv.learned],[nx?["下一關",()=>enter(nx)]:["回地圖",showMap],["留在這裡繼續玩",null]])})}
let partyT=[];
function endParty(){partyT.forEach(clearTimeout);partyT=[];$("#party").hidden=true;$("#party").innerHTML=""}
function party(stars,sub,ms,then){endParty();const p=$("#party");p.hidden=false;const rays=el("div","rays"),t=el("h2"),st=el("div","bigstars"),later=(f,x)=>partyT.push(setTimeout(f,x));
  [...YAY[Math.floor(Math.random()*YAY.length)]].forEach((c,i)=>{const x=el("span","",c);x.style.animationDelay=i*.09+"s";x.style.color=GLOW[(i*2+1)%7];t.append(x)});
  for(let k=0;k<3;k++){const x=el("b",k<stars?"on":"","★");x.style.animationDelay=.35+k*.28+"s";st.append(x)}
  const kitty=el("div","kitty");kitty.innerHTML=$("#cat").innerHTML;p.append(rays,st,t,el("p","",sub),kitty);
  const pcs=[60,62,64,65,67,69,71];for(let k=0;k<(calm?7:16);k++){const x=el("div","jump");x.innerHTML=creature(info(pcs[k%7]));x.style.cssText=`left:${(k+.5)/(calm?7:16)*100}%;width:${64+Math.random()*50}px;--h:${-(28+Math.random()*42)}vh;--r:${Math.random()*80-40}deg;animation-delay:${Math.random()*.9}s;animation-duration:${1+Math.random()*.6}s`;p.append(x)}
  fanfare();const n=calm?3:Math.round(ms/170);
  for(let k=0;k<n;k++)later(()=>burst(W*(.06+Math.random()*.88),H*(.08+Math.random()*.5),GLOW[k%7],44),k*150);
  if(!calm)for(let k=0;k<ms/90-8;k++)later(()=>{for(let q=0;q<7;q++)parts.push({x:Math.random()*W,y:-12,vx:(Math.random()-.5)*90,vy:120+Math.random()*160,c:GLOW[Math.floor(Math.random()*7)],r:5+Math.random()*6,l:1.6,q:.5,w:(Math.random()-.5)*14,a:Math.random()*6,s:false,conf:true})},k*90);
  // 左右兩側的彩帶砲
  if(!calm)[0,900,1800].forEach(x=>later(()=>{for(const side of[0,1])for(let q=0;q<40;q++)parts.push({x:side?W:0,y:H*.9,vx:(side?-1:1)*(150+Math.random()*620),vy:-(480+Math.random()*560),c:GLOW[q%7],r:5+Math.random()*7,l:1.5,q:.6,w:(Math.random()-.5)*16,a:0,s:q%3===0,conf:q%3!==0})},x));
  later(()=>{endParty();then&&then()},ms)}
function fanfare(){const c=audio(),t=c.currentTime+.05;[60,64,67,72].forEach((m,i)=>{voice(c,bus,t+i*.13,m,"box",1);voice(c,bus,t+i*.13,m+12,"wood",.5)});
  [[.62,[65,69,72]],[.92,[67,71,74]],[1.24,[72,76,79,84]]].forEach(([x,v])=>{v.forEach(m=>{voice(c,bus,t+x,m,"box",2);pad(c,bus,t+x,m-12,1.3,1.2)});click(c,bus,t+x,true)});for(let i=0;i<8;i++)click(c,bus,t+.62+i*.077,i%4===0)}

// ===== 對話框 =====
const dlg=$("#dlg");
function dialog(top,title,lines,btns){dlg.innerHTML=top||"";dlg.append(el("h2","",title));lines.forEach(t=>dlg.append(t instanceof Node?t:el("p","",t)));
  const row=el("div","row");btns.slice().reverse().forEach(([t,f],i,a)=>{const b=el("button",i===a.length-1?"big":"plain",t);b.onclick=()=>{dlg.close();f&&f()};row.append(b)});dlg.append(row);if(!dlg.open)dlg.showModal();row.lastChild.focus()}
dlg.addEventListener("close",()=>{if(run&&run.quiet)stop()});
const intro=()=>dialog(`<div class="mates">${(L.train?[60,69,60]:SCALES[L.scales[0]].slice(0,5)).map(m=>creature(info(m))).join("")}</div>`,`第 ${LEVELS.indexOf(L)+1} 關　${L.title}`,L.intro,[["開始",null]]);
let toastT;function toast(msg,undo){const t=$("#toast"),b=t.querySelector("button");t.querySelector("span").textContent=msg;b.hidden=!undo;b.onclick=()=>{undo();t.classList.remove("show")};
  t.classList.add("show");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("show"),undo?6000:3000)}

// ===== 地圖 =====
const WC=["#6fdc6a","#ffd93b","#ff8c97","#a9b9ff","#35d6cf"];
const STAR="M50 4 L63 34 L96 37 L71 59 L79 92 L50 74 L21 92 L29 59 L4 37 L37 34Z";
function showMap(){endParty();stop();L=D=null;$("#mapview").hidden=false;$("#play-view").hidden=true;const m=$("#map");m.innerHTML="";m.append(el("h1","","旋律星座"),el("p","",`點亮 ${Object.keys(S.done).length} / ${LEVELS.length} 顆星，想從哪一關開始都可以`));
  let next=LEVELS.find(l=>!S.done[l.id]);
  WORLDS.forEach((w,wi)=>{const h=el("h2","",w);h.style.setProperty("--w",WC[wi]);const box=el("div","world");box.style.setProperty("--w",WC[wi]);
    LEVELS.forEach((l,i)=>{if(l.w!==wi)return;const b=el("button","lv open"+(S.done[l.id]?" done":"")+(l===next?" next":""));b.dataset.id=l.id;
      b.innerHTML=`<svg viewBox="0 0 100 100" aria-hidden="true"><path class="st" d="${STAR}" stroke-linejoin="round"/><text x="50" y="64">${i+1}</text></svg>`;b.append(l.title);
      b.onclick=()=>enter(l);box.append(b)});m.append(h,box)});
  const bar=el("div","bar");bar.style.marginTop="26px";const a=el("button","soft",`寶盒（${S.shelf.length}）`);a.id="shelf";a.onclick=openShelf;bar.append(a);m.append(bar);scrollTo(0,0)}
function openShelf(){const wrap=el("div");const draw=()=>{wrap.innerHTML="";if(!S.shelf.length)wrap.append(el("p","","還沒有作品。第 7 關開始可以把樂句存進來。"));
    [...S.shelf].reverse().forEach(it=>{const r=el("div","item"),t=el("span","tag",KIND[it.kind][0]);t.style.setProperty("--n",KIND[it.kind][1]);
      const p=el("button","plain","▶"),w=el("button","plain","下載"),x=el("button","plain","刪除");p.setAttribute("aria-label","播放 "+it.name);
      p.onclick=()=>{const same=run&&run.quiet===it.id;stop();if(!same)start({parts:[it.song],quiet:it.id,once:true})};w.onclick=()=>download([it.song],it.name);
      let sure=false;x.onclick=()=>{if(!sure){sure=true;x.textContent="真的刪除？";setTimeout(()=>{sure=false;x.textContent="刪除"},2500);return}
        stop();S.shelf=S.shelf.filter(i=>i!==it);for(const d of Object.values(S.drafts))if(d.cars)d.cars=d.cars.filter(c=>c!==it.id);persist();draw()};
      r.append(t,el("b","",it.name),p,w,x);wrap.append(r)})};draw();dialog("","寶盒",[wrap],[["關閉",()=>L?refresh():showMap()]])}

// ===== 進入關卡 =====
function enter(lv){endParty();stop();fails=0;if(ac)hush();sky=[];flies=[];L=lv;D=draft(lv);if(L.train)D.cars=D.cars.filter(findItem);persist();page=0;len=2;metro=!!lv.beat;$("#mapview").hidden=true;$("#play-view").hidden=false;$("#title").textContent=lv.title;$("#name").value=D.name;
  const show=(id,v)=>$(id).hidden=!v;show("#lens",lv.lens);show("#scale",!lv.train&&lv.scales.length>1);show("#tap",lv.tap);show("#clap",lv.tap);show("#compare",lv.compare);show("#source",lv.need);show("#borrow",lv.lock);show("#copy",lv.copy);show("#keep",lv.save);show("#beat",!lv.poly);show("#auto",lv.train);show("#grid",!lv.train);show("#notes",!lv.train);show("#train",lv.train);show("#blocks",lv.lane);
  $("#hint").textContent=lv.train?"點下面的作品，把它放進車廂":lv.poly?"同一格可以疊好幾隻精靈":lv.lane?"把和弦積木拖到旋律下面":"點格子放進音符精靈";
  segs();refresh();scrollTo(0,0);if(!S.done[lv.id])intro();if(innerHeight<480&&innerWidth>innerHeight)toast("把手機轉成直的，比較好玩")}
function refresh(){if(L.train)drawTrain();else{fillSource();build()}goals();$("#beat").setAttribute("aria-pressed",metro);$("#auto").setAttribute("aria-pressed",S.auto!==false)}
function seg(id,items,get,set){const box=$(id);box.innerHTML="";for(const[k,h,lab]of items){const b=el("button");b.innerHTML=h;b.dataset.k=k;if(lab){b.title=lab;b.setAttribute("aria-label",lab)}b.setAttribute("aria-pressed",String(get())===String(k));b.onclick=()=>{set(k);segs()};box.append(b)}}
function segs(){seg("#timbre",Object.entries(TIMBRES),()=>S.timbre,k=>{S.timbre=k;persist();if(!run)hear(64)});seg("#speed",Object.entries(SPEEDS).map(([k,v])=>[k,v[0]]),()=>S.speed,k=>{S.speed=k;persist()});
  if(L.lens){seg("#lens",L.lens.map(l=>[l,noteIcon(l),LEN_NAME[l]]),()=>len,k=>{len=+k});$("#grid").classList.toggle("half",len===1)}else $("#grid").classList.remove("half");
  if(!L.train&&L.scales.length>1)seg("#scale",L.scales.map(s=>[s,SCALE_NAME[s]]),()=>D.scale,k=>{if(D.scale===k)return;D.scale=k;delete D.ev.saved;delete D.ev.played;persist();if(run)restart();refresh()})}
function fillSource(){if(!L.need)return;const s=$("#source");s.innerHTML="";itemsOf(L.need).forEach(i=>{const o=el("option","",i.name);o.value=i.id;s.append(o)});
  if(!findItem(D.src)){const o=el("option","","目前的作品");o.value=D.src;s.append(o)}s.value=D.src}
$("#source").onchange=e=>{stop();const old=clone(D);loadSource(L,D,findItem(e.target.value));persist();refresh();toast("換好作品了",()=>{if(!D)return;S.drafts[L.id]=D=old;persist();refresh()})};

// ===== 格子 =====
function build(){const W_=Math.min(innerWidth,1240),M=L.meter,R=rows().length;
  const width=b=>{const c=b*M;return(W_-28-54-4*(c+b)-9*(b-1))/c};
  const opts=[...new Set([L.bars,4,2,1])].filter(b=>b<=L.bars).sort((a,b)=>b-a);bpp=opts.find(b=>width(b)>=(L.lens||b>2?44:32))||1;
  page=Math.min(page,pages()-1);const from=page*bpp,nb=Math.min(bpp,L.bars-from);
  const used=364+(L.compare?46:0)+(L.lane?52+(L.blocks?46:88):0)+(pages()>1?50:0),ch=Math.max(innerWidth<620?26:30,Math.min(76,Math.floor((innerHeight-used)/R)-4)),cw=Math.floor(Math.max(30,Math.min(width(bpp),ch*1.6,88)));geo={cw,ch,from,nb};if(pickd&&!(L.lane||[]).includes(pickd.i))pickd=null;drawBlocks();
  const g=$("#grid");g.innerHTML="";$("#notes").innerHTML="";noteEls.clear();cells=[];keys=[];heads=[];slots=[];
  let cols="54px",col=2;const colOf=[],lines=[];for(let b=0;b<nb;b++){if(b){cols+=" 9px";lines.push([col++,from+b])}for(let k=0;k<M;k++){cols+=` ${cw}px`;colOf.push(col++)}}
  geo.cols=colOf;g.style.gridTemplateColumns=cols;g.style.gridTemplateRows=`repeat(${R},${ch}px)`;
  for(let y=0;y<R;y++){const r=R-1-y,m=rows()[r],o=info(m),k=el("button","key"+(ch<36?" low":""),o.n);k.append(el("small","",o.l));k.style.setProperty("--n",o.c);k.style.gridArea=`${y+1}/1`;k.setAttribute("aria-label",`試聽 ${o.n}`);k.onclick=()=>{hear(m);const p=center(k);burst(p.x,p.y,o.c,10)};g.append(k);keys[r]=k;cells[r]=[];
    colOf.forEach((c,i)=>{const beat=from*M+i,lock=L.lock&&beat<L.lock*M,x=el("button","cell"+(!L.plain&&!L.poly&&i%M===0?" strong":"")+(lock?" locked":""));x.style.setProperty("--n",o.c);x.style.gridArea=`${y+1}/${c}`;x.dataset.r=r;x.dataset.b=beat;x.tabIndex=y===0&&i===0?0:-1;x.setAttribute("aria-label",`${L.plain?"":`第 ${Math.floor(beat/M)+1} 小節`}第 ${beat%M+1} 拍 ${o.n}`);if(lock)x.setAttribute("aria-disabled","true");g.append(x);cells[r][i]=x})}
  if(!L.plain)lines.forEach(([c,b])=>{const d=el("div","barline"+(L.bars===8&&b===4?" mid":""));d.style.gridArea=`1/${c}/${R+1}`;g.append(d)});
  colOf.forEach((c,i)=>{const h=L.heads?L.heads[i]:L.plain?i+1:i%M+1,d=el("div","num"+(L.heads?" head":!L.plain&&i%M===0?" one":""),h);d.style.gridArea=`${R+1}/${c}`;g.append(d);heads.push(d)});
  if(L.lane){const lab=el("div","lanelab","和弦");lab.style.gridArea=`${R+2}/1`;g.append(lab);paintLane()}
  $("#pager").hidden=pages()<2;$("#where").textContent=`第 ${from+1}${nb>1?`–${from+nb}`:""} 小節`+(L.lock?(from+nb<=L.lock?"（問句）":from>=L.lock?"（答句）":""):"");$("#prev").disabled=page===0;$("#fwd").disabled=page>=pages()-1;
  paint();hop(0,.01)}
function paintLane(){const g=$("#grid"),foc=slots.indexOf(document.activeElement);new Set(slots).forEach(x=>x.remove());slots=[];
  for(let i=0;i<geo.nb*2;i++){const h=geo.from*2+i,v=D.chords[h];if(v==="-"&&i){slots.push(slots[i-1]);continue}const c=chordOf(D,v),long=D.chords[h+1]==="-",col=k=>geo.cols[(i>>1)*L.meter+(i%2)*2+k],x=el("button","slot"+(c?" set":"")+(c&&c.n==="V7"?" v7":"")+(c&&L.hearts&&fits(h)?" fit":""),c?c.n:"");
    x.style.gridArea=`${rows().length+2}/${col(0)}/auto/${col(long?3:1)+1}`;x.dataset.h=h;x.setAttribute("aria-label",`第 ${(h>>1)+1} 小節${h%2?"後半":long?"":"前半"}：${c?c.n:"空的"}`);
    if(!c&&h===D.chords.indexOf(null)){x.classList.add("here");x.textContent="拖到這裡"}
    if(c){x.style.setProperty("--n",c.c);if(geo.cw*(long?4:2)>110)x.append(el("small","",c.t));x.addEventListener("pointerdown",e=>grab(e,v,long?2:1,h))}
    x.onclick=e=>{if(!c||e.detail===0)tapSlot(h)};g.append(x);slots.push(x)}if(foc>=0&&slots[foc])slots[foc].focus({preventScroll:true})}
// 積木盒：拖進去，或先點積木再點空格
let pickd=null,cd=null;
function drawBlocks(){const box=$("#blocks");box.innerHTML="";box.hidden=!L.lane;if(!L.lane)return;const list=CHORDS[isMinor(D.scale)?"min":"maj"];
  for(const w of L.blocks||[2,1]){const row=el("div","blockrow");row.append(el("span","",w===2?"一小節":"半小節"));for(const i of L.lane){const c=list[i],b=el("button","block w"+w+(c.n==="V7"?" v7":""),c.n);b.style.setProperty("--n",c.c);b.dataset.i=i;b.dataset.w=w;b.setAttribute("aria-label",`${c.n} 積木，${w===2?"一":"半"}小節`);b.setAttribute("aria-pressed",!!pickd&&pickd.i===i&&pickd.w===w);
    b.addEventListener("pointerdown",e=>grab(e,i,w,null));b.onclick=e=>{if(e.detail===0)choose(i,w)};row.append(b)}box.append(row)}}
function choose(i,w){pickd=pickd&&pickd.i===i&&pickd.w===w?null:{i,w};if(pickd&&!run)strum(i);drawBlocks()}
function clearAt(h){if(D.chords[h]==="-")D.chords[h]=null;else{D.chords[h]=null;if(D.chords[h+1]==="-")D.chords[h+1]=null}}
function putChord(h,i,w){if(w===2)h-=h%2;clearAt(h);if(w===2)clearAt(h+1);D.chords[h]=i;if(w===2)D.chords[h+1]="-";chordChanged();if(!run)taste(h,w);const x=slots[h-geo.from*2];if(x){const p=center(x);burst(p.x,p.y,chordOf(D,i).c,18)}}
function chordChanged(){if(D.ev.first)D.ev.swapped=true;changed();paint()}
function tapSlot(h){const v=D.chords[h],w=D.chords[h+1]==="-"?2:1;if(pickd&&!(v===pickd.i&&w===pickd.w))return putChord(h,pickd.i,pickd.w);if(v===null)return toast("把下面的積木拖進來");clearAt(h);chordChanged()}
function grab(e,i,w,from){if(e.button||tapping||cd)return;e.preventDefault();const c=chordOf(D,i),g=el("div","ghost"+(c.n==="V7"?" v7":""),c.n);g.style.setProperty("--n",c.c);g.style.width=geo.cw*2*w+"px";cd={id:e.pointerId,i,w,from,g,x:e.clientX,y:e.clientY,moved:false}}
function target(x,y){let best=null;const w=cd.w;for(let k=0;k<geo.nb*2;k++){const c0=cells[0][k*2],c1=cells[0][k*2+1];const q=slots[k].getBoundingClientRect(),l=c0.getBoundingClientRect().left-5,rr=c1.getBoundingClientRect().right+5;if(x>=l&&x<=rr&&y>q.top-70&&y<q.bottom+28)best=geo.from*2+k}return best===null?null:w===2?best-best%2:best}
addEventListener("pointermove",e=>{if(!cd||e.pointerId!==cd.id||!D)return;if(!cd.moved&&Math.hypot(e.clientX-cd.x,e.clientY-cd.y)<7)return;if(!cd.moved){cd.moved=true;document.body.append(cd.g)}
  cd.g.style.transform=`translate(${e.clientX-geo.cw*cd.w}px,${e.clientY-24}px) rotate(-3deg)`;const t=target(e.clientX,e.clientY);slots.forEach((x,k)=>{const h=geo.from*2+k;x.classList.toggle("aim",t!==null&&h>=t&&h<t+cd.w)})});
addEventListener("pointerup",e=>{if(!cd||e.pointerId!==cd.id)return;const c=cd,t=c.moved&&D&&L.lane?target(e.clientX,e.clientY):null;c.g.remove();cd=null;if(!D||!L.lane)return;slots.forEach(x=>x.classList.remove("aim"));
  if(!c.moved)return c.from===null?choose(c.i,c.w):tapSlot(c.from);if(t!==null){if(c.from!==null){if(t===c.from)return;clearAt(c.from)}putChord(t,c.i,c.w)}else if(c.from!==null){clearAt(c.from);chordChanged()}});
addEventListener("pointercancel",e=>{if(cd&&e.pointerId===cd.id){cd.g.remove();cd=null;slots.forEach(x=>x.classList.remove("aim"))}});
// 放下積木時，試聽那一段旋律加和弦
let tasteBus=null;
function hush(){if(tasteBus){const g=tasteBus;g.gain.setTargetAtTime(0,ac.currentTime,.02);setTimeout(()=>g.disconnect(),200);tasteBus=null}}
function taste(h,w){const c=audio();hush();tasteBus=c.createGain();tasteBus.connect(bus);const d=beatDur(),s=song();for(let k=0;k<w*4;k++)sound(c,tasteBus,c.currentTime+.03+k*d/2,{s,k:h*4+k},d,S.timbre,false)}
function strum(i,at=0){const c=audio(),h=chordOf(D,i),t=c.currentTime+.02+at;[h.b,...h.v].forEach(m=>pad(c,bus,t,m,1.1))}
const keyOf=n=>`${n.s},${n.l},${n.r}`;
function paint(){const box=$("#notes"),want=new Set(),lo=geo.from*barT(),hi=lo+geo.nb*barT();
  for(const n of D.notes){if(n.s<lo||n.s>=hi)continue;const k=keyOf(n);want.add(k);if(noteEls.has(k))continue;const i=(n.s-lo)>>1,c=cells[n.r]?.[i];if(!c)continue;const o=info(rows()[n.r]),e=el("div","note"),w=n.l===1?geo.cw/2:geo.cw,z=Math.min(w*(n.l===1?1.05:.94),geo.ch*.94);
    const end=cells[n.r][Math.min(cells[n.r].length-1,(n.s+n.l-1-lo)>>1)];e.style.cssText=`left:${c.offsetLeft+(n.s%2)*geo.cw/2}px;top:${c.offsetTop}px;width:${w}px;height:${geo.ch}px`;e.innerHTML=creature(o);const v=e.firstChild;v.style.cssText=`width:${z}px;height:${z}px;left:${(w-z)/2}px;top:${(geo.ch-z)/2}px`;
    if(n.l>2){const t=el("i");t.style.cssText=`left:${w/2}px;width:${end.offsetLeft+geo.cw-c.offsetLeft-w/2-6}px;top:32%;height:42%;background:${o.c}`;e.prepend(t)}box.append(e);noteEls.set(k,e)}
  for(const[k,e]of noteEls)if(!want.has(k)){e.remove();noteEls.delete(k)}
  $("#hint").style.opacity=run||(L.lane&&L.need?D.chords.some(x=>x!==null):D.notes.length)?0:1;if(L.lane)paintLane()}
const center=e=>{const b=e.getBoundingClientRect();return{x:b.left+b.width/2,y:b.top+b.height/2}};
const covers=(n,t,r)=>n.r===r&&n.s<=t&&t<n.s+n.l;
function place(t,r,l){const B=barT();l=Math.min(l,B-t%B);D.notes=D.notes.filter(n=>{if(L.poly&&n.r!==r)return true;if(n.s<t&&n.s+n.l>t){n.l=t-n.s;return true}return n.s+n.l<=t||n.s>=t+l});
  const n={s:t,l,r};D.notes.push(n);paint();changed();if(!run)hear(rows()[r],l/2);const e=noteEls.get(keyOf(n));if(e){const p=center(e);burst(p.x,p.y,info(rows()[r]).c,14)}return n}
function remove(n){D.notes=D.notes.filter(x=>x!==n);paint();changed()}
let drag=null;
const spot=(c,x)=>{const q=c.getBoundingClientRect(),half=x>q.left+q.width/2?1:0;return{r:+c.dataset.r,b:+c.dataset.b*2,half}};
$("#grid").addEventListener("pointerdown",e=>{const c=e.target.closest(".cell");if(!c||e.button||tapping)return;e.preventDefault();c.focus({preventScroll:true});if(c.classList.contains("locked"))return toast("這裡是問句，從黃色線後面開始寫答句");
  const p=spot(c,e.clientX),old=D.notes.find(n=>covers(n,p.b+p.half,p.r));if(old){remove(old);drag={id:e.pointerId,erase:true}}else drag={id:e.pointerId,last:place(p.b+(len===1?p.half:0),p.r,len)}});
addEventListener("pointermove",e=>{if(!drag||e.pointerId!==drag.id||!D)return;const c=document.elementFromPoint(e.clientX,e.clientY)?.closest?.(".cell");if(!c||c.classList.contains("locked"))return;const p=spot(c,e.clientX),t=p.b+(len===1?p.half:0);
  if(drag.erase){const o=D.notes.find(n=>covers(n,p.b+p.half,p.r));if(o)remove(o);return}
  const a=drag.last;if(t>=a.s&&t<a.s+a.l){if(p.r===a.r||L.poly)return;D.notes=D.notes.filter(n=>n!==a);drag.last=place(a.s,p.r,len);return}
  if(!D.notes.some(n=>covers(n,t,p.r)))drag.last=place(t,p.r,len)});
for(const t of["pointerup","pointercancel"])addEventListener(t,e=>{if(drag&&e.pointerId===drag.id)drag=null});
addEventListener("keydown",()=>document.body.classList.add("kb"),true);addEventListener("pointerdown",()=>document.body.classList.remove("kb"),true);
$("#grid").addEventListener("keydown",e=>{const c=e.target.closest(".cell");if(!c||tapping)return;let r=+c.dataset.r,i=cells[r].indexOf(c);
  if(e.key==="Enter"||e.key===" "){e.preventDefault();if(e.repeat||c.classList.contains("locked"))return;const t=+c.dataset.b*2,o=D.notes.find(n=>covers(n,t,r)),o2=len===1&&D.notes.find(n=>covers(n,t+1,r));if(o&&len===1&&!o2)place(t+1,r,1);else if(o)[o,o2].forEach(x=>x&&remove(x));else place(t,r,len);return}
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(!d)return;e.preventDefault();i=Math.min(cells[0].length-1,Math.max(0,i+d[0]));r=Math.min(cells.length-1,Math.max(0,r+d[1]));c.tabIndex=-1;cells[r][i].tabIndex=0;cells[r][i].focus()});
const x_=(s,i)=>slots[i>>1]===s;
const flip=p=>{if(p===page||p<0||p>=pages())return;page=p;build()};$("#prev").onclick=()=>flip(page-1);$("#fwd").onclick=()=>flip(page+1);

// ===== 列車 =====
function drawTrain(){const t=$("#train");t.innerHTML="";const row=el("div","train");cells=[];slots=[];const n=L.train===3?3:Math.min(L.train,Math.max(4,D.cars.length+1));
  for(let i=0;i<n;i++){const it=D.cars[i]&&findItem(D.cars[i]),b=el("button","car"+(it?" set":""),it?KIND[it.kind][0]:i+1);if(it){b.style.setProperty("--n",KIND[it.kind][1]);b.append(el("small","",it.name));b.setAttribute("aria-label",`第 ${i+1} 節 ${it.name}，點一下拿掉`);b.onclick=()=>{stop();D.cars.splice(i,1);changed();drawTrain()}}else{b.disabled=true;b.append(el("small","","空車廂"))}row.append(b);slots.push(b)}
  const pick=el("div");pick.id="shelfpick";["A","B","V"].flatMap(k=>k==="V"?itemsOfV():itemsOf(k)).forEach(it=>{const b=el("button","card",`${KIND[it.kind][0]}　${it.name}`);b.style.setProperty("--n",KIND[it.kind][1]);b.dataset.id=it.id;b.onclick=()=>{if(D.cars.length>=L.train)return toast("車廂滿了，點車廂可以拿掉");stop();D.cars.push(it.id);changed();drawTrain();const p=center(slots[D.cars.length-1]);burst(p.x,p.y,KIND[it.kind][1],18)};pick.append(b)});
  t.append(row,pick);$("#pager").hidden=true;$("#hint").style.opacity=D.cars.length?0:1;hop(0,.01)}
const itemsOfV=()=>S.shelf.filter(i=>i.kind==="V").reverse();

// ===== 聲音（即時播放和下載共用）=====
let ac=null,bus=null,metro=false;
function chain(ctx){const inp=ctx.createGain();inp.gain.value=.5;const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;const n=Math.floor(ctx.sampleRate*1.3),ir=ctx.createBuffer(2,n,ctx.sampleRate);
  for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);let s=ch?7919:104729;for(let i=0;i<n;i++){s=(s*16807)%2147483647;d[i]=(s/1073741823.5-1)*Math.pow(1-i/n,3.2)}}
  const cv=ctx.createConvolver();cv.buffer=ir;const wet=ctx.createGain();wet.gain.value=.22;inp.connect(comp);inp.connect(cv);cv.connect(wet);wet.connect(comp);comp.connect(ctx.destination);inp.last=comp;return inp}
function tone(ctx,out,t,f,g,dec,type="sine",att=.003){const o=ctx.createOscillator(),a=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+att);a.gain.exponentialRampToValueAtTime(.0001,t+att+dec);o.connect(a);a.connect(out);o.start(t);o.stop(t+att+dec+.03);return o}
// beats 音符幾拍；d 一拍幾秒。長音會響比較久，木琴的長音用滾奏
function voice(ctx,out,t,m,timbre,beats=1,d=.58){const f=freq(m),k=Math.max(.55,Math.min(2.4,beats**.8));
  if(timbre==="wood"){const hit=(t,g)=>{tone(ctx,out,t,f,.75*g,.45);tone(ctx,out,t,f*3.98,.2*g,.12);tone(ctx,out,t,f*9.1,.07*g,.04)};hit(t,1);if(beats>1)for(let x=.12;x<beats*d-.1;x+=.095)hit(t+x,.42)}
  else if(timbre==="bubble"){const o=tone(ctx,out,t,f,.7,.5*k*(beats>1?1.6:1),"sine",.012);o.frequency.setValueAtTime(f*.55,t);o.frequency.exponentialRampToValueAtTime(f,t+.07);tone(ctx,out,t+.06,f*2,.12,.25*k)}
  else{tone(ctx,out,t,f,.5,1.5*k);tone(ctx,out,t,f*2,.28,1.1*k);tone(ctx,out,t,f*4,.13,.6);tone(ctx,out,t,f*6.27,.05,.18)}}
function pad(ctx,out,t,m,dur,g=1){tone(ctx,out,t,freq(m),(m<54?.6:.27)*g,dur,"triangle",.012);if(m<54)tone(ctx,out,t,freq(m+12),.2*g,dur*.7)}
function click(ctx,out,t,strong){if(strong){const o=tone(ctx,out,t,170,.75,.2);o.frequency.exponentialRampToValueAtTime(62,t+.1);tone(ctx,out,t,1050,.16,.05)}else tone(ctx,out,t,780,.2,.05,"triangle")}
function audio(){if(!ac){try{if(navigator.audioSession)navigator.audioSession.type="playback"}catch(e){}ac=new(window.AudioContext||window.webkitAudioContext)();bus=chain(ac)}if(ac.state!=="running")ac.resume();return ac}
for(const t of["pointerup","touchend","click"])addEventListener(t,()=>{if(ac&&ac.state!=="running")ac.resume()},true);
const hear=(m,beats=1)=>{const c=audio();voice(c,bus,c.currentTime+.01,m,S.timbre,beats)};
const ticksOf=s=>s.bars*s.meter*2;
function locate(parts,g){for(let i=0;i<parts.length;i++){const n=ticksOf(parts[i]);if(g<n)return{s:parts[i],k:g,i};g-=n}}
// 排一個「半拍」的聲音
function sound(ctx,out,t,at,d,timbre,drum){const{s,k}=at,m=s.meter,notes=s.notes.filter(n=>n.s===k);for(const n of notes)voice(ctx,out,t,SCALES[s.scale][n.r],timbre,n.l/2,d);
  if(k%2===0){const beat=(k/2)%m,h=k>>2,x0=s.chords[h],c=chordOf(s,x0==="-"?s.chords[h-1]:x0);if(c){if(k%4===0&&x0!=="-"){pad(ctx,out,t,c.b,d*1.9);c.v.forEach(x=>pad(ctx,out,t,x,d*1.1,.8))}else c.v.forEach(x=>pad(ctx,out,t,x,d*.75,.6))}if(drum)click(ctx,out,t,beat===0)}return notes}

// ===== 播放 =====
let run=null,queue=[],timer=0,tapping=null;
const beatDur=()=>60/SPEEDS[S.speed][1]*(L&&L.slow||1);
const hasChords=s=>s.chords.some(x=>x!==null);
// 只有旋律的段落，自動挑每小節最合的和弦（最後用 V7 回家）；不會改到寶盒裡的作品
function autoChords(s){const B=s.meter*2,out=[];for(let b=0;b<s.bars;b++){const ns=s.notes.filter(n=>n.s>=b*B&&n.s<(b+1)*B),end=b===s.bars-1,pre=b===s.bars-2;let best=0,top=-1;
    for(const i of pre?[3,1,0]:[0,1,2]){const c=chordOf(s,i),pcs=[c.b,...c.v].map(m=>m%12);let v=(b===0||end)&&i===0?3:0;if(pre&&i===3)v+=2;for(const n of ns)if(pcs.includes(SCALES[s.scale][n.r]%12))v+=n.l+(n.s%B===0?2:0);if(v>top){top=v;best=i}}out.push(best,"-")}return{...s,chords:out}}
const curParts=()=>L.train?D.cars.map(id=>findItem(id).song).map(s=>S.auto===false||hasChords(s)||s.meter!==4?s:autoChords(s)):[song()];
function start(o={}){audio();hush();run={g:0,t:ac.currentTime+.14,parts:o.parts,quiet:o.quiet,once:o.once,passes:0};queue=[];sky=[];
  if(o.count)for(let i=0;i<o.count;i++){click(ac,bus,run.t,i===0);queue.push({t:run.t,count:o.count-i});run.t+=beatDur()}
  if(!o.quiet){$("#play").textContent="■ 停止";$("#play").classList.add("on");$("#hint").style.opacity=0;$("#toast").classList.remove("show")}timer=setInterval(tick,25);tick()}
function tick(){if(!run)return;if(ac.state!=="running"){run.t=Math.max(run.t,ac.currentTime+.1);return}
  while(run&&!run.end&&run.t<ac.currentTime+.14){const parts=run.parts||curParts(),tot=parts.reduce((a,s)=>a+ticksOf(s),0);if(run.g>=tot)run.g=0;const at=locate(parts,run.g),d=beatDur(),ns=sound(ac,bus,run.t,at,d,S.timbre,!!tapping||metro&&!run.quiet);
    if(tapping&&(tapping.mode==="beat"?at.k%2===0:ns.length))tapping.want.push({t:run.t,one:at.k%(at.s.meter*2)===0});
    queue.push({t:run.t,g:run.g,tot,at,ns,d});run.t+=d/2;run.g++;if(run.g>=tot){queue.push({t:run.t-.01,pass:true});run.passes++;run.g=0;if(run.once||tapping&&run.passes>=tapping.passes)run.end=true}}}
function stop(){clearInterval(timer);closeMic();$("#tapbox").hidden=true;$("#controls").style.display="contents";if(!run)return;const q=run.quiet;run=null;queue=[];tapping=null;if(q)return;$("#play").textContent="▶ 播放";$("#play").classList.remove("on");mark(-1);if(L){hop(0,.3);if(!L.train)$("#hint").style.opacity=D.notes.length?0:1}}
function restart(){stop();start()}
const isEmpty=()=>L.train?!D.cars.length:!D.notes.length&&!D.chords.some(x=>x!==null);
$("#play").onclick=()=>{if(run)return stop();if(isEmpty())return toast(L.train?"先放一節車廂吧":"先在格子裡放幾個音符精靈吧");if(!L.train&&page)flip(0);start()};
document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()});
function passed(){if(!run||run.quiet){stop();return}if(tapping){if(run.end)setTimeout(scoreTap,260);return}
  if(!isEmpty()){D.ev.played=true;if(!L.train&&L.lane&&!D.chords.includes(null)){if(D.ev.first&&D.ev.swapped)D.ev.twice=true;D.ev.first=true;delete D.ev.swapped}if(!L.train&&L.id==="moon")D.ev[D.scale]=true;persist();goals()}
  if(sky.length>2){flash=1;sky.slice(-24).forEach((s,k)=>setTimeout(()=>{if(!L)return;const q=skyPos(s);burst(q.x,q.y,info(s.m).c,10)},k*30))}}

// ===== 打拍子 =====
// 評分鬆緊在這裡調：win 容許誤差（秒）、need 過關比例。連續沒過，每次再放寬一點
let fails=0;
function rules(mode,want){const d=beatDur(),f=Math.min(fails,3);
  return{win:(mode==="beat"?Math.min(.17,d*.36):Math.min(.17,Math.max(.125,d*.3)))+f*.012,need:.35-f*.05}}
// 找出最合的整體快慢（反應或裝置延遲），扣掉之後再數打中幾下
function judge(want,taps,win){let best={hit:-1,off:0};for(let o=-12;o<=22;o++){const off=o/100;let i=0,j=0,hit=0;while(i<want.length&&j<taps.length){const x=taps[j]-off-want[i];if(Math.abs(x)<=win){hit++;i++;j++}else if(x<0)j++;else i++}
    if(hit>best.hit||hit===best.hit&&Math.abs(off)<Math.abs(best.off))best={hit,off}}return{...best,extra:taps.length-best.hit}}
const canTap=()=>L.tap!=="rhythm"||D.notes.length>=4||(toast("先寫 4 個以上的音，再來打節奏"),false);
function openTap(msg,mic){$("#controls").style.display="none";$("#tapbox").hidden=false;$("#judge").textContent=msg;$("#drum").textContent=mic?"👏":"咚！";$("#drum").classList.remove("one")}
function beginTap(){if(page)flip(0);openTap(L.tap==="beat"?"每一拍都打一下，第 1 拍打重一點":"把你寫的節奏打出來",!!mic);tapping={mode:L.tap,want:[],taps:[],offs:[],passes:total()/2>8?1:2};start({count:L.meter});$("#drum").focus({preventScroll:true})}
$("#tap").onclick=()=>{if(canTap()){stop();beginTap()}};$("#quit").onclick=()=>stop();
const heard=()=>ac.currentTime-(ac.outputLatency||0);
function drum(t){const d=$("#drum"),p=center(d);d.classList.add("down");setTimeout(()=>d.classList.remove("down"),90);if(!tapping){burst(p.x,p.y-30,"#ffd93b",14);return}
  const T=tapping;if(!T.want.length||t<T.want[0].t-.25)return;T.taps.push(t);const bias=biasOf(T);let w=null;for(const x of T.want)if(!w||Math.abs(x.t+bias-t)<Math.abs(w.t+bias-t))w=x;const e=t-w.t;
  if(Math.abs(e-bias)<=rules(T.mode).win+.03&&!w.hit){w.hit=true;T.offs.push(e);T.combo=(T.combo||0)+1;$("#judge").textContent=T.combo%5===0?`連續 ${T.combo} 下！`:CHEER[T.combo%CHEER.length];burst(p.x,p.y-40,w.one?"#ffd93b":GLOW[T.combo%7],(w.one?34:18)+Math.min(30,T.combo*2))}}
const CHEER=["好棒！","讚！","咚！","耶！","漂亮！"],biasOf=T=>{const o=T.offs.slice(-7).sort((a,b)=>a-b);return o.length>2?o[o.length>>1]:0};
// 漏掉的拍子只閃一下小哭臉，不寫字、不扣分
function missed(){const T=tapping,now=heard(),late=biasOf(T)+rules(T.mode).win+(mic?.13:.05);for(const w of T.want)if(!w.hit&&!w.sad&&now>w.t+late){w.sad=true;T.combo=0;const f=$("#sad");f.classList.remove("on");void f.offsetWidth;f.classList.add("on")}}
$("#drum").addEventListener("pointerdown",e=>{e.preventDefault();if(tapping)drum(heard())});
addEventListener("keydown",e=>{if(tapping&&e.key===" "){e.preventDefault();if(!e.repeat)drum(heard())}});addEventListener("keyup",e=>{if(tapping&&e.key===" ")e.preventDefault()});
function scoreTap(){if(!tapping)return;const T=tapping,want=T.want.map(x=>x.t),n=want.length,R=rules(T.mode),J=judge(want,T.taps.sort((a,b)=>a-b),R.win),v=(J.hit-J.extra*.25)/n,byMic=!!mic;stop();
  if(v>=R.need){fails=0;const stars=v>=.8?3:v>=.6?2:1;const first=!S.done[L.id];D.stars=stars;event("tap");if(!(first&&S.done[L.id]))party(stars,`打中 ${J.hit} 下！`,2600);return}
  fails++;toast(!T.taps.length&&byMic?"我想聽你的拍手聲，靠近麥克風再來一次":J.hit?`暖身完成，打中 ${J.hit} 下！再玩一次`:"準備好了就再玩一次")}

// ===== 用麥克風聽拍手 =====
// 只聽 5 kHz 以上（拍手有、遊戲音樂幾乎沒有），同時把喇叭播出的高頻濾掉，才不會把音樂當成拍手。聲音只在這台裝置上分析，不錄音
let mic=null,micTok=0;
class Ear{constructor(){this.floor=.001;this.h=[0,0,0,0,0,0];this.min=.006;this.last=-1;this.pk=0;this.on=false}
  feed(x,t,post){let s=0;for(const v of x)s+=v*v;const e=Math.sqrt(s/x.length),old=Math.min(...this.h);
    if(this.on){this.pk=Math.max(this.pk,e);if(t-this.last>.012){post({t:this.last,pk:this.pk});this.on=false}}
    else if(t-this.last>.12&&e>this.min&&e>this.floor*5&&e>old*3){this.last=t;this.pk=e;this.on=true}
    this.floor+=(e-this.floor)*(e>this.floor?.0015:.03);this.h.shift();this.h.push(e)}}
const EAR=Ear.toString()+`;registerProcessor("ear",class extends AudioWorkletProcessor{constructor(){super();this.e=new Ear;this.port.onmessage=m=>this.e.min=m.data}process(i){const x=i[0][0];if(x)this.e.feed(x,currentTime,d=>this.port.postMessage(d));return true}})`;
async function makeEar(on){try{if(!ac.ear){await ac.audioWorklet.addModule("data:text/javascript;charset=utf-8,"+encodeURIComponent(EAR));ac.ear=true}
    const n=new AudioWorkletNode(ac,"ear",{numberOfOutputs:0,channelCount:1,channelCountMode:"explicit"});n.port.onmessage=e=>on(e.data);return{n,min:v=>n.port.postMessage(v)}}
  catch(e){const n=ac.createScriptProcessor(1024,1,1),d=new Ear;n.onaudioprocess=e=>{const x=e.inputBuffer.getChannelData(0),t=ac.currentTime;for(let i=0;i<x.length;i+=128)d.feed(x.subarray(i,i+128),t+(i-x.length)/ac.sampleRate,on)};n.connect(ac.destination);return{n,min:v=>d.min=v}}}
const session=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t}catch(e){}};
function closeMic(){micTok++;if(!mic)return;mic.stream.getTracks().forEach(t=>t.stop());mic.nodes.forEach(n=>n.disconnect());bus.last.disconnect();bus.last.connect(ac.destination);mic=null;session("playback")}
$("#clap").onclick=async()=>{if(!canTap())return;stop();audio();const tok=micTok;if(!navigator.mediaDevices?.getUserMedia)return toast("這個瀏覽器不能用麥克風，請用按鈕打拍子");
  let stream;try{session("play-and-record");openTap("請允許使用麥克風",true);stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    var warm=[],nag=0,me=null,ear=await makeEar(data=>{if(!mic||mic!==me)return;if(warm.length<3){warm.push(data.pk);drum();$("#judge").textContent=warm.length<3?`聽到了！再拍 ${3-warm.length} 下`:"記住了，準備開始！";
      if(warm.length===3){clearTimeout(nag);ear.min(Math.max(.005,Math.min(...warm)*.28));setTimeout(()=>{if(mic===me)beginTap()},900)}return}if(tapping)drum(data.t-(ac.outputLatency||0))});
    if(tok!==micTok||!L){stream.getTracks().forEach(t=>t.stop());return}}
  catch(e){console.warn(e);stream?.getTracks().forEach(t=>t.stop());if(tok===micTok){stop();session("playback");toast(e.name==="NotAllowedError"?"麥克風沒有開放，可以先用按鈕打拍子":"找不到可用的麥克風，可以先用按鈕打拍子")}return}
  const f=(type,hz)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.value=hz;return b},src=ac.createMediaStreamSource(stream),h1=f("highpass",5000),h2=f("highpass",5000),l1=f("lowpass",3200),l2=f("lowpass",3200);
  src.connect(h1);h1.connect(h2);h2.connect(ear.n);bus.last.disconnect();bus.last.connect(l1);l1.connect(l2);l2.connect(ac.destination);mic={stream,nodes:[src,h1,h2,ear.n,l1,l2]};
  $("#judge").textContent="先拍 3 下手，讓我認識你的拍手聲";me=mic;nag=setTimeout(()=>{if(mic===me&&warm.length<3)$("#judge").textContent="靠近麥克風一點，再拍大聲一點"},9000)};

// ===== 其他按鈕 =====
$("#home").onclick=showMap;$("#help").onclick=()=>{stop();intro()};$("#name").oninput=e=>{D.name=e.target.value;persist()};
$("#auto").onclick=()=>{S.auto=S.auto===false;persist();$("#auto").setAttribute("aria-pressed",S.auto);toast(S.auto?"只有旋律的段落會自動配上和弦":"照原本存的樣子播放")};
$("#beat").onclick=()=>{metro=!metro;$("#beat").setAttribute("aria-pressed",metro)};
$("#hang").onclick=()=>{stop();strum(3);event("hang")};$("#solve").onclick=()=>{stop();strum(3);strum(0,.9);setTimeout(()=>L&&L.compare&&event("solve"),900)};
$("#clear").onclick=()=>{if(isEmpty())return;const lv=L,old=clone(D);stop();if(L.train)D.cars=[];else{D.notes=D.notes.filter(n=>L.lock&&n.s<L.lock*8);D.chords=D.chords.map(()=>null)}changed();refresh();toast("清空了",()=>{S.drafts[lv.id]=old;persist();if(L===lv){D=old;refresh()}})};
function copyBars(a,b,n){const B=barT();D.notes=[...D.notes.filter(x=>x.s<b*B||x.s>=(b+n)*B),...D.notes.filter(x=>x.s>=a*B&&x.s<(a+n)*B).map(x=>({...x,s:x.s+(b-a)*B}))]}
$("#borrow").onclick=()=>{copyBars(0,4,2);changed();if(run)return paint();const p=Math.floor(4/bpp);if(p===page)paint();else flip(p)};
$("#copy").onclick=()=>{if(!D.notes.some(n=>n.s<4*barT()))return toast("先寫好前 4 小節");const lv=L,old=clone(D);copyBars(0,4,4);for(let i=0;i<8;i++)D.chords[i+8]=D.chords[i];changed();paint();toast("複製好了，可以改改看結尾",()=>{S.drafts[lv.id]=old;persist();if(L===lv){D=old;refresh()}})};
$("#keep").onclick=()=>{const bad=L.goals(facts()).filter(([t,ok])=>!ok&&t!=="存進寶盒");if(bad.length)return toast(`再一步就可以存了：${bad[0][0]}`);stop();
  const s=clone(song()),same=S.shelf.find(i=>i.kind===L.save&&JSON.stringify(i.song)===JSON.stringify(s));if(same){event("saved");return toast(`已經存過了，叫做「${same.name}」`)}
  const n=S.shelf.filter(i=>i.kind===L.save).length+1,inp=el("input");inp.maxLength=20;inp.value=D.name||`${KIND[L.save][0]} ${n}`;inp.setAttribute("aria-label","作品名字");
  dialog("","幫這段取名字",[inp],[["存起來",()=>{const name=inp.value.trim()||`${KIND[L.save][0]} ${n}`;S.shelf.push({id:"p"+S.uid++,kind:L.save,name,song:s});persist();toast(`「${name}」放進寶盒了`);burst(W/2,H/2,KIND[L.save][1],40);event("saved")}],["取消",null]]);inp.focus();inp.select();inp.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();dlg.querySelector(".big").click()}}};
function wav(buf){const n=buf.length,v=new DataView(new ArrayBuffer(44+n*4)),w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));w(0,"RIFF");v.setUint32(4,36+n*4,true);w(8,"WAVEfmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,buf.sampleRate,true);v.setUint32(28,buf.sampleRate*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);w(36,"data");v.setUint32(40,n*4,true);
  const A=buf.getChannelData(0),B=buf.getChannelData(1);let pk=0;for(let i=0;i<n;i++)pk=Math.max(pk,Math.abs(A[i]),Math.abs(B[i]));const g=pk?.89/pk:1;for(let i=0,o=44;i<n;i++,o+=4){v.setInt16(o,A[i]*g*32767,true);v.setInt16(o+2,B[i]*g*32767,true)}return new Blob([v],{type:"audio/wav"})}
async function download(parts,name,drum=false){try{const d=beatDur(),sr=44100,tot=parts.reduce((a,s)=>a+ticksOf(s),0),O=window.OfflineAudioContext||window.webkitOfflineAudioContext,ctx=new O(2,Math.ceil(sr*(tot*d/2+2.5)),sr),out=chain(ctx);
    for(let g=0;g<tot;g++)sound(ctx,out,.02+g*d/2,locate(parts,g),d,S.timbre,drum);const url=URL.createObjectURL(wav(await ctx.startRendering())),a=el("a");a.href=url;a.download=(name.trim().replace(/[\\/:*?"<>|]/g,"")||"我的旋律")+".wav";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);toast("下載好了！");return true}catch(e){console.error(e);toast("下載沒有成功，請再試一次");return false}}
$("#save").onclick=async()=>{if(isEmpty())return toast("還沒有音符可以下載喔");const b=$("#save"),lv=L;b.disabled=true;const ok=await download(clone(curParts()),D.name||L.title,metro);b.disabled=false;if(ok&&L===lv){event("wav");const p=center(b);["#ff5d6c","#ffd93b","#35d6cf"].forEach(c=>burst(p.x,p.y,c,14))}};

// ===== 特效 =====
const back=$("#back"),front=$("#front"),B=back.getContext("2d"),F=front.getContext("2d");let W,H,dpr;
let maxDpr=2,slow=0;function size(){W=innerWidth;H=innerHeight;dpr=Math.min(maxDpr,devicePixelRatio||1);for(const c of[back,front]){c.width=W*dpr;c.height=H*dpr}}size();
let oldW=innerWidth;addEventListener("resize",()=>{size();if(!L)return;if(document.activeElement&&/INPUT/.test(document.activeElement.tagName)&&innerWidth===oldW)return;oldW=innerWidth;cat.x=undefined;if(!L.train)build();else hop(0,.01)});
const dots=Array.from({length:120},()=>({x:Math.random(),y:Math.random()**1.3,s:.5+Math.random()*1.5,p:Math.random()*6.3}));
const GLOW=["#ff5d6c","#ff9a3d","#ffd93b","#6fdc6a","#35d6cf","#7f9bff","#c58bff"];
let parts=[],rings=[],flies=[],sky=[],glow=GLOW.map(()=>0),flash=0;
function star(g,x,y,r,rot=0){g.beginPath();for(let k=0;k<10;k++){const a=rot+k*Math.PI/5-Math.PI/2,q=k%2?r*.46:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath();g.fill()}
function burst(x,y,c,n){if(calm)n=Math.ceil(n/4);for(let k=0;k<n;k++){const a=Math.random()*6.283,s=60+Math.random()*230;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,c:Math.random()<.2?"#fff":c,r:3+Math.random()*6,l:1,q:.9+Math.random()*.9,w:(Math.random()-.5)*9,a:0,s:Math.random()<.65})}rings.push({x,y,c,l:1});if(parts.length>1500)parts.splice(0,parts.length-1500)}
// 一頁看得完時，星星對齊格子；多頁或列車時，整首攤開成一個星座
function skyPos(s){const q=$("#sky").getBoundingClientRect(),sc=L.train?[57,72]:[rows()[0],rows().at(-1)],y=q.top+14+(q.height-50)*(1-(s.m-sc[0])/(sc[1]-sc[0]));let x;
  if(!L.train&&pages()===1&&cells[0]?.[s.g>>1]){const c=cells[0][s.g>>1],b=c.getBoundingClientRect();x=b.left+b.width*(s.l===1?(s.g%2?.75:.25):.5)}else{const w=Math.min(W-48,900);x=(W-w)/2+w*(s.g+.5)/s.tot}return{x,y}}
function mark(i){for(const r of cells)r.forEach((c,k)=>c.classList.toggle("now",k===i));heads.forEach((d,k)=>d.classList.toggle("now",k===i));if(i<0)slots.forEach(s=>s.classList.remove("now"))}
let cat={from:0,to:0,t:1,d:.3};function hop(i,d,e){const t=e||(L&&L.train?slots[i]:cells[0]?.[i]);if(!t)return;const x=t.offsetLeft+(t.offsetWidth-58)/2;cat={from:cat.x??x,to:x,t:0,d,x:cat.x??x}}
function show(e){if(e.count){$("#judge").textContent=`預備… ${e.count}`;return}if(e.pass)return passed();if(run?.quiet||!L)return;const{at,g}=e;if(g===0)sky=[];const beat=at.k%2===0;
  if(L.train){slots.forEach((s,i)=>s.classList.toggle("now",i===at.i));if(beat)hop(at.i,Math.min(.24,e.d*.6))}
  else{const p=Math.floor(at.k/barT()/bpp);if(p!==page&&!cd&&!drag)flip(p);const i=(at.k-geo.from*barT())>>1;if(beat){mark(i);hop(i,Math.min(.24,e.d*.6));slots.forEach((s,b)=>s.classList.toggle("now",b>=0&&x_(s,i)));if(tapping)$("#drum").classList.toggle("one",i%L.meter===0)}}
  for(const n of e.ns){const m=SCALES[at.s.scale][n.r],o=info(m),x=L.train?slots[at.i]:noteEls.get(keyOf(n))||cells[n.r]?.[(at.k-geo.from*barT())>>1];if(!x)continue;const p=center(x);
    if(!L.train){x.classList.remove("hit");void x.offsetWidth;x.classList.add("hit");setTimeout(()=>x.classList.remove("hit"),480);const k=keys[n.r];k.classList.add("hit");setTimeout(()=>k.classList.remove("hit"),130)}
    burst(p.x,p.y,o.c,L.train?10:20);glow[o.b]=1;flies.push({x:p.x,y:p.y,c:o.c,t:0,s:{g,tot:e.tot,m,l:n.l,poly:L.poly}})}}
let last=performance.now();
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(dt>.026&&dt<.05)slow++;else slow=Math.max(0,slow-1);if(slow>45&&maxDpr>1){maxDpr=1;slow=0;size()}if(run){const t=ac.currentTime-(ac.outputLatency||0);while(run&&queue.length&&queue[0].t<=t)show(queue.shift());if(tapping)missed()}
  B.setTransform(dpr,0,0,dpr,0,0);B.clearRect(0,0,W,H);F.setTransform(dpr,0,0,dpr,0,0);F.clearRect(0,0,W,H);B.globalCompositeOperation="lighter";
  GLOW.forEach((c,r)=>{glow[r]=Math.max(0,glow[r]-dt*1.1);const a=.06+glow[r]*.26,x=W*(.08+.14*r)+Math.sin(now/2600+r*1.7)*W*.06,y=H*.2+Math.cos(now/3100+r)*H*.07,R=Math.max(W,H)*.3,g=B.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,c+Math.round(a*255).toString(16).padStart(2,"0"));g.addColorStop(1,c+"00");B.fillStyle=g;B.fillRect(x-R,y-R,R*2,R*2)});B.globalCompositeOperation="source-over";
  B.fillStyle="#fff";for(const d of dots){B.globalAlpha=calm?.5:.35+.35*Math.sin(now/700+d.p);B.beginPath();B.arc(d.x*W,d.y*H,d.s,0,6.3);B.fill()}B.lineCap="round";
  if(!L){document.querySelectorAll(".world").forEach((w,wi)=>{const q=[...w.children].map(b=>({...center(b.firstChild),d:b.classList.contains("done")}));for(let i=1;i<q.length;i++){B.globalAlpha=q[i-1].d?.9:.28;B.strokeStyle=q[i-1].d?WC[wi]:"#b9b3e6";B.lineWidth=q[i-1].d?4:2;B.setLineDash(q[i-1].d?[]:[3,9]);B.beginPath();B.moveTo(q[i-1].x,q[i-1].y);B.lineTo(q[i].x,q[i].y);B.stroke()}});B.setLineDash([])}
  flash=Math.max(0,flash-dt*1.2);
  if(L&&sky.length){const z=Math.max(.42,Math.min(1,14/sky.length**.75*1.1)),P=sky.map(s=>({...skyPos(s),c:info(s.m).c,s}));
    for(let k=1;k<P.length;k++){const a=P[k-1],b=P[k];if(b.s.poly&&a.s.g!==b.s.g)continue;b.s.p=Math.min(1,(b.s.p||0)+dt*5);const x=a.x+(b.x-a.x)*b.s.p,y=a.y+(b.y-a.y)*b.s.p,g=B.createLinearGradient(a.x,a.y,b.x+.01,b.y);g.addColorStop(0,a.c);g.addColorStop(1,b.c);B.strokeStyle=g;for(const[w,al]of[[10+flash*10,.18],[3+flash*2,.95]]){B.globalAlpha=al;B.lineWidth=w*z;B.beginPath();B.moveTo(a.x,a.y);B.lineTo(x,y);B.stroke()}}
    for(const p of P){p.s.a=(p.s.a||0)+dt;const r=z*(11+Math.sin(now/300+p.x)*1.2+flash*6)*(1+.8*Math.max(0,1-p.s.a*4));B.globalAlpha=.25;B.fillStyle=p.c;B.beginPath();B.arc(p.x,p.y,r*1.9,0,6.3);B.fill();B.globalAlpha=1;star(B,p.x,p.y,r);B.fillStyle="#fff";star(B,p.x,p.y,r*.45)}}B.globalAlpha=1;
  if(!L){flies=[];sky=[]}
  flies=flies.filter(f=>{f.t+=dt/.34;const q=skyPos(f.s),e=1-(1-Math.min(1,f.t))**2,x=f.x+(q.x-f.x)*e+Math.sin(e*3.14)*18,y=f.y+(q.y-f.y)*e;F.fillStyle=f.c;star(F,x,y,10,f.t*5);if(!calm)parts.push({x,y,vx:(Math.random()-.5)*40,vy:30,c:f.c,r:4,l:.8,q:2,w:0,a:0,s:true});
    if(f.t>=1){if(run&&!sky.some(s=>s.g>f.s.g||s.g===f.s.g&&s.m===f.s.m))sky.push(f.s);return false}return true});
  rings=rings.filter(o=>{o.l-=dt*2.2;if(o.l<=0)return false;F.globalAlpha=o.l*.8;F.strokeStyle=o.c;F.lineWidth=5*o.l;F.beginPath();F.arc(o.x,o.y,18+(1-o.l)*62,0,6.3);F.stroke();return true});
  parts=parts.filter(p=>{p.l-=dt*p.q;if(p.l<=0)return false;p.vy+=260*dt;p.vx*=1-1.5*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.w*dt;F.globalAlpha=Math.min(1,p.l*1.6);F.fillStyle=p.c;if(p.s)star(F,p.x,p.y,p.r,p.a);else if(p.conf){F.save();F.translate(p.x,p.y);F.rotate(p.a);F.scale(1,Math.cos(p.a*2));F.fillRect(-p.r,-p.r*.6,p.r*2,p.r*1.2);F.restore()}else{F.beginPath();F.arc(p.x,p.y,p.r*.6,0,6.3);F.fill()}return true});F.globalAlpha=1;
  if(L){cat.t=Math.min(1,cat.t+dt/cat.d);cat.x=cat.from+(cat.to-cat.from)*cat.t;$("#cat").style.transform=`translate(${cat.x}px,${-Math.sin(cat.t*Math.PI)*(calm?0:20)+(run||calm?0:Math.sin(now/500)*1.5)}px)`}requestAnimationFrame(frame)}
showMap();requestAnimationFrame(frame);
