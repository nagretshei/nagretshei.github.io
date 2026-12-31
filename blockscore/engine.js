"use strict";
/* 聲音引擎：即時播放、WAV、MIDI 都走同一個 fire()，所以聽到的和下載的一樣 */
const hz=m=>440*2**((m-69)/12);
const ENG={buf:{},ready:false,ac:null,rig:null};
// ---- 取樣解碼（用離線 context，不必等使用者按畫面） ----
ENG.load=(async()=>{const O=window.OfflineAudioContext||window.webkitOfflineAudioContext,c=new O(1,1,44100),raw=window.SAMPLES||{};
 const dec=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new Promise((y,n)=>{const p=c.decodeAudioData(u.buffer,y,n);if(p&&p.catch)p.catch(n)})};
 const pack=async(k,b)=>{try{const buf=await dec(b),d=buf.getChannelData(0);let i=0;while(i<d.length&&Math.abs(d[i])<.02)i++;return{buf,on:Math.max(0,i/44100-.003)}}catch(e){console.warn("取樣讀取失敗",k);return null}};
 const jobs=[];for(const k in raw){if(typeof raw[k]==="string")jobs.push(pack(k,raw[k]).then(x=>{if(x)ENG.buf[k]=x}));else{ENG.buf[k]=[];for(const[m,b]of raw[k])jobs.push(pack(k,b).then(x=>{if(x)ENG.buf[k].push({m,...x})}))}}
 await Promise.all(jobs);const B=ENG.buf,j=(...a)=>a.flatMap(k=>B[k]||[]);
 B.str=j("vc","vln");B.spic=j("vcs","vls");B.pizz=j("pzl","pzh");B.brsS=j("tbs");B.brsL=j("tbn");B.timp=[["timpA",46.86],["timpB",52.46]].filter(x=>B[x[0]]).map(([k,m])=>({m,...B[k]}));
 if(B.clash){const s=B.clash.buf,n=Math.floor(2.2*44100),r=c.createBuffer(1,n,44100),d=r.getChannelData(0),q=s.getChannelData(0);for(let i=0;i<n;i++)d[i]=q[n-1-i]||0;B.rev={buf:r,on:0}}
 ENG.ready=true})();
const NZ={};function noise(ctx){const k=ctx.sampleRate;if(!NZ[k]){const b=ctx.createBuffer(1,k*2,k),d=b.getChannelData(0);let s=12345;for(let i=0;i<d.length;i++){s=(s*16807)%2147483647;d[i]=s/1073741823.5-1}NZ[k]=b}return NZ[k]}
const IR={};function hall(ctx){const k=ctx.sampleRate;if(!IR[k]){const n=Math.floor(k*2.1),b=ctx.createBuffer(2,n,k);for(let c=0;c<2;c++){const d=b.getChannelData(c);let s=c?7919:104729,lp=0;for(let i=0;i<n;i++){s=(s*16807)%2147483647;const e=Math.pow(1-i/n,3.4),a=.25+.6*(1-i/n);lp+=a*((s/1073741823.5-1)-lp);d[i]=lp*e}}IR[k]=b}return IR[k]}
const SEND={drum:.1,bass:.05,harm:.3,pulse:.16,lead:.28,fx:.3},PAN={drum:0,bass:0,harm:0,pulse:.22,lead:-.08,fx:0};
// ---- 一套完整的混音台 ----
function makeRig(ctx,mix){const out=ctx.createGain(),comp=ctx.createDynamicsCompressor(),lim=ctx.createDynamicsCompressor();out.gain.value=.8;comp.threshold.value=-16;comp.ratio.value=3;comp.attack.value=.008;comp.release.value=.18;lim.threshold.value=-3;lim.ratio.value=20;lim.attack.value=.001;lim.release.value=.08;
 const cv=ctx.createConvolver();cv.buffer=hall(ctx);const wet=ctx.createGain();wet.gain.value=.9;out.connect(comp);cv.connect(wet);wet.connect(comp);comp.connect(lim);const pad=ctx.createGain(),soft=ctx.createWaveShaper(),k=new Float32Array(4097);for(let i=0;i<4097;i++){const x=(i/2048-1)*2,y=Math.abs(x);k[i]=Math.sign(x)*(y<.7?y:.7+.28*Math.tanh((y-.7)/.28))}soft.curve=k;pad.gain.value=.4;lim.connect(pad);pad.connect(soft);soft.connect(ctx.destination);
 const r={ctx,out,lim:soft,cv,tr:{}};for(const t of TRACKS){const g=ctx.createGain(),s=ctx.createGain();s.gain.value=SEND[t.id];let o=g;if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=PAN[t.id];g.connect(p);o=p}o.connect(out);o.connect(s);s.connect(cv);r.tr[t.id]={g}}
 r.setMix=m=>{const solo=TRACKS.some(t=>m[t.id].s);for(const t of TRACKS){const x=m[t.id],v=x.m||solo&&!x.s?0:x.v**1.6*1.4;r.tr[t.id].g.gain.setTargetAtTime(v,ctx.currentTime,.02)}};
 if(mix){r.setMix(mix);const solo=TRACKS.some(t=>mix[t.id].s);for(const t of TRACKS){const x=mix[t.id];r.tr[t.id].g.gain.value=x.m||solo&&!x.s?0:x.v**1.6*1.4}}
 r.kill=()=>{soft.disconnect();const f=ctx.createGain();soft.connect(f);f.connect(ctx.destination);f.gain.setTargetAtTime(0,ctx.currentTime,.03);setTimeout(()=>{f.disconnect();out.disconnect()},300)};return r}
