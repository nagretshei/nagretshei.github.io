"use strict";
/* 鋼琴捲簾／鼓格：打開一塊積木，改裡面的音符 */
let roll=null;
const NOTE=["C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B"];
const DEF={bass:["pizz",33,57],harm:["pno",48,79],pulse:["hrp",52,84],lead:["fl",60,86]};
const VOICES={bass:["pizz","str","acid","tri","brsL"],harm:["str","pno","choir","pad","hn","gtr"],pulse:["hrp","pizz","glk","spic","pluck","sqr"],lead:["fl","str","pno","glk","tpt","hrp","sqr","saw","gtrL"]};
const ZH={acid:"合成低音",str:"弦樂",pizz:"撥弦",tri:"8-bit 低音",brsL:"低音銅管",pno:"鋼琴",choir:"合唱",pad:"合成器",gtr:"破音吉他",pluck:"合成撥奏",spic:"弦樂短弓",sqr:"8-bit",hrp:"豎琴",glk:"鐘琴",saw:"合成主奏",tpt:"小號",fl:"長笛",gtrL:"電吉他",brsS:"銅管短音",hn:"法國號",trm:"弦樂顫音",timp:"定音鼓",sub:"超低音"};
const nearChord=(p,ch)=>{for(let d=0;d<5;d++){if(inChord(p-d,ch))return p-d;if(inChord(p+d,ch))return p+d}return p};
/* clip＝要改的積木（沒有就是新寫一塊）；q＝所在段落 */
function openRoll(clip,q,trk){halt();const l=clip&&getLoop(clip.loop),t=clip?clip.t:trk,kit=t==="drum",prog=q.prog,ns=l?clone(render(l,prog)):[];
 let rows;if(kit){const u=[...new Set(ns.map(n=>n.p))];rows=[...new Set([...u,"kick","snare","hat","ohat","clap","shk","tick","taiko"])].slice(0,10);const o=Object.keys(KIT);rows.sort((a,b)=>o.indexOf(b)-o.indexOf(a))}
 else{let[,lo,hi]=DEF[t];if(ns.length){const a=ns.map(n=>n.p),mn=Math.min(...a),mx=Math.max(...a),c=(mn+mx)/2;lo=Math.min(mn-2,Math.round(c-12));hi=Math.max(mx+2,lo+24)}rows=[];for(let p=hi;p>=lo;p--)rows.push(p)}
 const R=roll={clip,q,src:l,t,kit,ns,prog,orig:JSON.stringify(ns),ins:l?l.ins:kit?null:DEF[t][0],rows,len:t==="lead"?4:t==="harm"?16:2,page:0,bpv:innerWidth>=1000?4:2,pos:-1,drag:null,band:true};
 D.ev.opened=true;const bar=el("div","row"),cv=el("canvas","rcv");
 const pb=btn("pri","播放",()=>{if(run){halt();return}const others=()=>R.band?q.clips.filter(k=>k!==R.clip&&k.t!==R.t).map(k=>({...k,c:0,n:LONG})):[],bars=4*4*60/q.bpm;
  go({kind:"roll",doc:()=>({dur:bars,cues:[{t:0,bpm:q.bpm,prog,clips:[...others(),{t:R.t,loop:"__roll",c:0,n:LONG}]}],fx:[],mix:newMix()}),from:0,to:bars,loop:true});pb.textContent="停止"});R.pb=pb;
 const bb=btn("","跟伴奏一起聽",()=>{R.band=!R.band;bb.setAttribute("aria-pressed",R.band)});bb.setAttribute("aria-pressed",true);bar.append(pb,bb);
 if(!kit){const g=el("div","seg");for(const[n,h]of[[1,"1/16"],[2,"1/8"],[4,"1/4"],[8,"1/2"],[16,"1/1"]]){const b=btn("",h,()=>{R.len=n;[...g.children].forEach(x=>x.setAttribute("aria-pressed",x===b))},`音符長度 ${h}`);b.setAttribute("aria-pressed",R.len===n);g.append(b)}bar.append(g);const v=el("select");v.setAttribute("aria-label","音色");for(const k of new Set([R.ins,...VOICES[t]])){const o=el("option","",ZH[k]||k);o.value=k;v.append(o)}v.value=R.ins;v.onchange=()=>{R.ins=v.value;one(R.rows[Math.floor(R.rows.length/2)])};bar.append(v)}
 if(R.bpv<4){const pg=el("div","seg");for(let i=0;i<2;i++){const b=btn("",i?"3–4 小節":"1–2 小節",()=>{R.page=i;[...pg.children].forEach(x=>x.setAttribute("aria-pressed",x===b));rdraw()});b.setAttribute("aria-pressed",!i);pg.append(b)}bar.append(pg)}
 bar.append(btn("","重複第 1 小節",()=>{const a=R.ns.filter(n=>n.s<16).map(n=>({...n,l:Math.min(n.l,16-n.s)}));R.ns=[0,1,2,3].flatMap(b=>a.map(n=>{const m={...n,s:n.s+b*16};if(!kit&&b&&n.l>=4)m.p=nearChord(n.p,PROGS[prog].ch[b]);return m}));touch()},"把第 1 小節複製到後面三小節，長音會配合和弦"),btn("","清空",()=>{R.ns=[];touch()}));
 const row=el("div","row"),name=el("input");name.type="text";name.maxLength=10;name.value=l?(S.custom[l.id]?l.n:l.id==="m1"?"我的主題":l.n.slice(0,7)+"（改）"):"自己的"+TR[t].n;name.setAttribute("aria-label","名稱");R.name0=name.value.trim();row.append(el("span","mu","名稱"),name,btn("","取消",()=>dlg.close()));
 const uses=clip?D.cues.reduce((a,x)=>a+x.clips.filter(k=>k.loop===clip.loop).length,0):0;
 if(uses>1)row.append(btn("pri","只改這一段"+(t==="lead"?"（變奏）":""),()=>saveRoll(name.value,true),"其他段落保持原樣"),btn("",`${uses} 段一起改`,()=>saveRoll(name.value),"用到同一塊積木的段落都會更新"));else row.append(btn("pri","完成",()=>saveRoll(name.value)));
 dialog(l?"打開積木："+l.n:"自己寫"+TR[t].n,[el("p","mu",kit?"點格子加一下，再點一次拿掉；按住滑過去可以連續加。":"點空格加音符，點音符拿掉，拖曳可以移動，拉右邊可以變長。較亮的橫排是和弦音。"),bar,cv,row],null,"roll");R.cv=cv;bindRoll(cv);touch()}
