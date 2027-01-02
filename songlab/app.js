"use strict";
/* 操作介面。S 是全部狀態（自動存在瀏覽器），S.song 是從第 1 步帶到最後的同一首音樂 */
const $=id=>document.getElementById(id),clone=x=>JSON.parse(JSON.stringify(x)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),KEY="songlab2"+SID;
function h(tag,a={},...kids){const e=document.createElement(tag);for(const k in a){const v=a[k];if(v==null||v===false)continue;if(k.startsWith("on")&&typeof v==="function")e.addEventListener(k.slice(2),v);else if(k==="c")e.style.setProperty("--c",v);else if(k in e&&k!=="list")e[k]=v;else e.setAttribute(k,v)}e.append(...kids.flat().filter(x=>x!=null&&x!==false));return e}
const fresh=()=>({v:2,step:"write",song:newSong(),done:{},ev:{}});
let S=fresh();try{const x=JSON.parse(localStorage.getItem(KEY));if(x&&x.v===2)S=x}catch(e){}
const step=()=>STEPS.find(s=>s.id===S.step)||STEPS[0],E=()=>S.ev[S.step]||(S.ev[S.step]={}),song=()=>isF()?sec():S.song;
let ui={page:0,len:2,black:false,look:false,hold:null,band:false,ab:"after",ds:false,orig:false,click:true,touch:0,tab:"mel",br:{},aud:null},run=null,idle=null,undoS=[],toastT;
const toast=t=>{const e=$("toast");e.textContent=t;e.className="sh1";clearTimeout(toastT);toastT=setTimeout(()=>e.className="",2600)};
const store=()=>{if(VW)return;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}syncDirty()};
const addEv=(k,v)=>{const e=E();e[k]=[...new Set([...(e[k]||[]),v])]};

// ---- 現在會聽到、會下載的內容 ----
function cur(dl){const st=step(),s=song();if(st.view==="free")return freeQ(dl);
 if(st.solo)return{s,mode:"loop",bars:st.bars||8,only:bgOn(s)?null:["lead"],click:!dl&&ui.click};
 if(st.view==="synth")return{s,mode:"loop",patch:{lead:s.my},only:ui.band?null:["lead"]};
 if(st.view==="arr"||st.view==="daw")return{s,mode:"arr"};
 if(st.view==="mix")return{s,mode:"arr",mix:ui.ab==="before"?flat():s.mix};
 if(ui.ds)return{s,mode:"loop",only:["drum","bass"]};
 if(ui.orig)return{s:{...s,dr:null},mode:"loop"};
 return{s,mode:"loop"}}

// ---- 播放 ----
let AN=null;const ACt=()=>{if(!ENG.ac){ENG.ac=new AudioContext();AN=ENG.ac.createAnalyser();AN.fftSize=4096;AN.smoothingTimeConstant=.75}if(ENG.ac.state!=="running")ENG.ac.resume();return ENG.ac};
function liveRig(q){const c=ACt(),r=makeRig(c,q);r.end.connect(AN);r.an={};for(const t of ALLT){const a=c.createAnalyser();a.fftSize=1024;r.tr[t.id].pan.connect(a);r.an[t.id]=a}return r}
const rigNow=()=>{if(run)return run.rig;const q=cur();if(!idle)idle=liveRig(q);idle.q=q;idle.setMix(q.mix||q.s.mix);return idle};
async function play(from=0,aud=null){halt();const c=ACt();await ENG.load;ui.aud=aud;const q=cur();if(!barsOf(q)){toast("段落裡還沒有音樂");return}if(from>=barsOf(q)*16)from=0;const rig=liveRig(q),me=run={rig,g:from,t:c.currentTime+.08,log:[],whole:!from};E().play=true;if(ui.ab==="before")rig.out.gain.value=.8*abG;
 const tick=()=>{if(run!==me)return;while(me.t<c.currentTime+.14){if(me.g>=barsOf(me.rig.q)*16){if(me.whole&&!me.rig.q.click||me.whole&&step().solo){E().full=true;if(step().view==="synth"&&ui.band)E().band=true;check()}me.g=0;me.whole=true}
   me.log.push([me.t+shift(me.rig.q,me.g),me.g]);if(me.log.length>40)me.log.shift();fire(me.rig,me.g,me.t);me.t+=stepDur(me.rig.q.s);me.g++}};
 me.iv=setInterval(tick,25);tick();$("play").textContent="停止";check()}
function halt(){ui.aud=null;if(run){clearInterval(run.iv);run.rig.kill();run=null}$("play").textContent="播放"}
const posNow=()=>{if(!run)return-1;const t=ENG.ac.currentTime;let p=-1;for(const[a,g]of run.log)if(a<=t)p=g+Math.min(1,(t-a)/stepDur(run.rig.q.s));return p};
const live=()=>{share();if(run){const q=cur();run.rig.q=q;run.rig.setMix(q.mix||q.s.mix)}};
const go1=()=>{if(run)live();else play()};
const held={};
function keyOn(p,k){if(held[p])return;const r=rigNow(),c=r.ctx,t=c.currentTime+.005,P=r.q.patch&&r.q.patch[k]||(r.q.s.snd==="my"?r.q.s.my:null);if(P)held[p]=voice(c,r.tr[k].g,P,hz(p),t,.9);else{note(r,k,p,t,1.2,.9);held[p]=()=>{}}}
function keyOff(p){if(held[p]){held[p](ENG.ac.currentTime);delete held[p]}}
const ping=(k,p)=>ENG.load.then(()=>{const r=rigNow();note(r,k,p,r.ctx.currentTime+.005,.35,.8)});
const pingD=d=>{const r=rigNow();hit(r,d,r.ctx.currentTime+.005,.9)};
/* 試聽一個和弦：電鋼琴，左手根音＋右手 */
const strum=ch=>ENG.load.then(()=>{const r=rigNow(),c=r.ctx,t=c.currentTime+.01,o=r.tr.harm.g;[inR(CHD[ch].t[0],41),...voicing(ch,song().color)].forEach((p,i)=>{fm(c,o,p,t+i*.012,1.5,.8,1,1.1,.9,.9,.2,.5)})});

// ---- 修改、復原、檢查 ----
const snap=()=>{undoS.push(JSON.stringify(isF()?S.free:S.song));if(undoS.length>60)undoS.shift();$("undo").disabled=false};
let nCl=0;const count=()=>{const n=song().own?clashes(song()).length:0;if(step().clash&&n<nCl)E().fixed=(E().fixed||0)+1;nCl=n};
function edit(f,re=true){snap();f(song());done(re)}
function done(re){count();store();live();if(re)draw();check()}
function undo(){const x=undoS.pop();if(!x)return;if(isF())S.free=JSON.parse(x);else S.song=JSON.parse(x);$("undo").disabled=!undoS.length;head();nCl=clashes(song()).length;done(true)}
function check(){const st=step(),e=E();st.goals.forEach((g,i)=>{const k=st.id+i;if(!g.teach&&!S.done[k]&&g.f(S.song,e))S.done[k]=1});if(st.goals.length&&st.goals.every((g,i)=>S.done[st.id+i])&&!S.done[st.id]){S.done[st.id]=1;toast(`「${st.n}」完成了`)}store();goals();nav()}