// 吉他音箱、人聲共鳴：每軌共用一組，省電
function amp(r,t){const T=r.tr[t];if(T.amp)return T.amp;const c=r.ctx,i=c.createGain(),w=c.createWaveShaper(),k=new Float32Array(1024);for(let j=0;j<1024;j++){const x=j/511.5-1;k[j]=Math.tanh(x*7)}w.curve=k;const h=c.createBiquadFilter(),l=c.createBiquadFilter(),p=c.createBiquadFilter();h.type="highpass";h.frequency.value=90;l.type="lowpass";l.frequency.value=3600;l.Q.value=.9;p.type="peaking";p.frequency.value=1500;p.gain.value=5;const g=c.createGain();g.gain.value=.15;i.connect(w);w.connect(h);h.connect(p);p.connect(l);l.connect(g);g.connect(T.g);return T.amp=i}
function mouth(r,t){const T=r.tr[t];if(T.mouth)return T.mouth;const c=r.ctx,i=c.createGain();for(const[f,q,a]of[[620,6,1.1],[1050,8,.75],[2650,10,.35],[3300,10,.2]]){const b=c.createBiquadFilter(),g=c.createGain();b.type="bandpass";b.frequency.value=f;b.Q.value=q;g.gain.value=a;i.connect(b);b.connect(g);g.connect(T.g)}const lo=c.createBiquadFilter(),lg=c.createGain();lo.type="lowpass";lo.frequency.value=420;lg.gain.value=.35;i.connect(lo);lo.connect(lg);lg.connect(T.g);return T.mouth=i}
// ---- 發聲元件 ----
function env(ctx,out,t,a,peak,hold,rel){const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.setValueAtTime(peak,Math.max(t+a,t+hold));g.gain.setTargetAtTime(0,Math.max(t+a,t+hold),rel/4);g.connect(out);return g}
function osc(ctx,out,t,end,type,f,det=0){const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.detune.value=det;o.connect(out);o.start(t);o.stop(end);return o}
function smp(ctx,out,t,key,g,rate=1,dur=9,rel=.2,att=0){const b=key.buf?key:ENG.buf[key];if(!b||!b.buf)return;const s=ctx.createBufferSource(),e=ctx.createGain();s.buffer=b.buf;s.playbackRate.value=rate;const len=(b.buf.duration-b.on)/rate;e.gain.setValueAtTime(att?0:g,t);if(att)e.gain.linearRampToValueAtTime(g,t+att);if(dur<len){e.gain.setValueAtTime(g,t+Math.max(att,dur));e.gain.setTargetAtTime(0,t+Math.max(att,dur),rel/4)}s.connect(e);e.connect(out);s.start(t,b.on);s.stop(t+Math.min(len,dur+rel*2)+.02)}
function zone(k,p){let b=null;for(const z of ENG.buf[k]||[])if(!b||Math.abs(z.m-p)<Math.abs(b.m-p))b=z;return b}
const VOL={str:.9,trm:.8,spic:.75,pizz:.95,tpt:.62,hn:.9,brsS:.75,brsL:.95,fl:.9,hrp:.75,glk:.4,pno:.8,timp:1.1};
const REL={str:.5,trm:.5,spic:.3,pizz:.5,tpt:.25,hn:.4,brsS:.2,brsL:.3,fl:.35,hrp:1.2,glk:1.6,pno:.5,timp:.8};
// 各軌目標響度（dB 修正，量過每塊積木再填）：鼓、低音、主旋律約 -19，和聲 -23，律動 -24
const TRIM={bass:{acid:-8,str:-1,tri:-4.5,sub:-2.5,pizz:-2,brsL:4,timp:-1},harm:{str:-6,brsS:1,pad:-2.5,pno:-3.5,trm:-5,hn:-4.5},pulse:{spic:-6,sqr:-1,pluck:.5,glk:3.5,hrp:-4,pizz:-3.5},lead:{tpt:5.5,sqr:3.5,saw:4,str:1.5,fl:3,brsL:2,glk:7}};
function note(r,t,trk,ins,p,dur,v){const ctx=r.ctx,out=r.tr[trk].g,f=hz(p),v0=v;v*=10**(((TRIM[trk]||{})[ins]||0)/20);
 if(VOL[ins]){const z=zone(ins,p);if(!z)return;const ring=["hrp","glk","pizz","timp","spic"].includes(ins);return smp(ctx,out,t,z,VOL[ins]*v,2**((p-z.m)/12),ring?Math.max(dur,.45):dur,REL[ins],["str","trm"].includes(ins)?.05:0)}
 if(ins==="sqr"){const g=env(ctx,out,t,.002,.17*v,dur*.85,.05),o=osc(ctx,g,t,t+dur+.1,"square",f);if(dur>.3){const l=ctx.createOscillator(),a=ctx.createGain();l.frequency.value=6;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(f*.012,t+.3);l.connect(a);a.connect(o.frequency);l.start(t);l.stop(t+dur+.1)}}
 else if(ins==="tri"){const g=env(ctx,out,t,.002,.55*v,dur*.8,.05);osc(ctx,g,t,t+dur+.1,"triangle",f);const h=env(ctx,out,t,.002,.07*v,dur*.6,.05);osc(ctx,h,t,t+dur+.1,"square",f)}
 else if(ins==="acid"){const l=ctx.createBiquadFilter();l.type="lowpass";l.Q.value=5;l.frequency.setValueAtTime(1900*v0+200,t);l.frequency.exponentialRampToValueAtTime(260,t+Math.max(.12,dur*.9));l.connect(out);const g=env(ctx,l,t,.003,.36*v,dur*.85,.06);osc(ctx,g,t,t+dur+.12,"sawtooth",f,-6);osc(ctx,g,t,t+dur+.12,"square",f,6);const s=env(ctx,out,t,.004,.3*v,dur*.85,.06);osc(ctx,s,t,t+dur+.12,"sine",f)}
 else if(ins==="sub"){const g=env(ctx,out,t,.12,.6*v,dur,.5);osc(ctx,g,t,t+dur+.7,"sine",f);const h=env(ctx,out,t,.3,.16*v,dur,.5),l=ctx.createBiquadFilter();l.type="lowpass";l.frequency.value=330;l.connect(h);osc(ctx,l,t,t+dur+.7,"sawtooth",f*2,-9);osc(ctx,l,t,t+dur+.7,"sawtooth",f*2,9)}
 else if(ins==="gtr"||ins==="gtrL"){const a=amp(r,trk),L=ins==="gtrL",g=env(ctx,a,t,.003,(L?.4:.26)*v,dur*(L?.95:.8),.07),o=osc(ctx,g,t,t+dur+.15,"sawtooth",f,-5);osc(ctx,g,t,t+dur+.15,"sawtooth",f,6);if(L){o.frequency.setValueAtTime(f*.94,t);o.frequency.linearRampToValueAtTime(f,t+.06)}}
 else if(ins==="choir"){const m=mouth(r,trk),g=env(ctx,m,t,.22,.2*v,dur,.6);for(const d of[-13,-5,6,14])osc(ctx,g,t,t+dur+.8,"sawtooth",f,d)}
 else if(ins==="pad"){const l=ctx.createBiquadFilter();l.type="lowpass";l.Q.value=2;l.frequency.setValueAtTime(400,t);l.frequency.linearRampToValueAtTime(2200,t+dur*.6);l.frequency.linearRampToValueAtTime(700,t+dur+.4);l.connect(out);const g=env(ctx,l,t,.15,.11*v,dur,.6);for(const d of[-14,0,13])osc(ctx,g,t,t+dur+.8,"sawtooth",f,d)}
 else if(ins==="pluck"){const l=ctx.createBiquadFilter();l.type="lowpass";l.Q.value=4;l.frequency.setValueAtTime(4200,t);l.frequency.exponentialRampToValueAtTime(400,t+.22);l.connect(out);const g=env(ctx,l,t,.002,.2*v,.06,.35);osc(ctx,g,t,t+.5,"sawtooth",f,-8);osc(ctx,g,t,t+.5,"sawtooth",f,8)}
 else if(ins==="saw"){const l=ctx.createBiquadFilter();l.type="lowpass";l.frequency.value=5200;l.connect(out);const g=env(ctx,l,t,.006,.1*v,dur*.92,.16);for(const d of[-18,-7,0,8,17])osc(ctx,g,t,t+dur+.25,"sawtooth",f,d)}}