function touch(){if(roll){roll.live={id:"__roll",notes:roll.ns.map(n=>({...n})),ins:roll.ins,kit:roll.kit,prog:roll.prog};rdraw()}}
function one(p){const c=audio();if(!ENG.ready||run)return;const r=one.r||(one.r=makeRig(c,newMix()));if(roll.kit)hit(r,c.currentTime+.01,p,1);else note(r,c.currentTime+.01,roll.t,roll.ins,p,.35,1)}
function rgeo(){const r=roll,W=r.cv.clientWidth,H=r.cv.clientHeight,kw=r.kit?64:44;return{W,H,kw,sw:(W-kw)/(r.bpv*16),rh:H/r.rows.length,s0:r.page*r.bpv*16}}
function rdraw(){const R=roll;if(!R||!R.cv)return;const dpr=Math.min(2,devicePixelRatio||1),h=Math.round(R.kit?Math.min(innerHeight*.5,R.rows.length*36):Math.min(innerHeight*.56,R.rows.length*16));R.cv.style.height=h+"px";const{W,H,kw,sw,rh,s0}=rgeo(),g=R.cv.getContext("2d"),c=TR[R.t].c;R.cv.width=W*dpr;R.cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle="#121315";g.fillRect(0,0,W,H);g.textBaseline="middle";g.font=`${R.kit?12:Math.min(11,rh*.8)}px system-ui`;
 R.rows.forEach((p,i)=>{const y=i*rh;for(let b=0;b<R.bpv;b++){const ch=PROGS[R.prog].ch[b+R.page*R.bpv],x=kw+b*16*sw;g.fillStyle=R.kit?(i%2?"#1f2126":"#1a1b1f"):inChord(p,ch)?"#3b3a34":inScale(p,ch)?"#212328":"#151619";g.fillRect(x,y,16*sw,rh)}
  if(R.kit){g.fillStyle="#f2f0ea";g.fillText(KIT[p][0],6,y+rh/2)}else{const bl=[1,3,6,8,10].includes(p%12);g.fillStyle=bl?"#26282e":"#e9e7e0";g.fillRect(0,y,kw-2,rh-.7);g.fillStyle=bl?"#a9abb3":"#26282e";if(rh>9||p%12===0)g.fillText(NOTE[p%12]+(p%12===0?p/12-1:""),6,y+rh/2)}g.fillStyle="#ffffff0c";g.fillRect(kw,y,W,1)});
 for(let i=0;i<=R.bpv*16;i++){g.fillStyle=i%16===0?"#ffffff80":i%4===0?"#ffffff30":"#ffffff10";g.fillRect(kw+i*sw,0,1,H)}
 if(!R.kit)for(let b=0;b<R.bpv;b++){g.fillStyle="#ffffffb0";g.font="700 12px system-ui";g.fillText(PROGS[R.prog].ch[b+R.page*R.bpv].replace("b","♭"),kw+b*16*sw+5,9)}
 for(const n of R.ns){const i=R.rows.indexOf(n.p),x=kw+(n.s-s0)*sw;if(i<0||n.s+n.l<=s0||n.s>=s0+R.bpv*16)continue;const now=R.pos>=n.s&&R.pos<n.s+Math.max(n.l,2),w=Math.max(4,n.l*sw-1.5);g.fillStyle=now?"#fff":c;g.globalAlpha=(n.v||1)<.7?.6:1;g.fillRect(Math.max(kw,x+.5),i*rh+1,x<kw?w-(kw-x):w,rh-2);g.globalAlpha=1}
 if(R.pos>=s0&&R.pos<s0+R.bpv*16){g.fillStyle="#fff";g.fillRect(kw+(R.pos-s0)*sw,0,2,H)}}