// ---- 固定區塊 ----
function nav(){const n=$("nav"),key=S.step+STEPS.map(s=>S.done[s.id]?1:0).join("")+LESSONS.map((_,i)=>isOpen(i+1)?1:0).join("");if(n.dataset.k===key)return;n.dataset.k=key;n.replaceChildren(...LESSONS.map((l,i)=>h("div",{className:(step().L===i+1?"cur":"")+(isOpen(i+1)?"":" lk")},h("b",{},`第 ${i+1} 堂　${l}${isOpen(i+1)?"":"　🔒"}`),h("div",{className:"dots"},STEPS.filter(s=>s.L===i+1).map((s,j)=>h("button",{className:(s.id===S.step?"on ":"")+(S.done[s.id]?"done":"")+(s.view==="free"?" fr":""),title:s.n,"aria-label":`第 ${i+1} 堂第 ${j+1} 步 ${s.n}${S.done[s.id]?"，已完成":""}`,onclick:()=>go(s.id)},s.view==="free"?"自由創作":S.done[s.id]?"✓":j+1))))))}
function goals(){const st=step(),u=$("goals");if(!u)return;u.replaceChildren(...st.goals.map((g,i)=>{const k=st.id+i,y=!!S.done[k],c=g.c&&!y?g.c(S.song,E()):null;return h("li",{className:y?"y":""},g.teach?h("button",{className:"bx","aria-label":"和老師做完了","aria-pressed":y,onclick:()=>{if(y){delete S.done[k];delete S.done[st.id]}else S.done[k]=1;check()}},y?"✓":""):h("span",{className:"bx"},y?"✓":""),h("span",{},g.teach?h("b",{style:"color:var(--hot)"},"老師　"):null,g.t,c?` ${c[0]}/${c[1]}`:""))}));const nx=$("next");if(nx)nx.className=S.done[st.id]?"pri":""}
function head(){const s=song();$("bpm").value=s.bpm;$("bpmv").textContent=s.bpm}
function task(){const st=step(),i=STEPS.indexOf(st),j=STEPS.filter(s=>s.L===st.L).indexOf(st)+1,nx=STEPS[i+1];$("task").replaceChildren(h("small",{},`${st.L}-${j}`),h("h1",{},st.n),h("p",{},st.say),h("div",{className:"ask"},h("b",{},"跟老師一起想"),st.ask),h("ul",{id:"goals"}),h("div",{className:"row"},nx?h("button",{id:"next",onclick:()=>go(nx.id)},nx.L===st.L?`下一步：${nx.n}`:`下一堂：${LESSONS[nx.L-1]}`):null,st.view==="free"?null:h("button",{id:"keep",title:"存到這一堂的自由創作，可以接成一段更長的音樂",onclick:()=>{const s=keep(st);if(s)toast(`存成「${s.sn}」了，在自由創作裡可以接起來`)}},"存成段落")));goals()}
/* 輸入這一堂的密碼。一堂都還沒打開時，這個畫面關不掉 */
function askCode(st){const any=STEPS.some(s=>isOpen(s.L)),d=$("gate"),inp=h("input",{type:"text",className:"tx",autocomplete:"off",autocapitalize:"off",spellcheck:false,"aria-label":"這一堂的密碼"}),msg=h("p",{role:"status",className:"mu"},""),b=h("button",{className:"pri",type:"submit"},"打開");
 const f=h("form",{onsubmit:async e=>{e.preventDefault();if(!inp.value.trim())return inp.focus();b.disabled=true;msg.textContent="";let ok=false;try{ok=await tryCode(st.L,inp.value)}catch(x){console.error(x)}b.disabled=false;if(!ok){msg.textContent="密碼不對，再請老師看一下。";inp.select();return}markOpen(st.L);d.close();go(st.id);toast(`第 ${st.L} 堂打開了`)}},h("small",{},`第 ${st.L} 堂`),h("h1",{},LESSONS[st.L-1]),h("p",{},"上課時由老師輸入密碼打開。"),h("div",{className:"row",style:"margin:16px 0 6px"},inp,b,any?h("button",{type:"button",onclick:()=>d.close()},"先回去"):null),msg);
 halt();d.className=any?"":"all";d.oncancel=e=>{if(!any)e.preventDefault()};d.onclose=()=>{if(!STEPS.some(s=>isOpen(s.L)))askCode(st)};d.replaceChildren(f);if(!d.open)d.showModal();inp.focus()}
function go(id){const tg=STEPS.find(s=>s.id===id);if(!isOpen(tg.L))return askCode(tg);showStaff(false);halt();if((tg.view==="free")!==isF()){undoS=[];$("undo").disabled=true}$("toast").className="";if(idle){idle.kill();idle=null}S.step=id;const st=step(),miss=st.need.filter(k=>!hasPart(S.song,k)),hard=miss.filter(k=>!["bass","drum"].includes(k));miss.forEach(k=>PART[k](S.song));if(hard.length)toast("還沒做的部分，先放了示範："+hard.map(k=>({lead:"旋律",back:"背景",ch:"和弦"})[k]).join("、"));
 Object.assign(ui,{ab:"after",ds:false,orig:false,look:false,hold:null,band:false,page:0});for(const t of TRK)S.song.mix[t.id].s=false;
 ui.br={};if(id==="chord"&&!S.song.own){S.song.own=true;S.song.ch=Array(8).fill(null)}
 if(id==="drum"&&S.song.loops.drum)S.song.mix.drum.m=false;if(id==="bass"&&S.song.loops.bass)S.song.mix.bass.m=false;
 if(st.solo){if(bgOn(S.song))fixCh(S.song);ui.click=!bgOn(S.song)}
 nCl=song().own?clashes(song()).length:0;task();head();draw();check();scrollTo(0,0)}

// ---- 小元件 ----
const pick=(opts,val,f,c)=>opts.map(([k,n])=>h("button",{className:k===val?"on":"",c,"aria-pressed":k===val,onclick:()=>f(k)},n));
function knob(label,get,set,fmt){const r=17,arc=v=>{const a=(-225+270*v)*Math.PI/180;return[24+r*Math.cos(a),22+r*Math.sin(a)]},ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");svg.setAttribute("width",48);svg.setAttribute("height",42);const o=h("output"),el=h("div",{className:"knob",tabIndex:0,role:"slider","aria-label":label,"aria-valuemin":0,"aria-valuemax":100},svg,label,o);
 const path=(a,b)=>{const[x,y]=arc(a),[u,w]=arc(b);return`M${x} ${y}A${r} ${r} 0 ${(b-a)*270>180?1:0} 1 ${u} ${w}`},show=()=>{const v=get(),[x,y]=arc(v);svg.innerHTML=`<path d="${path(0,1)}" fill="none" stroke="#555c65" stroke-width="4"/>${v>.004?`<path d="${path(0,v)}" fill="none" stroke="#f4bd50" stroke-width="4"/>`:""}<line x1="24" y1="22" x2="${24+(x-24)*.72}" y2="${22+(y-22)*.72}" stroke="#eceae5" stroke-width="3" stroke-linecap="round"/>`;o.textContent=fmt?fmt(v):Math.round(v*100);el.setAttribute("aria-valuenow",Math.round(v*100));el.setAttribute("aria-valuetext",o.textContent)};
 const to=v=>{set(clamp(v,0,1));show()};let y0=null,v0;el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);y0=e.clientY-e.clientX;v0=get();el.focus()};el.onpointermove=e=>{if(y0!=null)to(v0+(y0-(e.clientY-e.clientX))/170)};el.onpointerup=el.onpointercancel=()=>{y0=null;store()};
 el.onkeydown=e=>{const d={ArrowUp:.03,ArrowRight:.03,ArrowDown:-.03,ArrowLeft:-.03}[e.key];if(d){e.preventDefault();to(get()+d);store()}};show();return el}