function hiss(ctx,out,t,type,f,q,g,dec){const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),a=ctx.createGain();s.buffer=noise(ctx);b.type=type;b.frequency.value=f;b.Q.value=q;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0008,t+dec);s.connect(b);b.connect(a);a.connect(out);s.start(t,(t*7.31)%1);s.stop(t+dec+.02);return b}
function thump(ctx,out,t,f0,f1,g,dec,drop=.06){const o=ctx.createOscillator(),a=ctx.createGain();o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+drop);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0008,t+dec);o.connect(a);a.connect(out);o.start(t);o.stop(t+dec+.02)}
function hit(r,t,d,v){const c=r.ctx,o=r.tr.drum.g;v=v>.7?v:v*.7;
 if(d==="kick"){thump(c,o,t,190,48,1*v,.32);hiss(c,o,t,"highpass",2500,.7,.25*v,.015)}
 else if(d==="snare"){hiss(c,o,t,"highpass",1500,.6,.55*v,.17);thump(c,o,t,260,170,.5*v,.13)}
 else if(d==="hat")hiss(c,o,t,"highpass",8200,.8,.22*v,.05);
 else if(d==="ohat")hiss(c,o,t,"highpass",7600,.8,.2*v,.26);
 else if(d==="clap")[0,.011,.023].forEach((x,i)=>hiss(c,o,t+x,"bandpass",1500,1.1,.75*v,i===2?.18:.02));
 else if(d==="crash"){hiss(c,o,t,"highpass",5200,.5,.3*v,1.5);hiss(c,o,t,"bandpass",9000,1,.2*v,.9)}
 else if(d==="ck")thump(c,o,t,340,55,1.1*v,.14,.07);
 else if(d==="cs")hiss(c,o,t,"bandpass",3000,.5,1.1*v,.12);
 else if(d==="ch")hiss(c,o,t,"highpass",9500,2,.4*v,.03);
 else if(d==="shk")hiss(c,o,t,"bandpass",6500,1.3,.28*v,.07);
 else if(d==="tick")thump(c,o,t,1900,1500,.22*v,.05,.02);
 else if(d==="heart"){thump(c,o,t,95,42,1.1*v,.3,.09);hiss(c,o,t,"lowpass",180,.7,.5*v,.12)}
 else{const g={taiko:1,taikoS:.6,bd:.95,tenor:.8,msn:.7,msr:.55,clash:.6}[d];smp(c,o,t,d,g*v)}}