function bindRoll(cv){const at=e=>{const q=cv.getBoundingClientRect(),G=rgeo(),x=e.clientX-q.left,y=e.clientY-q.top;return{key:x<G.kw,f:(x-G.kw)/G.sw+G.s0,s:clamp(Math.floor((x-G.kw)/G.sw)+G.s0,G.s0,G.s0+roll.bpv*16-1),p:roll.rows[clamp(Math.floor(y/G.rh),0,roll.rows.length-1)]}};
 cv.onpointerdown=e=>{if(e.button||roll.drag)return;e.preventDefault();const a=at(e),R=roll;if(a.key)return one(a.p);try{cv.setPointerCapture(e.pointerId)}catch(_){}const n=[...R.ns].reverse().find(n=>n.p===a.p&&n.s<=a.s&&a.s<n.s+n.l);
  if(R.kit){if(n)R.ns=R.ns.filter(x=>x!==n);else{R.ns.push({s:a.s,l:1,p:a.p,v:1});one(a.p)}R.drag={id:e.pointerId,paint:!n,p:a.p}}
  else if(n){R.drag={id:e.pointerId,n,edge:n.l>1&&a.f>n.s+n.l-Math.min(1,n.l*.3),ds:a.s-n.s,moved:false}}
  else{const m={s:a.s,l:Math.min(R.len,64-a.s),p:a.p,v:1};R.ns.push(m);one(a.p);R.drag={id:e.pointerId,n:m,fresh:true,moved:true,s0:a.s}}touch()};
 cv.onpointermove=e=>{const d=roll&&roll.drag;if(!d||e.pointerId!==d.id)return;const a=at(e),R=roll;
  if(R.kit){const n=R.ns.find(n=>n.p===d.p&&n.s===a.s);if(d.paint&&!n)R.ns.push({s:a.s,l:1,p:d.p,v:1});else if(!d.paint&&n)R.ns=R.ns.filter(x=>x!==n);else return}
  else if(d.edge){const l=clamp(a.s-d.n.s+1,1,64-d.n.s);if(l===d.n.l)return;d.moved=true;d.n.l=l}
  else if(d.fresh){const l=a.s-d.s0+1;if(l<=R.len||l===d.n.l){if(a.p===d.n.p)return;d.n.p=a.p;one(a.p)}else d.n.l=clamp(l,1,64-d.n.s)}
  else{const s=clamp(a.s-d.ds,0,64-d.n.l);if(s===d.n.s&&a.p===d.n.p)return;d.moved=true;if(a.p!==d.n.p)one(a.p);d.n.s=s;d.n.p=a.p}touch()};
 const up=e=>{const d=roll&&roll.drag;if(!d||e.pointerId!==d.id)return;roll.drag=null;if(d.n){if(!d.moved&&!d.edge&&e.type==="pointerup")roll.ns=roll.ns.filter(x=>x!==d.n);else roll.ns=roll.ns.filter(x=>x===d.n||x.p!==d.n.p||x.s+x.l<=d.n.s||x.s>=d.n.s+d.n.l)}touch()};cv.onpointerup=up;cv.onpointercancel=up}