let painters=[];
function cv(H,f,label){const c=h("canvas",{style:`height:${H}px`,role:"img","aria-label":label||""});painters.push(()=>{const w=c.clientWidth,d=devicePixelRatio||1;if(!w)return;if(c.width!==Math.round(w*d)){c.width=Math.round(w*d);c.height=H*d}const g=c.getContext("2d");g.setTransform(d,0,0,d,0,0);f(g,w,H)});return c}
const bgd=(g,w,H)=>{g.fillStyle="#17191b";g.fillRect(0,0,w,H)};
function scope(g,w,H){bgd(g,w,H);g.strokeStyle="#62bde6";g.lineWidth=2;g.beginPath();if(!AN){g.moveTo(0,H/2);g.lineTo(w,H/2);g.stroke();return}const d=new Float32Array(2048);AN.getFloatTimeDomainData(d);let z=0,pk=.02;for(let i=1;i<900;i++)if(d[i-1]<0&&d[i]>=0){z=i;break}for(const x of d)pk=Math.max(pk,Math.abs(x));const n=1000,s=Math.min(6,.85/pk);for(let x=0;x<w;x++)g.lineTo(x,H/2-d[z+Math.floor(x/w*n)]*s*H/2);g.stroke()}
const FX=(f,w)=>Math.log(f/40)/Math.log(18000/40)*w;let fq=null;
function spectrum(g,w,H,P,note){bgd(g,w,H);g.font="11px sans-serif";g.fillStyle="#8f959d";for(const[f,n]of[[100,"100"],[1000,"1k"],[10000,"10k"]]){const x=FX(f,w);g.fillRect(x,0,1,H);g.fillText(n,x+3,H-5)}
 if(AN){const d=new Float32Array(AN.frequencyBinCount),k=ENG.ac.sampleRate/2/d.length;AN.getFloatFrequencyData(d);g.fillStyle="rgba(98,189,230,.75)";for(let x=0;x<w;x+=2){const a=40*(450)**(x/w)/k,b=40*(450)**((x+2)/w)/k;let m=-200;for(let i=Math.floor(a);i<=Math.max(Math.floor(a),Math.floor(b));i++)m=Math.max(m,d[i]||-200);const y=clamp((m+95)/75,0,1)*H;g.fillRect(x,H-y,2,y)}
  if(P){fq=fq||ENG.ac.createBiquadFilter();fq.type="lowpass";fq.frequency.value=Math.min(cutHz(P.cut),20000);fq.Q.value=P.res*20;const N=160,F=new Float32Array(N).map((_,i)=>40*450**(i/(N-1))),M=new Float32Array(N);fq.getFrequencyResponse(F,M,new Float32Array(N));g.strokeStyle="#f4bd50";g.lineWidth=2;g.beginPath();for(let i=0;i<N;i++)g.lineTo(i/(N-1)*w,clamp(H*.42-20*Math.log10(M[i]+1e-6)*H/75,2,H+5));g.stroke()}}}
function envPic(g,w,H,P){bgd(g,w,H);const A=atk(P.A),D=dec(P.D),R=rel(P.R),hold=.7,T=A+D+hold+R,X=t=>6+t/T*(w-12),Y=v=>H-8-v*(H-20);g.strokeStyle="#f4bd50";g.lineWidth=2.5;g.beginPath();g.moveTo(X(0),Y(0));g.lineTo(X(A),Y(1));for(let i=0;i<=40;i++){const u=i/40*(D+hold);g.lineTo(X(A+u),Y(P.S+(1-P.S)*Math.exp(-u*4/D)))}const e=P.S+(1-P.S)*Math.exp(-(D+hold)*4/D);for(let i=0;i<=20;i++)g.lineTo(X(A+D+hold+R*i/20),Y(e*Math.exp(-i/5)));g.stroke();g.fillStyle="#8f959d";g.fillRect(X(A+D+hold),0,1,H);g.font="11px sans-serif";g.fillText("放開琴鍵",Math.min(w-52,X(A+D+hold)+4),12)}
const KB="awsedftgyhujk";let kbase=60,kTrk="lead";
function keyboard(k){kTrk=k;kbase=k==="bass"?36:60;const box=h("div",{className:"keys","aria-label":"琴鍵"}),n=15,wid=100/n;let wi=0,down=null;for(let p=kbase;p<=kbase+24;p++){const b=!WHITE.includes(p%12),i=p-kbase,d=h("div",{className:b?"bk":"","data-p":p},i<13?KB[i].toUpperCase():"");if(b){d.style.left=`calc(${wi*wid}% - ${wid*.3}%)`;d.style.width=wid*.6+"%"}else wi++;box.append(d)}
 const at=e=>{const t=document.elementFromPoint(e.clientX,e.clientY);return t&&t.dataset.p?+t.dataset.p:null},mv=p=>{if(p===down)return;if(down!=null)keyOff(down);down=p;if(p!=null)keyOn(p,k)};box.onpointerdown=e=>{e.preventDefault();box.setPointerCapture(e.pointerId);mv(at(e))};box.onpointermove=e=>{if(down!=null)mv(at(e)??down)};box.onpointerup=box.onpointercancel=()=>mv(null);
 painters.push(()=>{for(const d of box.children)d.classList.toggle("dn",!!held[d.dataset.p])});return h("div",{},box,navigator.requestMIDIAccess&&!midiOn?h("button",{style:"margin-top:8px",onclick:e=>midiIn(e.target)},"接上 MIDI 鍵盤"):null)}