function fxHit(r,t,k,len,v=1){const c=r.ctx,o=r.tr.fx.g,ramp=(type,f0,f1,g0,g1,q=1)=>{const s=c.createBufferSource(),b=c.createBiquadFilter(),a=c.createGain();s.buffer=noise(c);s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+len);a.gain.setValueAtTime(g0,t);a.gain.exponentialRampToValueAtTime(g1,t+len*.97);a.gain.linearRampToValueAtTime(0,t+len);s.connect(b);b.connect(a);a.connect(o);s.start(t);s.stop(t+len)};
 if(k==="riser"){ramp("bandpass",300,7000,.02,.55,1.4);const g=c.createGain();g.gain.setValueAtTime(.005,t);g.gain.exponentialRampToValueAtTime(.16,t+len*.97);g.gain.linearRampToValueAtTime(0,t+len);g.connect(o);for(const d of[-12,12]){const q=osc(c,g,t,t+len,"sawtooth",110,d);q.frequency.exponentialRampToValueAtTime(880,t+len)}
  const n=16;for(let i=0;i<n;i++){const u=1-(1-i/n)**1.0,x=t+len*(1-Math.pow(1-u,1.7));hiss(c,o,x,"highpass",1600,.6,.08+.3*i/n,.09)}}
 else if(k==="impact"){thump(c,o,t,150,30,1.1,1.6,.35);smp(c,o,t,"bd",.9);smp(c,o,t,"gong",.75,.8);smp(c,o,t,"clash",.7);hiss(c,o,t,"lowpass",900,.5,.7,.8)}
 else if(k==="down"){const L=Math.min(len,2.6),g=env(c,o,t,.01,.2,L*.7,L*.4);const q=osc(c,g,t,t+L*1.2,"sawtooth",880);q.frequency.exponentialRampToValueAtTime(45,t+L);const q2=osc(c,g,t,t+L*1.2,"square",660);q2.frequency.exponentialRampToValueAtTime(33,t+L);hiss(c,o,t,"lowpass",2500,.6,.35,L)}
 else if(k==="rev"){const D=2.2,x=len-D;if(ENG.buf.rev)smp(c,o,t+Math.max(0,x),{buf:ENG.buf.rev.buf,on:Math.max(0,-x)},.95);if(len>D)ramp("highpass",9000,4000,.003,.1)}
 else if(k==="laser"){for(let i=0;i<8;i++){const x=t+len*i/8,h=i%4===3?1.5:1,g=env(c,o,x,.002,.3,.12,.1),q=osc(c,g,x,x+.3,"square",2600*h);q.frequency.exponentialRampToValueAtTime(180,x+.2)}}
 else if(k==="wind"){const s=c.createBufferSource(),b=c.createBiquadFilter(),a=c.createGain();s.buffer=noise(c);s.loop=true;b.type="bandpass";b.Q.value=5;a.gain.setValueAtTime(0,t);for(let i=0;i<=8;i++){const x=t+len*i/8;b.frequency.linearRampToValueAtTime(380+420*Math.abs(Math.sin(i*1.9)),x+.01);a.gain.linearRampToValueAtTime(i===8?0:1.1+.8*Math.abs(Math.sin(i*1.3)),x+.01)}s.connect(b);b.connect(a);a.connect(o);s.start(t);s.stop(t+len+.05)}
 else if(k==="braam"){const L=Math.min(len,3.2);for(const p of[33,40,45]){const z=zone("tbn",p);if(z)smp(c,o,t,z,.8,2**((p-z.m)/12),L*.6,.8)}const l=c.createBiquadFilter();l.type="lowpass";l.Q.value=2;l.frequency.setValueAtTime(200,t);l.frequency.linearRampToValueAtTime(1500,t+.25);l.frequency.exponentialRampToValueAtTime(150,t+L);l.connect(o);const g=env(c,l,t,.04,.2,L*.5,L*.6);for(const[f,d]of[[55,-14],[55,12],[82.4,0],[110,8]])osc(c,g,t,t+L*1.3,"sawtooth",f,d);smp(c,o,t,"bd",.8)}
 else if(k==="up")[72,76,79,84,88,91,96].forEach((p,i)=>{const x=t+i*.075,g=env(c,o,x,.002,i===6?.17:.13,i===6?.35:.06,.12);osc(c,g,x,x+(i===6?.8:.25),"square",hz(p))})}

