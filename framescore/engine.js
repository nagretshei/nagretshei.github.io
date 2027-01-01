"use strict";
/* 聲音引擎：即時播放和匯出都走同一個 schedule()，所以聽到的和下載的一樣。
   混音路徑：音樂六軌 → music（對照開關）→ 壓縮 → duck（說話時變小）→ 總輸出；影片原音 → orig → 總輸出 */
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
 const cv=ctx.createConvolver();cv.buffer=hall(ctx);const wet=ctx.createGain();wet.gain.value=.9;const music=ctx.createGain(),duck=ctx.createGain(),orig=ctx.createGain();out.connect(comp);cv.connect(wet);wet.connect(comp);comp.connect(music);music.connect(duck);duck.connect(lim);orig.connect(lim);const pad=ctx.createGain(),soft=ctx.createWaveShaper(),k=new Float32Array(4097);for(let i=0;i<4097;i++){const x=(i/2048-1)*2,y=Math.abs(x);k[i]=Math.sign(x)*(y<.7?y:.7+.28*Math.tanh((y-.7)/.28))}soft.curve=k;pad.gain.value=.4;lim.connect(pad);pad.connect(soft);soft.connect(ctx.destination);
 const r={ctx,out,lim:soft,cv,music,duck,orig,tr:{}};for(const t of TRACKS){const g=ctx.createGain(),s=ctx.createGain();s.gain.value=SEND[t.id];let o=g;if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=PAN[t.id];g.connect(p);o=p}o.connect(out);o.connect(s);s.connect(cv);r.tr[t.id]={g}}
 const lv=(m,id)=>{const x=m[id],solo=Object.values(m).some(q=>q.s);return x.m||solo&&!x.s?0:id==="orig"?x.v**1.6*1.43:x.v**1.6*1.4};
 r.setMix=m=>{for(const t of TRACKS)r.tr[t.id].g.gain.setTargetAtTime(lv(m,t.id),ctx.currentTime,.02);orig.gain.setTargetAtTime(lv(m,"orig"),ctx.currentTime,.02)};
 for(const t of TRACKS)r.tr[t.id].g.gain.value=lv(mix,t.id);orig.gain.value=mix.orig?lv(mix,"orig"):0;
 r.kill=()=>{soft.disconnect();const f=ctx.createGain();soft.connect(f);f.connect(ctx.destination);f.gain.setTargetAtTime(0,ctx.currentTime,.03);setTimeout(()=>{f.disconnect();out.disconnect();music.disconnect();orig.disconnect()},300)};return r}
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
const TRIM={bass:{acid:-8,str:-1,tri:-4.5,sub:-2.5,pizz:-2,brsL:4,timp:-1},harm:{str:-3,brsS:1,pad:-2.5,pno:-3.5,trm:-5,hn:-4.5},pulse:{spic:-6,sqr:-1,pluck:.5,glk:3.5,hrp:-4,pizz:-3.5},lead:{tpt:5.5,sqr:3.5,saw:4,str:1.5,fl:3,brsL:2,glk:7}};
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

/* ===== 點狀音效 ===== */
const RECS={};                                                   // 錄音或匯入的聲音：id → AudioBuffer
const fxLen=k=>k.k==="syn"?k.p.len:k.k==="rec"?(RECS[k.rec]?RECS[k.rec].duration:1):HITS[k.hit].len;
const fxAnchor=k=>k.k==="hit"&&HITS[k.hit].pre?k.t+fxLen(k):k.t;   // 對點的那一刻
function playFx(r0,k,t,cut=0){const c=r0.ctx,G=c.createGain();G.gain.value=(k.v==null?.8:k.v)**1.6*1.43;G.connect(r0.tr.fx.g);const r={...r0,tr:{...r0.tr,fx:{g:G},drum:{g:G}}};
 if(k.k==="rec"){const b=RECS[k.rec];if(b){const s=c.createBufferSource();s.buffer=b;s.connect(G);s.start(t,cut)}return}
 if(cut>.05)return;                                               // 從中間播放時，合成音效不補播
 if(k.k==="syn")return synth(c,G,t,k.p);
 const n=(d,i,p,l,v=1)=>note(r,t+d,"fx",i,p,l,v),h=k.hit;
 if(h==="star")[84,88,91,96,100,103].forEach((p,i)=>n(i*.07,"glk",p,.8,.8));
 else if(h==="chord"){for(const p of[48,55,60,64,67,72])n(0,"str",p,1.7,.5);[60,64,67,72,76,79].forEach((p,i)=>n(i*.03,"hrp",p,1,.8));n(0,"timp",48,.8,.6)}
 else if(h==="bonk"){n(0,"timp",45,.5,.8);n(0,"pizz",48,.3,1);hit(r,t,"taikoS",1);hiss(c,G,t,"lowpass",900,.6,.5,.12)}
 else if(h==="boom")fxHit(r,t,"impact",2);
 else if(h==="boing")synth(c,G,t,{f0:210,f1:640,len:.55,nz:0,wob:.8});
 else if(h==="slide")synth(c,G,t,{f0:1300,f1:190,len:.95,nz:0,wob:.12});
 else if(h==="pluck"){n(0,"pizz",72,.3,1);n(0,"glk",84,.4,.5)}
 else if(h==="rise")fxHit(r,t,"riser",HITS.rise.len,.6);
 else if(h==="swell")fxHit(r,t,"rev",HITS.swell.len)}