let midiOn=false;async function midiIn(b){try{const m=await navigator.requestMIDIAccess(),hook=()=>{for(const i of m.inputs.values())i.onmidimessage=({data:[s,p,v]})=>{const c=s&240;if(c===144&&v)keyOn(p,kTrk);else if(c===128||c===144)keyOff(p)}};hook();m.onstatechange=hook;midiOn=true;toast(m.inputs.size?"MIDI 鍵盤接好了":"沒有找到鍵盤，接上後會自動連線");b.remove()}catch(e){toast("瀏覽器沒有允許使用 MIDI 鍵盤")}}
/* 每一步都看得到的樂器開關：低音和鼓一開始是關的，想聽再打開 */
function strip(){if(isF())return null;const s=song();return h("div",{className:"strip"},h("span",{className:"lab"},"一起聽"),TRK.map(t=>{const has=t.id==="lead"||s.loops[t.id],on=has&&!s.mix[t.id].m;return h("button",{className:"sw"+(on?" on":""),c:t.c,"aria-pressed":!!on,"aria-label":`${t.n}${on?"開著":"關著"}`,onclick:()=>{if(t.id==="bass")E().mbass=(E().mbass||0)+1;edit(x=>{if(!has)x.loops[t.id]=defLoop(x,t.id);x.mix[t.id].m=!!on})}},t.n,h("small",{},on?"開":"關"))}))}
const COL=(l,ch)=>{const o=[];for(let b=0;b<4;b++)for(const n of partBar({...newSong(),own:true,ch,dr:l.id==="dmy"?song().dr:null,loops:{[l.t]:l.id}},l.t,b))o.push({...n,s:n.s+b*16});return o};
function thumb(l){const W=160,H=38,C=(song().own&&song().ch.every(Boolean)?song().ch:["F","G","Em","Am"]),ns=COL(l,[...C.slice(0,4),...C.slice(0,4)]).filter(n=>n.d!=="crk"),ds=Object.keys(KIT).filter(d=>l.k&&l.k[d]&&d!=="crk"),ps=ns.map(n=>n.p),lo=Math.min(...ps),hi=Math.max(...ps),q=document.createElementNS("http://www.w3.org/2000/svg","svg");q.setAttribute("viewBox",`0 0 ${W} ${H}`);q.setAttribute("aria-hidden","true");q.innerHTML=ns.map(n=>{const y=n.d?ds.indexOf(n.d)/Math.max(1,ds.length-1)*(H-6):(hi-n.p)/Math.max(6,hi-lo)*(H-5);return`<rect x="${n.s*W/64}" y="${y.toFixed(1)}" width="${Math.max(1.6,n.l*W/64-.8)}" height="${n.d?4:3.5}" rx="1" fill="currentColor" opacity="${(.45+.55*n.v).toFixed(2)}"/>`}).join("");return q}
function blocks(t){const s=song();return h("div",{className:"blks",c:T_[t].c},loopsOf(t).filter(l=>l.id!=="dmy").map(l=>h("button",{className:"blk"+(s.loops[t]===l.id?" on":""),"aria-pressed":s.loops[t]===l.id,"aria-label":`${l.n}，${l.g}`,onclick:()=>{addEv("lp",l.id);edit(x=>{x.loops[t]=l.id;x.mix[t].m=false;if(t==="drum")x.dr=null});go1()}},h("b",{},l.n),h("small",{},l.g),thumb(l))),t==="pulse"?h("button",{className:"blk none"+(s.loops[t]?"":" on"),onclick:()=>edit(x=>x.loops[t]=null)},h("b",{},"不放點綴")):null)}
const sounds=()=>h("div",{className:"row",style:"margin-top:14px"},h("span",{className:"lab"},"旋律音色"),pick([...SNDS,...(S.ev.shape||S.ev.synth||song().snd==="my"?["my"]:[])].map(i=>[i,INS[i]]),song().snd,v=>{E().snd=true;edit(s=>s.snd=v);if(!run)ping("lead",72)},T_.lead.c));

// ---- 各種工作區 ----
const pages=()=>pick(Array.from({length:songBars(song())/4},(_,i)=>[i,`${i*4+1}–${i*4+4} 小節`]),ui.page,v=>{ui.page=v;ui.touch=performance.now();draw()});
const lens=()=>[h("span",{className:"lab",style:"margin-left:8px"},"新的音"),...pick([[1,"¼ 拍"],[2,"半拍"],[4,"一拍"],[8,"兩拍"]],ui.len,v=>{ui.len=v;draw()})];
const tog=(k,n)=>h("button",{className:ui[k]?"on":"","aria-pressed":ui[k],onclick:()=>{ui[k]=!ui[k];live();draw()}},n);
/* 骰子：有固定的和弦就照這 4 小節的和弦寫，沒有就隨機挑一組 */
const diceCh=s=>{if(!s.fix&&!s.own)return"abcd"[Math.floor(Math.random()*4)];PROGS.me={ch:chs(s).slice(ui.page*4,ui.page*4+4).map((c,i)=>c||["F","G","Em","Am"][i])};return"me"};
const refit=()=>h("button",{title:"照現在的旋律，重新配一組和弦",onclick:()=>{edit(s=>{s.own=false;s.fix=fitCh(s)});toast("和弦照你的旋律重新配好了")}},"和弦配合我的旋律");
/* 第一堂寫旋律時的背景：選了就固定和弦，寫的時候不會變 */
function bgPick(){const s=song(),on=bgOn(s);return h("div",{className:"row top"},h("span",{className:"lab"},"背景"),pick([["","不放"],...Object.entries(STY).map(([k,y])=>[k,y.n])],on?s.style:"",k=>{ui.click=!k;if(!k)ui.look=false;edit(x=>{if(k)setStyle(x,k);else x.nobg=true});head();if(k){halt();play()}}))}
const dice4=()=>h("button",{onclick:()=>{const o=ui.page*64;edit(s=>s.lead=[...s.lead.filter(n=>n.s>>6!==ui.page),...diceMelody(rollAll(),diceCh(s)).map(n=>({...n,s:n.s+o}))].sort((a,b)=>a.s-b.s));if(!run)play(o)}},"擲骰子找靈感"),clear4=()=>h("button",{onclick:()=>edit(s=>s.lead=s.lead.filter(n=>n.s>>6!==ui.page))},"清空這 4 小節");
function gridBody(){const s=song(),rows=s.dr?Object.keys(KIT).filter(d=>d in s.dr):drRows(s),l=LOOP[s.loops.drum],cells=[],val=(d,i)=>s.dr?s.dr[d][i]:(c=>c==="x"?1:c==="o"?.5:0)((l.k[d]||"................").split("|").at(Math.floor(i/16)%(l.k[d]||"").split("|").length)[i%16]);
 const bar=b=>h("div",{},h("h2",{},`第 ${b+1} 小節`),h("div",{className:"grid",c:T_.drum.c},h("span"),Array.from({length:16},(_,i)=>h("span",{style:"text-align:center"},i%4?"":i/4+1)),rows.map(d=>[h("span",{},KIT[d][0]),Array.from({length:16},(_,k)=>{const i=b*16+k,v=val(d,i),x=h("button",{className:(v?v<1?"on lt ":"on ":"")+(Math.floor(k/4)%2?"":"q"),"aria-label":`第 ${b+1} 小節 ${KIT[d][0]} 第 ${Math.floor(k/4)+1} 拍第 ${k%4+1} 格`,"aria-pressed":!!v,onclick:()=>{ui.orig=false;edit(z=>{drInit(z);z.dr[d][i]=z.dr[d][i]?0:1;E().cells=(E().cells||0)+1;if(z.dr[d][i]&&!run)ENG.load.then(()=>pingD(d))})}});cells.push([x,i]);return x})]).flat(2)));
 painters.push(()=>{const p=locPos(),c=p<0?-1:Math.floor(p)%32;for(const[x,i]of cells)x.classList.toggle("now",i===c)});
 return[bar(0),bar(1)]}