const newLoop=o=>{const id="u"+S.uid++;S.custom[id]={id,custom:true,...o};return id};
/* alone＝只改這一段，其他用到同一塊的段落不動 */
function saveRoll(name,alone){const R=roll;if(!R.ns.length)return toast("先放幾個音符");R.ns.sort((a,b)=>a.s-b.s);const key=n=>`${n.s},${n.l},${n.p}`,old=new Set(JSON.parse(R.orig).map(key)),nw=new Set(R.ns.map(key)),diff=Math.max([...nw].filter(k=>!old.has(k)).length,[...old].filter(k=>!nw.has(k)).length);
 if(R.src&&!diff&&R.ins===R.src.ins&&name.trim()===R.src.n){dlg.close();return}
 snap();const l=R.src,id=newLoop({t:R.t,n:(alone&&l&&name.trim()===R.name0?(l.id==="m1"?"主題":l.n).split("・")[0]+"・變奏":name.trim())||"自己的積木",notes:R.ns,kit:R.kit||undefined,ins:R.ins||undefined,prog:R.prog,root:l?rootOf(l):undefined,vari:l?l.vari||alone&&R.t==="lead"||undefined:undefined});if(l)D.ev.edited=(D.ev.edited||0)+diff;
 if(R.clip){const from=R.clip.loop;let n=0;for(const q of D.cues)for(const k of q.clips)if(k===R.clip||!alone&&k.loop===from){k.loop=id;n++}if(l&&l.custom&&!alone&&S.custom[from])S.custom[from].hide=true;toast(alone?"只改了這一段，其他段落保持原樣":n>1?`${n} 段一起更新了`:"已更新")}else putClip(R.q,id,0,LONG);
 dlg.close();lib=id;changed();draw()}
/* 變奏：只改一件事，讓人還認得出來 */
const VARI={high:["高八度","更輕、更亮"],low:["低八度","更沉、更暗"],slow:["放慢一倍","回想、失落"],head:["只留開頭","像是話沒說完"]};
function vary(l,kind,prog){const ns=clone(render(l,prog));
 if(kind==="high"||kind==="low")return ns.map(n=>({...n,p:n.p+(kind==="high"?12:-12)}));
 if(kind==="slow")return ns.filter(n=>n.s<32).map(n=>({...n,s:n.s*2,l:Math.min(64-n.s*2,n.l*2),p:n.p}));
 return ns.filter(n=>n.s%32<8)}