function synth(c,out,t,p){const L=p.len,a=Math.min(.012,L*.1),e=c.createGain();e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(1,t+a);e.gain.setValueAtTime(1,t+a);e.gain.exponentialRampToValueAtTime(.0015,t+L);e.connect(out);
 if(p.nz<1){const o=c.createOscillator(),g=c.createGain();g.gain.value=.62*(1-p.nz)**.6*(p.f0<300&&p.f1<300?1.5:1);o.type=p.f0<300&&p.f1<300?"triangle":"sine";o.frequency.setValueAtTime(p.f0,t);o.frequency.exponentialRampToValueAtTime(p.f1,t+L*.9);if(p.wob){const l=c.createOscillator(),d=c.createGain();l.frequency.value=13;d.gain.value=500*p.wob;l.connect(d);d.connect(o.detune);l.start(t);l.stop(t+L+.05)}o.connect(g);g.connect(e);o.start(t);o.stop(t+L+.05)}
 if(p.nz>0){const s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=noise(c);s.loop=true;b.type="bandpass";b.Q.value=.8;b.frequency.setValueAtTime(clampHz(p.f0*3),t);b.frequency.exponentialRampToValueAtTime(clampHz(p.f1*3),t+L*.9);g.gain.value=1.5*p.nz;s.connect(b);b.connect(g);g.connect(e);s.start(t,(t*3.17)%1);s.stop(t+L+.05)}}
const clampHz=f=>Math.max(60,Math.min(14000,f));

/* ===== 整部片 → 聲音 =====
   d＝{dur 秒, cues:[{t 從第幾秒開始, bpm, prog, clips:[{t 軌, loop, c 第幾拍, n 幾拍}]}], fx:[{t 秒}]}
   每一段從自己的開頭重新起拍，所以段落可以切在任何一格畫面。 */
const BEAT=4,LONG=999,sdOf=c=>60/c.bpm/4,cueEnd=(d,i)=>i+1<d.cues.length?d.cues[i+1].t:d.dur;
const BY=new WeakMap(),byStep=ns=>{let m=BY.get(ns);if(!m){m=Array.from({length:64},()=>[]);ns.forEach(n=>m[n.s]&&m[n.s].push(n));BY.set(ns,m)}return m};
let getLoop=id=>LOOP[id];
function step(r,q,g,at,left,chase){const sd=sdOf(q);for(const k of q.clips){const o=k.c*BEAT,e=(k.c+k.n)*BEAT;if(g<o||g>=e)continue;const l=getLoop(k.loop);if(!l)continue;const ns=render(l,q.prog),kit=l.kit||!!l.k,ph=g%64;
  if(chase){if(!kit)for(const n of ns){const past=ph-n.s;if(n.l>=4&&past>0&&past<n.l&&g-past>=o)note(r,at,k.t,l.ins,n.p,Math.min((Math.min(n.l-past,e-g))*sd,left),n.v||1)}continue}
  for(const n of byStep(ns)[ph]){const v=n.v||1;if(kit)hit(r,at,n.p,v);else note(r,at,k.t,l.ins,n.p,Math.min(Math.min(n.l,e-g)*sd,left),v)}}}