const VIEW={
free:()=>freeView(),
roll(){const st=step();const bg=bgOn(song());return[bgPick(),h("div",{className:"row top"},st.bars?null:pages(),lens(),tog("black","顯示黑鍵"),tog("click","節拍器"),bg?tog("look","亮出好搭的音"):null),rollCanvas(),
 h("div",{className:"row",style:"margin:12px 0"},st.copy?h("button",{className:"pri",onclick:()=>{if(!half(song(),0).length)return toast("先在 1–4 小節寫一點旋律");edit(s=>s.lead=[...half(s,0),...half(s,0).map(n=>({...n,s:n.s+64}))]);ui.page=1;ui.touch=performance.now();draw();toast("複製好了，改一點點就好")}},"複製到 5–8 小節"):null,
  dice4(),clear4(),bg&&!song().own?refit():null),bg?strip():null,sounds(),keyboard("lead")]},
back(){const s=song();return[h("div",{className:"stys"},Object.entries(STY).map(([k,y])=>h("button",{className:"sty"+(s.style===k?" on":""),c:y.c,"aria-pressed":s.style===k,onclick:()=>{addEv("sty",k);edit(x=>setStyle(x,k));head();halt();play()}},h("b",{},y.n),h("span",{},y.d),h("small",{},`速度 ${y.bpm}`)))),strip(),sounds(),s.loops.harm?mini():null]},
pads(){const e=E();return[h("div",{className:"pads"},Object.entries(CHD).map(([k,c])=>h("button",{className:"pad"+((e.pads||[]).includes(k)?" hd":""),c:c.c,onclick:()=>{halt();strum(k);addEv("pads",k);check();ui.hold=k;draw()}},h("b",{},k),h("small",{},c.t.map(x=>NN[x]).join("　"))))),ui.hold?h("div",{style:"margin-top:18px"},h("p",{className:"mu"},`${ui.hold} 和弦在鋼琴上的位置`),pianoPic(ui.hold)):null]},
chord(){const st=step(),s=song();return[h("div",{className:"row top"},pages(),lens(),st.clash?h("button",{className:ui.look?"on":"pri",c:"#ee7383","aria-pressed":ui.look,onclick:()=>{ui.look=!ui.look;E().look=true;const n=clashes(s).length;if(ui.look)toast(n?`有 ${n} 個音在打架，用紅框標出來了`:"沒有找到明顯打架的音");draw();check()}},"找出打架的音"):null),
 h("div",{className:"chwrap"},rollCanvas(),slots()),h("div",{className:"pal","aria-label":"和弦積木"},Object.entries(CHD).map(([k,c])=>chip(k,c))),
 h("div",{className:"row",style:"margin-top:12px"},h("button",{onclick:()=>{edit(x=>x.ch=x.fix?[...x.fix]:autoCh(x.lead));toast("放回電腦配的和弦")}},"電腦配的"),h("button",{onclick:()=>edit(x=>x.ch=x.ch.map((c,b)=>b>>2===ui.page?null:c))},"清空這 4 格")),strip()]},
loops(){const st=step(),s=song();return[st.ds?h("div",{className:"row top"},h("button",{className:ui.ds?"on":"","aria-pressed":ui.ds,onclick:()=>{ui.ds=!ui.ds;E().ds=true;go1();live();draw();check()}},"只聽鼓和低音")):null,
 st.id==="comp"?h("div",{className:"row top"},h("span",{className:"lab"},"和弦的音"),pick([[false,"三個音"],[true,"加顏色音"]],s.color,v=>{E().color=(E().color||0)+1;edit(x=>x.color=v);go1()},T_.harm.c)):null,
 st.tr.map(t=>[h("h2",{style:`color:${T_[t].c}`},T_[t].n),blocks(t)]),strip(),mini()].flat(3)},
grid(){const s=song(),l=LOOP[s.loops.drum];return[h("div",{className:"row top"},h("b",{},"現在的鼓："+l.n+(s.dr?"（改過）":"")),h("button",{className:ui.orig?"on":"","aria-pressed":ui.orig,disabled:!s.dr,onclick:()=>{ui.orig=!ui.orig;E().orig=true;go1();live();draw();check()}},ui.orig?"聽我改的":"聽原本的"),h("button",{disabled:!s.dr,onclick:()=>{ui.orig=false;edit(x=>x.dr=null)}},"改回原本的")),...gridBody(),strip()]},
arr(){const s=song(),ph=h("div",{id:"ph"}),box=h("div",{className:"arr"},h("span"),h("div",{className:"lane"},[0,1,2,3].map(i=>h("button",{className:"sh",onclick:()=>play(i*64),"aria-label":`從第 ${i*4+1} 小節播放`},`▶ ${i*4+1}–${i*4+4} 小節`))),TRK.map(t=>[h("span",{style:`color:${t.c};align-self:center`},t.n),h("div",{className:"lane",c:t.c},[0,1,2,3].map(i=>h("button",{className:"cl"+(s.arr[t.id][i]?" on":""),"aria-pressed":!!s.arr[t.id][i],"aria-label":`${t.n} 第 ${i*4+1} 到 ${i*4+4} 小節`,onclick:()=>edit(x=>x.arr[t.id][i]=x.arr[t.id][i]?0:1)},s.arr[t.id][i]?"●":"")))]).flat(),h("span",{className:"mu",style:"align-self:end;font-size:13px"},"多滿"),h("div",{className:"lane"},[0,1,2,3].map(i=>h("div",{className:"en"},h("i",{style:`height:${TRK.filter(t=>s.arr[t.id][i]).length*20}%`})))),ph);
 painters.push(()=>{const p=posNow();ph.style.display=p>=0?"block":"none";if(p>=0){const l=box.children[1];ph.style.left=l.offsetLeft+p/256*l.clientWidth+"px"}});return[box,strip()]},
synth(){const st=step(),s=song();return[h("div",{className:"row top"},pick([[false,"只聽旋律"],[true,"和音樂一起"]],ui.band,v=>{ui.band=v;halt();play();draw()}),h("button",{className:s.snd==="my"?"on":"pri",c:"var(--ok)",onclick:()=>{edit(x=>x.snd="my");toast("你的音色放進音樂裡了")}},s.snd==="my"?"已放進音樂裡":"放進音樂")),synthPanel(s.my,st.on||["w",...Object.keys(KN),"lt"]),keyboard("lead")]},
mix(){return mixView()},
daw(){const s=song(),wet=h("input",{type:"checkbox"}),msg=h("p",{className:"mu",role:"status"});return[h("div",{className:"card"},h("div",{className:"row"},h("label",{},"名稱 ",h("input",{type:"text",value:s.name,className:"tx",onchange:e=>{s.name=e.target.value.trim()||"我的音樂";share();store()}})),h("b",{style:"font-size:20px;margin-left:8px"},`${s.bpm} BPM`))),
 h("div",{className:"card"},h("div",{className:"row"},h("button",{className:"pri",onclick:async e=>{const b=e.target;b.disabled=true;try{const q=cur(true),f=await stems(q,wet.checked,n=>msg.textContent=`正在做：${n}`);f.push(["Music.mid",midi(q)],["Mix.wav",wav(await render(q))]);f.push(["README.txt",new TextEncoder().encode(`名稱：${s.name}\n速度：${s.bpm} BPM，4/4\n分軌：全部從第 1 小節開頭對齊。${wet.checked?"含":"不含"}殘響。\nMusic.mid：音符，可以換音色。\nMix.wav：在網頁混好的成品。\n`)]);save(zip(f),`${s.name}_DAW.zip`);E().pack=true;msg.textContent="下載好了："+f.map(x=>x[0]).join("、");check()}catch(x){console.error(x);msg.textContent="沒有做成功，請再按一次"}b.disabled=false}},"下載 DAW 包"),h("label",{},wet," 分軌含殘響")),msg),strip()]}};