/* ===== 編曲 → 事件 =====  g＝從頭算第幾個十六分音符；1 格＝2 小節＝32 個 */
const CELL=32,stepDur=s=>60/s.bpm/4;
const BY=new WeakMap();const byStep=ns=>{let m=BY.get(ns);if(!m){m=Array.from({length:64},()=>[]);ns.forEach(n=>m[n.s]&&m[n.s].push(n));BY.set(ns,m)}return m};
const audible=(s,t)=>{const m=s.mix[t],solo=TRACKS.some(x=>s.mix[x.id].s);return!m.m&&(!solo||m.s)};
/* roll＝鋼琴捲簾試聽時，某一軌換成正在編輯的音符 */
/* s.segs＝整首歌由好幾個段落接起來：[{c0 從第幾格開始, n 幾格, s 段落}]，速度和混音全曲共用 */
function segAt(s,g){const c=Math.floor(g/CELL);return s.segs.find(q=>q.c0<=c&&c<q.c0+q.n)}
function fire(r,s,g,t,see,roll){if(s.segs){const q=segAt(s,g);if(q)fire(r,{...q.s,bpm:s.bpm,mix:s.mix},g-q.c0*CELL,t,see,roll);return}
 const sd=stepDur(s),c=Math.floor(g/CELL),ph=g%64;
 for(const T of TRACKS){const id=T.id;let ns,ins,kit,end;
  if(roll){if(id===roll.t){ns=roll.notes;ins=roll.ins;kit=roll.kit;end=1e9}else if(!roll.band)continue}
  if(!ns){const k=s.clips.find(x=>x.t===id&&x.c<=c&&c<x.c+x.n);if(!k)continue;const l=getLoop(k.loop);if(!l)continue;
   if(l.fx){if(g===k.c*CELL){fxHit(r,t,l.fx,k.n*CELL*sd);if(see&&audible(s,id))see({t,k:"fx",fx:l.fx,len:k.n*CELL*sd})}continue}
   ns=render(l,s.prog);ins=l.ins;kit=l.kit||!!l.k;end=(k.c+k.n)*CELL-g}
  for(const n of byStep(ns)[ph]){const v=n.v||1;if(kit)hit(r,t,n.p,v);else note(r,t,id,ins,n.p,Math.min(n.l,end)*sd,v);if(see&&audible(s,id))see({t,k:id,p:n.p,v,len:n.l*sd})}}}