/* 排出影片第 a 到 b 秒的聲音；at0＝影片 0 秒對應的時鐘時間；first＝從中間開始播，補上還在響的長音 */
function schedule(r,d,a,b,at0,first){const E=1e-6;d.cues.forEach((q,i)=>{const s=q.t,e=cueEnd(d,i);if(e<=a+E||s>=b-E||!q.clips.length)return;const sd=sdOf(q);let g=Math.max(0,Math.ceil((a-s)/sd-E));if(first&&a>s+E)step(r,q,g,at0+s+g*sd,e-s-g*sd,true);
  for(;;g++){const t=s+g*sd;if(t>=Math.min(b,e)-E)break;step(r,q,g,at0+t,e-t)}});
 for(const k of d.fx||[]){const t=Math.max(0,k.t);if(t>=a-E&&t<b-E)playFx(r,k,at0+t);else if(first&&t<a&&t+fxLen(k)>a)playFx(r,k,at0+a,a-t)}}

/* ===== 影片原音 ===== */
function analyse(buf){const n=buf.length,sr=buf.sampleRate,A=buf.getChannelData(0),B=buf.numberOfChannels>1?buf.getChannelData(1):A,hop=Math.floor(sr/50),N=Math.ceil(n/hop),pk=new Float32Array(N),rms=new Float32Array(N);let top=0;
 for(let i=0;i<N;i++){let m=0,s=0;const e=Math.min(n,(i+1)*hop);for(let j=i*hop;j<e;j++){const x=(A[j]+B[j])/2;s+=x*x;const y=Math.abs(x);if(y>m)m=y}pk[i]=m;rms[i]=s/hop;top=Math.max(top,m)}
 // 說話偵測：300 毫秒內持續夠大聲才算，腳步那種短聲音不會觸發；雨聲、風聲起伏很小，也不會觸發
 const W=7,on=new Uint8Array(N);let mx=0;for(const x of rms)mx=Math.max(mx,x);const th=Math.max(1e-5,mx*.012);for(let i=0;i<N;i++){let c=0,w=0;for(let j=Math.max(0,i-W);j<=Math.min(N-1,i+W);j++){w++;if(rms[j]>th)c++}let hi=0,lo=1e9;for(let j=Math.max(0,i-15);j<=Math.min(N-1,i+15);j++){hi=Math.max(hi,rms[j]);lo=Math.min(lo,rms[j])}on[i]=c/w>.55&&hi>lo*25?1:0}
 const g=new Float32Array(N);let y=1;for(let i=0;i<N;i++){const want=on[Math.min(N-1,i+6)]||on[i]?.4:1;y+=(want-y)*(want<y?.28:.05);g[i]=y}return{pk,top,duck:g,silent:top<.001}}
function startOrig(r,v,at,from,to){if(!v||!v.buf||from>=v.buf.duration)return null;const s=r.ctx.createBufferSource();s.buffer=v.buf;s.connect(r.orig);s.start(at,from);s.stop(at+to-from);return s}
function setDuck(r,v,on,at,from,to){const g=r.duck.gain;g.cancelScheduledValues(0);if(!on||!v||!v.an||v.an.silent){g.setTargetAtTime(1,r.ctx.currentTime,.05);return}const c=v.an.duck.slice(Math.floor(from*50),Math.ceil(to*50));if(c.length<2){g.value=1;return}g.setValueCurveAtTime(c,at,c.length/50)}
const duckOn=d=>{const o=d.mix.orig,solo=Object.values(d.mix).some(q=>q.s);return d.duck&&!o.m&&(!solo||o.s)&&o.v>.05};

/* ===== 匯出 ===== */
/* part："both" 音樂＋原音、"music" 只有音樂和音效 */
async function renderFilm(d,v,part){await ENG.load;const sr=44100,O=window.OfflineAudioContext||window.webkitOfflineAudioContext,ctx=new O(2,Math.round(sr*d.dur),sr),r=makeRig(ctx,d.mix);if(part==="music")r.orig.gain.value=0;
 schedule(r,d,0,d.dur,0);if(part!=="music")startOrig(r,v,0,0,d.dur);if(part!=="music"&&duckOn(d))setDuck(r,v,true,0,0,d.dur);return ctx.startRendering()}
function wavBlob(buf){const n=buf.length,v=new DataView(new ArrayBuffer(44+n*4)),w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));w(0,"RIFF");v.setUint32(4,36+n*4,true);w(8,"WAVEfmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,buf.sampleRate,true);v.setUint32(28,buf.sampleRate*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);w(36,"data");v.setUint32(40,n*4,true);
 const A=buf.getChannelData(0),B=buf.getChannelData(1),c=x=>Math.max(-1,Math.min(1,x))*32767;for(let i=0,o=44;i<n;i++,o+=4){v.setInt16(o,c(A[i]),true);v.setInt16(o+2,c(B[i]),true)}return new Blob([v],{type:"audio/wav"})}