/* 和弦條：播放時看得到現在走到哪一個和弦 */
function mini(){const C=chs(song()),b=C.map(c=>h("div",{style:c?`--c:${CHD[c].c}`:""},c||"–"));painters.push(()=>{const p=locPos();b.forEach((x,i)=>x.classList.toggle("now",p>=0&&Math.floor(p/16)%C.length===i))});return h("div",{className:"mini"},b)}
function pianoPic(k){const c=CHD[k],r=inR(c.t[0],60),on=new Set(c.t.map(x=>r+mod(x-c.t[0],12))),box=h("div",{className:"keys pic"}),wid=100/14;let w=0;for(let p=60;p<84;p++){const b=!WHITE.includes(p%12),d=h("div",{className:(b?"bk":"")+(on.has(p)?" dn":"")},on.has(p)?NN[p%12]:"");if(b){d.style.left=`calc(${w*wid}% - ${wid*.3}%)`;d.style.width=wid*.6+"%"}else w++;box.append(d)}return box}

// ---- 鋼琴捲簾：旋律每一步都能改 ----
const rowsOf=()=>{const o=[];for(let p=84;p>=60;p--)if(ui.black||WHITE.includes(p%12)||song().lead.some(n=>n.p===p))o.push(p);return o};
function rollCanvas(){const st=step(),R=rowsOf(),N=R.length,RH=ui.black?17:23,HD=8,LX=46,s=song(),C=st.view==="chord"||isF()&&ui.tab==="chord"||st.solo&&bgOn(s)?chs(s):null;let drag=null;const SO=["Do","","Re","","Mi","Fa","","Sol","","La","","Si"];
 const c=cv(HD+N*RH,(g,w,H)=>{const cw=(w-LX)/64,o=ui.page*64;bgd(g,w,H);for(let i=0;i<N;i++){g.fillStyle=WHITE.includes(R[i]%12)?"#2b3036":"#212429";g.fillRect(LX,HD+i*RH,w-LX,RH-1)}
  if(C&&ui.look)for(let b=0;b<4;b++){const ch=C[ui.page*4+b];if(ch)for(let i=0;i<N;i++)if(inChord(R[i],ch)){g.globalAlpha=.3;g.fillStyle=CHD[ch].c;g.fillRect(LX+b*16*cw,HD+i*RH,16*cw,RH-1);g.globalAlpha=1}}
  for(let i=0;i<=64;i+=ui.len===1?1:2){g.fillStyle=i%16===0?"#9aa1a9":i%4===0?"#596069":"#383e45";g.fillRect(LX+i*cw,HD,i%16?1:2,N*RH)}g.font="11px sans-serif";for(let i=0;i<N;i++){const p=R[i],b=!WHITE.includes(p%12);g.fillStyle=b?"#17191b":"#f0eee9";g.fillRect(0,HD+i*RH,LX-4,RH-1);if(!b){g.fillStyle="#333";g.fillText(SO[p%12],8,HD+i*RH+RH/2+4)}}
  for(const n of s.lead)if(n.s>=o&&n.s<o+64){const x=LX+(n.s-o)*cw+1,y=HD+R.indexOf(n.p)*RH+1,W=Math.max(5,n.l*cw-2),bad=C&&ui.look&&!st.solo&&C.some((ch,b)=>clashBar(n,b,ch));g.fillStyle=T_.lead.c;g.beginPath();g.roundRect(x,y,W,RH-3,4);g.fill();if(bad){g.strokeStyle="#ff5c6c";g.lineWidth=3;g.stroke()}}
  const p=ui.aud?-1:locPos();if(p>=o&&p<o+64){g.fillStyle="#fff";g.fillRect(LX+(p-o)*cw,0,2,H)}},"鋼琴捲簾，旋律"),at=e=>{const r=c.getBoundingClientRect(),cw=(r.width-LX)/64,f=(e.clientX-r.left-LX)/cw+ui.page*64;return{s:Math.floor(f),f,i:Math.floor((e.clientY-r.top-HD)/RH),key:e.clientX-r.left<LX}};c.style.cursor="crosshair";
 if(!st.bars)painters.push(()=>{const p=ui.aud?-1:locPos();if(p>=0&&!drag&&!cdr&&performance.now()-ui.touch>6000){const q=Math.floor(p/64)%(songBars(s)/4);if(q!==ui.page){ui.page=q;setTimeout(draw)}}});
 c.onpointerdown=e=>{const a=at(e),p=R[a.i];if(p==null)return;if(a.key)return ping("lead",p);if(a.f>=(ui.page+1)*64)return;ui.touch=performance.now();c.setPointerCapture(e.pointerId);snap();const n=s.lead.find(n=>n.p===p&&a.f>=n.s&&a.f<n.s+n.l&&n.s>>6===ui.page);
  if(n)drag={n,mode:a.f>n.s+n.l-Math.min(1,n.l*.3)?"len":"move",ds:a.s-n.s,old:true};else{const q=ui.len===1?a.s:a.s-a.s%2,x={s:q,l:Math.min(ui.len,(ui.page+1)*64-q),p,v:q%8?.82:.95};s.lead=s.lead.filter(m=>!(m.s===q));s.lead.push(x);drag={n:x,mode:"len",x0:e.clientX}}if(!run||!drag.old)ping("lead",p);live()};
 c.onpointermove=e=>{if(!drag)return;const a=at(e),n=drag.n,hi=(ui.page+1)*64;if(drag.mode==="len"){if(drag.x0!=null&&Math.abs(e.clientX-drag.x0)<6)return;const l=clamp(Math.ceil(a.f-n.s),1,hi-n.s);if(l!==n.l){n.l=l;drag.mv=true}}else{const p=R[clamp(a.i,0,N-1)],x=clamp(a.s-drag.ds,ui.page*64,hi-n.l);if(p!==n.p||x!==n.s){if(p!==n.p)ping("lead",p);n.p=p;n.s=x;drag.mv=true}}};
 c.onpointerup=c.onpointercancel=()=>{if(!drag)return;ui.touch=performance.now();if(drag.old&&!drag.mv)s.lead.splice(s.lead.indexOf(drag.n),1);if(!drag.old)E().notes=(E().notes||0)+1;
  /* 一次只有一個音：前一個音太長就剪到下一個音開始的地方 */
  s.lead.sort((a,b)=>a.s-b.s);s.lead=s.lead.filter((n,i,A)=>n===drag.n||n.s!==drag.n.s);s.lead.forEach((n,i,A)=>{if(A[i+1]&&n.s+n.l>A[i+1].s)n.l=A[i+1].s-n.s});drag=null;done(false)};return c}