let getLoop=id=>LOOP[id];
const songEnd=s=>s.segs?s.segs.reduce((a,q)=>a+q.n,0):s.clips.reduce((a,k)=>Math.max(a,k.c+k.n),0);

/* 每 8 格算一塊再疊起來，很長的歌也不會把平板的記憶體用光 */
async function renderWav(s,prog){await ENG.load;const sr=44100,sd=stepDur(s),cells=songEnd(s),N=Math.ceil(sr*(cells*CELL*sd+3)),L=new Float32Array(N),R=new Float32Array(N),O=window.OfflineAudioContext||window.webkitOfflineAudioContext,K=8;
 const fxTail=c=>{const q=s.segs?segAt(s,c*CELL):{c0:0,s};return q?q.s.clips.filter(k=>k.t==="fx"&&k.c===c-q.c0).reduce((a,k)=>Math.max(a,k.n*CELL*sd),0):0};
 for(let a=0;a<cells;a+=K){const b=Math.min(cells,a+K),len=(b-a)*CELL*sd;let tail=3;for(let c=a;c<b;c++)tail=Math.max(tail,(c-a)*CELL*sd+fxTail(c)-len+3);const ctx=new O(2,Math.ceil(sr*(len+tail)),sr),r=makeRig(ctx,s.mix);for(let g=a*CELL;g<b*CELL;g++)fire(r,s,g,.02+(g-a*CELL)*sd);const buf=await ctx.startRendering(),o=Math.round(a*CELL*sd*sr);
  [L,R].forEach((D,i)=>{const x=buf.getChannelData(i),n=Math.min(x.length,N-o);for(let j=0;j<n;j++)D[o+j]=Math.max(-.98,Math.min(.98,D[o+j]+x[j]))});if(prog)prog(b/cells)}
 return{length:N,sampleRate:sr,duration:N/sr,getChannelData:i=>i?R:L}}
function wavBlob(buf){const n=buf.length,v=new DataView(new ArrayBuffer(44+n*4)),w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));w(0,"RIFF");v.setUint32(4,36+n*4,true);w(8,"WAVEfmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,buf.sampleRate,true);v.setUint32(28,buf.sampleRate*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);w(36,"data");v.setUint32(40,n*4,true);
 const A=buf.getChannelData(0),B=buf.getChannelData(1);let pk=0;for(let i=0;i<n;i++)pk=Math.max(pk,Math.abs(A[i]),Math.abs(B[i]));const g=pk?.89/pk:1;for(let i=0,o=44;i<n;i++,o+=4){v.setInt16(o,A[i]*g*32767,true);v.setInt16(o+2,B[i]*g*32767,true)}return new Blob([v],{type:"audio/wav"})}