const GM={str:48,trm:44,spic:48,pizz:45,tpt:56,hn:60,brsS:61,brsL:57,fl:73,hrp:46,glk:9,pno:0,timp:47,sqr:80,tri:38,acid:38,sub:39,gtr:30,gtrL:30,choir:52,pad:89,pluck:81,saw:81};
const INS_EN={str:"Strings",trm:"Tremolo Strings",spic:"Spiccato Strings",pizz:"Pizzicato",tpt:"Trumpet",hn:"French Horn",brsS:"Brass Stabs",brsL:"Low Brass",fl:"Flute",hrp:"Harp",glk:"Glockenspiel",pno:"Piano",timp:"Timpani",sqr:"8-bit Square",tri:"8-bit Bass",acid:"Synth Bass",sub:"Sub Bass",gtr:"Distortion Guitar",gtrL:"Lead Guitar",choir:"Choir",pad:"Space Pad",pluck:"Synth Arp",saw:"Synth Lead"};
/* MIDI：每段有自己的速度，所以放進 DAW 後，音符時間仍然對得上影片 */
function midiBytes(d){const PPQ=480,vl=n=>{const o=[n&127];while(n>>=7)o.unshift(n&127|128);return o},str=x=>[...new TextEncoder().encode(x)],u32=n=>[n>>>24&255,n>>>16&255,n>>>8&255,n&255],chunk=ev=>{ev.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const o=[];let last=0;for(const[t,,b]of ev){o.push(...vl(t-last),...b);last=t}o.push(0,255,47,0);return[77,84,114,107,...u32(o.length),...o]};
 const tempo=[[0,0,[255,3,...vl(10),...str("FrameScore")]],[0,0,[255,88,4,4,2,24,8]]],G=new Map();let off=0;const text=(t,s)=>{const b=str(s);tempo.push([t,0,[255,6,...vl(b.length),...b]])};
 d.cues.forEach((q,i)=>{const len=cueEnd(d,i)-q.t,us=Math.round(6e7/q.bpm),tk=s=>Math.round(off+s/60*q.bpm*PPQ),end=tk(len);tempo.push([Math.round(off),0,[255,81,3,us>>16&255,us>>8&255,us&255]]);text(Math.round(off),q.mood&&MOODS[q.mood]?MOODS[q.mood].n:`段落 ${i+1}`);for(const m of d.marks||[])if(m.t>=q.t&&m.t<q.t+len)text(tk(m.t-q.t),m.n||"對點");
  for(const k of q.clips){const l=getLoop(k.loop);if(!l)continue;const drum=l.kit||!!l.k,key=k.t+(drum?"":l.ins),x=G.get(key)||{drum,ins:l.ins,t:k.t,ns:[]};G.set(key,x);const st=byStep(render(l,q.prog)),e=Math.min((k.c+k.n)*BEAT,Math.ceil(len/sdOf(q)-1e-6));for(let g=k.c*BEAT;g<e;g++)for(const n of st[g%64]){const a=Math.round(off+g*PPQ/4),b=Math.min(end,Math.round(off+(g+(drum?1:Math.min(n.l,e-g)))*PPQ/4)-8);if(b>a)x.ns.push([a,b,drum?KIT[n.p][1]:n.p,Math.round(50+60*(n.v||1))])}}off+=len/60*q.bpm*PPQ});
 const ch=[chunk(tempo)],ord=TRACKS.map(t=>t.id);let c=0;for(const x of[...G.values()].sort((a,b)=>ord.indexOf(a.t)-ord.indexOf(b.t))){let k=9;if(!x.drum){k=c%15;if(k>=9)k++;c++}const nm=str(TR[x.t].en+(x.drum?"":" - "+INS_EN[x.ins])),ev=[[0,0,[255,3,...vl(nm.length),...nm]]];if(!x.drum)ev.push([0,0,[192|k,GM[x.ins]]]);const seen=new Set();for(const[a,b,p,v]of x.ns){if(seen.has(a+","+p))continue;seen.add(a+","+p);ev.push([a,2,[144|k,p,v]],[b,1,[128|k,p,0]])}ch.push(chunk(ev))}
 return new Uint8Array([77,84,104,100,0,0,0,6,0,1,ch.length>>8,ch.length&255,PPQ>>8,PPQ&255,...ch.flat()])}