// ---- 和弦積木：拖進格子，或先點積木再點格子 ----
let cdr=null;
function slots(){const s=song(),o=ui.page*4,b=[0,1,2,3].map(i=>{const c=s.ch[o+i];return h("button",{className:"slot"+(c?" set":""),c:c?CHD[c].c:null,"data-b":o+i,"aria-label":`第 ${o+i+1} 小節：${c||"空的"}`,onkeydown:e=>{if(["Delete","Backspace"].includes(e.key)&&c)edit(x=>x.ch[o+i]=null)},onclick:()=>{if(ui.hold)put(o+i,ui.hold);else if(c)strum(c);else toast("把下面的積木拖進來")}},c?[h("b",{},c),h("span",{className:"x",title:"拿掉","aria-hidden":"true",onclick:e=>{e.stopPropagation();edit(x=>x.ch[o+i]=null)}},"×")]:"拖到這裡")});
 painters.push(()=>{const p=locPos();b.forEach((x,i)=>x.classList.toggle("now",p>=0&&Math.floor(p/16)===o+i))});return h("div",{className:"slots"},b)}
function put(b,k){ui.touch=performance.now();const old=song().ch[b];if(old&&old!==k)E().swap=(E().swap||0)+1;edit(x=>x.ch[b]=k);if(!run)strum(k)}
function chip(k,c){const e=h("button",{className:"chip"+(ui.hold===k?" on":""),c:c.c,"aria-pressed":ui.hold===k,"aria-label":`${k} 和弦`,onclick:()=>{if(cdr&&cdr.mv)return;ui.hold=ui.hold===k?null:k;strum(k);draw()}},k);
 e.onpointerdown=v=>{if(v.button)return;cdr={k,x:v.clientX,y:v.clientY,id:v.pointerId,mv:false}};return e}
addEventListener("pointermove",e=>{if(!cdr||e.pointerId!==cdr.id)return;if(!cdr.mv&&Math.hypot(e.clientX-cdr.x,e.clientY-cdr.y)>7){cdr.mv=true;cdr.g=h("div",{className:"chip ghost",c:CHD[cdr.k].c},cdr.k);document.body.append(cdr.g);strum(cdr.k)}if(cdr.mv){cdr.g.style.transform=`translate(${e.clientX-36}px,${e.clientY-24}px)`;const t=document.elementFromPoint(e.clientX,e.clientY)?.closest(".slot");document.querySelectorAll(".slot").forEach(x=>x.classList.toggle("over",x===t))}});
const drop=e=>{const d=cdr;if(!d||e.pointerId!==d.id)return;if(d.mv){d.g.remove();const t=document.elementFromPoint(e.clientX,e.clientY)?.closest(".slot");ui.hold=null;if(t&&e.type==="pointerup")put(+t.dataset.b,d.k);else draw()}setTimeout(()=>{if(cdr===d)cdr=null})};addEventListener("pointerup",drop);addEventListener("pointercancel",drop);

// ---- 合成器 ----
const WN={sine:"正弦波",tri:"三角波",saw:"鋸齒波",sqr:"方波"},sec1=t=>t<1?Math.round(t*1000)+" ms":t.toFixed(1)+" s",fHz=f=>f<1000?Math.round(f)+" Hz":(f/1000).toFixed(1)+" kHz";
const KN={cut:["截止頻率 Cutoff",v=>fHz(cutHz(v))],res:["共振 Resonance"],fe:["包絡帶動濾波器"],A:["A 起音",v=>sec1(atk(v))],D:["D 衰減",v=>sec1(dec(v))],S:["S 延續"],R:["R 釋放",v=>sec1(rel(v))],lr:["速度 Rate",v=>lfoHz(v).toFixed(1)+" Hz"],ld:["深度 Depth"],det:["加厚 Detune"]};
function synthPanel(P,on,t,quiz){const kn=(...ks)=>ks.filter(k=>on.includes(k)).map(k=>knob(KN[k][0],()=>P[k],v=>{P[k]=v;synEv(k,P);live();check()},KN[k][1])),setW=(k,v)=>{snap();P[k]=v;if(k==="w"){const e=E();e.waves=[...new Set([...(e.waves||[]),v])]}synEv(k,P);done(true);if(!run&&!quiz)play()},has=(...k)=>k.some(x=>on.includes(x));
 const box=(n,...k)=>h("div",{className:"sec"},h("h3",{},n),...k);return h("div",{className:"syn"},
 has("w","det")?box("振盪器 Oscillator",h("div",{className:"row"},on.includes("w")?pick(Object.entries(WN),P.w,v=>setW("w",v)):null),h("div",{className:"knobs",style:"margin-top:8px"},kn("det"))):null,
 has("cut","res")?box("濾波器 Filter",h("div",{className:"knobs"},kn("cut","res"))):null,
 has("A","D","S","R","fe")?box("音量包絡 Envelope",cv(84,(g,w,H)=>envPic(g,w,H,P),"音量包絡形狀"),h("div",{className:"knobs",style:"margin-top:8px"},kn("A","D","S","R","fe"))):null,
 has("lt","lr","ld")?box("LFO",h("div",{className:"row"},pick([["pitch","晃音高"],["filter","晃濾波器"]],P.lt,v=>setW("lt",v))),h("div",{className:"knobs",style:"margin-top:8px"},kn("lr","ld"))):null,
 box("波形",cv(100,scope,"即時波形")),box("頻譜　左邊低音，右邊高音",cv(100,(g,w,H)=>spectrum(g,w,H,!quiz&&on.includes("cut")?P:null),"即時頻譜")))}