/* ===== MIDI 檔：每個音色一軌，Logic / GarageBand / Cubase 都能開 ===== */
const GM={str:48,trm:44,spic:48,pizz:45,tpt:56,hn:60,brsS:61,brsL:57,fl:73,hrp:46,glk:9,pno:0,timp:47,sqr:80,tri:38,acid:38,sub:39,gtr:30,gtrL:30,choir:52,pad:89,pluck:81,saw:81};
const INS_EN={str:"Strings",trm:"Tremolo Strings",spic:"Spiccato Strings",pizz:"Pizzicato",tpt:"Trumpet",hn:"French Horn",brsS:"Brass Stabs",brsL:"Low Brass",fl:"Flute",hrp:"Harp",glk:"Glockenspiel",pno:"Piano",timp:"Timpani",sqr:"8-bit Square",tri:"8-bit Bass",acid:"Synth Bass",sub:"Sub Bass",gtr:"Distortion Guitar",gtrL:"Lead Guitar",choir:"Choir",pad:"Space Pad",pluck:"Synth Arp",saw:"Synth Lead"};
function midiBytes(s){const PPQ=480,TK=PPQ/4,vl=n=>{const o=[n&127];while(n>>=7)o.unshift(n&127|128);return o},str=x=>[...new TextEncoder().encode(x)],u32=n=>[n>>>24&255,n>>>16&255,n>>>8&255,n&255],chunk=(ev)=>{ev.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const d=[];let last=0;for(const[t,,b]of ev){d.push(...vl(t-last),...b);last=t}d.push(0,255,47,0);return[77,84,114,107,...u32(d.length),...d]};
 const us=Math.round(6e7/s.bpm),tempo=[[0,0,[255,3,...vl(10),...str("BlockScore")]],[0,0,[255,81,3,us>>16&255,us>>8&255,us&255]],[0,0,[255,88,4,4,2,24,8]]];const segs=s.segs||[{c0:0,s}];for(const q of segs)for(const m of[...(s.segs?[{c:0,n:q.s.sn}]:[]),...(q.s.marks||[]).filter(m=>!s.segs||m.c<q.n)]){const b=str(m.n);tempo.push([(q.c0+m.c)*CELL*TK,0,[255,6,...vl(b.length),...b]])}
 const groups=new Map();
 for(const q of segs)for(const k of q.s.clips){const l=getLoop(k.loop),o=q.c0*CELL;if(!l||l.fx)continue;const drum=l.kit||!!l.k,key=k.t+(drum?"":l.ins),G=groups.get(key)||{drum,ins:l.ins,t:k.t,ns:[]};groups.set(key,G);const st=byStep(render(l,q.s.prog)),e=(k.c+k.n)*CELL;for(let g=k.c*CELL;g<e;g++)for(const n of st[g%64])G.ns.push([g+o,drum?1:Math.min(n.l,e-g),drum?KIT[n.p][1]:n.p,Math.round(50+60*(n.v||1))])}
 const chunks=[chunk(tempo)];let ch=0;const ord=TRACKS.map(t=>t.id);
 for(const G of[...groups.values()].sort((a,b)=>ord.indexOf(a.t)-ord.indexOf(b.t))){let c=9;if(!G.drum){c=ch%15;if(c>=9)c++;ch++}const nm=str(TR[G.t].en+(G.drum?"":" - "+INS_EN[G.ins])),ev=[[0,0,[255,3,...vl(nm.length),...nm]]];if(!G.drum)ev.push([0,0,[192|c,GM[G.ins]]]);
  const seen=new Set();for(const[g,l,p,v]of G.ns){const q=g+","+p;if(seen.has(q))continue;seen.add(q);ev.push([g*TK,2,[144|c,p,v]],[(g+l)*TK-(l*TK>20?10:1),1,[128|c,p,0]])}chunks.push(chunk(ev))}
 return new Uint8Array([77,84,104,100,0,0,0,6,0,1,chunks.length>>8,chunks.length&255,PPQ>>8,PPQ&255,...chunks.flat()])}