function synEv(k,P){const e=E();if(k==="cut"){if(P.cut<.35)e.cutlo=true;if(P.cut>.7)e.cuthi=true;if(P.res>.45)e.sweep=(e.sweep||0)+1}if(["A","D","S","R"].includes(k)){if(P.A<.12&&P.S<.15&&P.D<.62)e.pluck=true;if(P.A>.38)e.slow=true}if(["ld","lr","lt"].includes(k)&&P.ld>.1){e[P.lt==="pitch"?"lp":"lf"]=true;if(P.lr<.4)e.lslow=true;if(P.lr>.7)e.lfast=true}}
// ---- 混音 ----
let abG=1;
function mixView(){const s=song();
 const rng=(k,f,n,a,b,d,fmt)=>{const o=h("output",{},fmt(s.mix[k][f]));return h("label",{},n,h("input",{type:"range",min:a,max:b,step:d,value:s.mix[k][f],"aria-label":T_[k].n+n,onpointerdown:snap,oninput:e=>{let v=+e.target.value;if(f==="pan"&&Math.abs(v)<.06)v=0;s.mix[k][f]=v;o.textContent=fmt(v);if(ui.ab==="before"){ui.ab="after";if(run)run.rig.out.gain.setTargetAtTime(.8,ENG.ac.currentTime,.02);draw()}live();check()}}),o)},db=v=>(v>0?"+":"")+(+v).toFixed(0)+" dB";
 const ms=k=>[["m","靜音"],["s","單獨聽"]].map(([a,t])=>h("button",{className:"ms"+(s.mix[k][a]?" on":""),title:t,"aria-label":T_[k].n+t,"aria-pressed":s.mix[k][a],onclick:()=>{s.mix[k][a]=!s.mix[k][a];done(true)}},a.toUpperCase()));
 const strips=h("div",{className:"mix"},TRK.map(t=>{const bar=h("i");painters.push(()=>{const a=run&&run.rig.an[t.id];if(!a){bar.style.width=0;return}const d=new Float32Array(1024);a.getFloatTimeDomainData(d);let p=0;for(const v of d)p=Math.max(p,Math.abs(v));bar.style.width=clamp((20*Math.log10(p+1e-5)+48)/48,0,1)*100+"%"});
  return h("div",{className:"st",c:t.c},h("div",{className:"row"},h("h3",{},t.n),...ms(t.id)),h("div",{className:"mt"},bar),rng(t.id,"v","音量",0,1,.01,v=>Math.round(v*100)),rng(t.id,"pan","左右",-1,1,.02,v=>Math.abs(v)<.01?"中間":(v<0?"左":"右")+Math.round(Math.abs(v)*100)),rng(t.id,"rev","殘響",0,1,.01,v=>Math.round(v*100)),rng(t.id,"hi","高頻",-15,15,1,db),rng(t.id,"lo","低頻",-15,15,1,db))}));
 const ab=async v=>{E().ab=true;if(v==="before"){const q=isF()?cur(true):{s,mode:"arr"},o=isF()?{from:0,bars:Math.min(8,barsOf(q))}:{from:8,bars:4},[A,B]=await Promise.all([render({...q,mix:s.mix},o),render({...q,mix:flat()},o)]);abG=clamp(rms(A)/(rms(B)||1),.25,4)}ui.ab=v;live();if(run)run.rig.out.gain.setTargetAtTime(v==="before"?.8*abG:.8,ENG.ac.currentTime,.02);else play();draw();check()};
 return[h("div",{className:"row top"},pick([["before","調整前"],["after","調整後"]],ui.ab,ab),h("button",{onclick:()=>edit(x=>{const m=newMix();for(const k in m)m[k].m=x.mix[k].m;x.mix=m})},"全部重來")),strips,h("div",{className:"sec"},h("h3",{},"頻譜　左邊低音，右邊高音"),cv(130,(g,w,H)=>spectrum(g,w,H),"即時頻譜"))]}

function draw(){painters=[];const a=document.activeElement,l=a&&$("ws").contains(a)&&a.getAttribute("aria-label");$("ws").replaceChildren(...VIEW[step().view]().filter(Boolean));if(l){const e=[...$("ws").querySelectorAll("[aria-label]")].find(x=>x.getAttribute("aria-label")===l);if(e)e.focus({preventScroll:true})}}
function save(b,n){const u=URL.createObjectURL(b instanceof Blob?b:new Blob([b])),a=h("a",{href:u,download:n.replace(/[\/\\:*?"<>|]/g,"_")});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),20000)}
const fname=()=>{const st=step();return`${song().name}_${st.L}-${STEPS.filter(s=>s.L===st.L).indexOf(st)+1}_${st.n.replace("：","_")}${isF()?"_"+(S.free.all?"全部":sec().sn):""}`},dl=()=>{const q=cur(true);if(step().view==="mix")q.mix=song().mix;let any=false;for(let g=0;g<barsOf(q)*16&&!any;g++)any=eventsAt(q,g).length>0;if(!any)toast("還沒有聲音可以下載，先放一點音樂");if(any&&barsOf(q)*240/q.s.bpm>900){toast("超過 15 分鐘，請改成一段一段下載");return null}return any?q:null};
$("dlw").onclick=async e=>{const q=dl();if(!q)return;const b=e.target;b.disabled=true;toast("正在做音樂檔…");try{save(new Blob([wav(await render(q))],{type:"audio/wav"}),fname()+".wav");toast("WAV 下載好了")}catch(x){console.error(x);toast("沒有做成功，請再按一次")}b.disabled=false};
$("dlm").onclick=()=>{const q=dl();if(q){save(new Blob([midi(q)],{type:"audio/midi"}),fname()+".mid");toast("MIDI 下載好了")}};
$("save").onclick=()=>save(new Blob([JSON.stringify(S)],{type:"application/json"}),`${S.song.name}.songlab`);$("open").onclick=()=>$("file").click();
$("file").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;try{const x=JSON.parse(await f.text());if(x.v!==2||!x.song||!STEPS.some(s=>s.id===x.step))throw 0;halt();S=x;undoS=[];$("undo").disabled=true;start();toast("打開了："+S.song.name)}catch(_){toast("這個檔案打不開，請選 .songlab 檔")}};
$("play").onclick=()=>run?halt():play(["roll","chord"].includes(step().view)||isF()&&!S.free.all&&["mel","chord"].includes(ui.tab)?ui.page*64:0);$("undo").onclick=undo;$("undo").disabled=true;$("bpm").onpointerdown=snap;$("bpm").oninput=e=>{song().bpm=+e.target.value;head();done(false)};
const typing=e=>e.target.matches("input[type=text],select");
addEventListener("keydown",e=>{if(typing(e)||$("gate").open)return;if(tOn)return staffKey(e);if(e.code==="Space"){e.preventDefault();if(!e.repeat)$("play").click();return}if((e.metaKey||e.ctrlKey)&&e.key==="z"){e.preventDefault();undo();return}if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;const i=KB.indexOf(e.key.toLowerCase());if(i>=0&&document.querySelector(".keys"))keyOn(kbase+i,kTrk)});
addEventListener("keyup",e=>{if(e.code==="Space"&&!typing(e))e.preventDefault();const i=KB.indexOf(e.key.toLowerCase());if(i>=0)keyOff(kbase+i)});addEventListener("blur",()=>Object.keys(held).forEach(p=>keyOff(+p)));
(function loop(){for(const f of painters)f();const p=posNow();$("pos").textContent=p<0?"1.1":`${Math.floor(p/16)+1}.${Math.floor(p%16/4)+1}`;requestAnimationFrame(loop)})();
/* 開頁面：上次那一步如果被鎖起來，就到最後一個打開的步驟 */
function start(){if(!isOpen(step().L)){const o=STEPS.filter(s=>isOpen(s.L));if(!o.length){task();head();nav();return askCode(STEPS[0])}S.step=o.at(-1).id}go(S.step)}
/* 網址加 #staff 直接開五線譜（教師頁的連結），不用密碼；回到課程時才檢查 */
$("stf").onclick=()=>{if(!tOn)return showStaff(true);showStaff(false);if(location.hash==="#staff"){history.replaceState(null,"",location.pathname);start()}};
if(VW)viewStart();else{if(location.hash==="#staff")showStaff(true);else start();syncStart()}
