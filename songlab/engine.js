"use strict";
/* 聲音引擎：播放、WAV、分軌都走同一個 fire() 和 makeRig()，聽到的和下載的一樣 */
const hz=m=>440*2**((m-69)/12),stepDur=s=>15/s.bpm,ENG={buf:{},ac:null};
ENG.load=(async()=>{const c=new OfflineAudioContext(1,1,44100),raw=window.SAMPLES||{},dec1=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return c.decodeAudioData(u.buffer)};
 await Promise.all(Object.keys(raw).flatMap(k=>{ENG.buf[k]=[];return raw[k].map(async([m,b])=>{try{const buf=await dec1(b),d=buf.getChannelData(0);let i=0;while(i<d.length&&Math.abs(d[i])<.02)i++;ENG.buf[k].push({m,buf,on:Math.max(0,i/44100-.003)})}catch(e){console.warn("取樣讀取失敗",k,m)}})}));
 const B=ENG.buf;B.str=[...(B.vc||[]),...(B.vln||[])];})();
const rnd=s=>()=>(s=(s*16807)%2147483647)/1073741823.5-1;
const NZ={},noise=c=>{const k=c.sampleRate;if(!NZ[k]){const b=c.createBuffer(1,k*2,k),d=b.getChannelData(0),r=rnd(12345);for(let i=0;i<d.length;i++)d[i]=r();NZ[k]=b}return NZ[k]};
const IR={},hall=c=>{const k=c.sampleRate;if(!IR[k]){const n=Math.floor(k*2.1),b=c.createBuffer(2,n,k);for(let h=0;h<2;h++){const d=b.getChannelData(h),r=rnd(h?7919:104729);let lp=0;for(let i=0;i<n;i++){lp+=(.25+.6*(1-i/n))*(r()-lp);d[i]=lp*(1-i/n)**3.4}}IR[k]=b}return IR[k]};
const fad=v=>v**1.6*1.43,SETC=(c,p,v,now)=>now?p.value=v:p.setTargetAtTime(v,c.currentTime,.02);
/* 每軌：EQ 三段 → 音量 → 左右 → 總輸出；另一路送到共用殘響 */
function makeRig(c,q,raw){const out=c.createGain(),cv=c.createConvolver(),r={ctx:c,out,tr:{},q};cv.buffer=hall(c);cv.connect(out);out.gain.value=.8;
 if(raw)out.connect(c.destination);else{const k=c.createDynamicsCompressor(),sh=c.createWaveShaper(),pre=c.createGain(),n=4097,a=new Float32Array(n);k.threshold.value=-12;k.ratio.value=2.5;k.attack.value=.012;k.release.value=.16;for(let i=0;i<n;i++){const x=(i/2048-1)*2,y=Math.abs(x);a[i]=Math.sign(x)*(y<.7?y:.7+.28*Math.tanh((y-.7)/.28))}sh.curve=a;pre.gain.value=.42;out.connect(k);k.connect(pre);pre.connect(sh);sh.connect(c.destination);r.end=sh}
 const bq=(t,f,Q)=>{const b=c.createBiquadFilter();b.type=t;b.frequency.value=f;if(Q)b.Q.value=Q;return b};
 for(const t of ALLT){const x={g:c.createGain(),af:bq("lowpass",18000,.3),lo:bq("lowshelf",220),mid:bq("peaking",1000,.8),hi:bq("highshelf",4000),vol:c.createGain(),pan:c.createStereoPanner(),snd:c.createGain()};
  const ch=[x.g,x.af,x.lo,x.mid,x.hi,x.vol,x.pan];for(let i=0;i<6;i++)ch[i].connect(ch[i+1]);x.pan.connect(out);x.pan.connect(x.snd);x.snd.connect(cv);r.tr[t.id]=x}
 r.setMix=(m,now)=>{const solo=ALLT.some(t=>m[t.id].s);for(const t of ALLT){const a=m[t.id],x=r.tr[t.id];SETC(c,x.vol.gain,a.m||solo&&!a.s?0:fad(a.v),now);SETC(c,x.pan.pan,a.pan,now);SETC(c,x.lo.gain,a.lo,now);SETC(c,x.mid.gain,a.mid,now);SETC(c,x.hi.gain,a.hi,now);SETC(c,x.snd.gain,a.rev*1.5,now)}};
 r.setMix(q.mix||q.s.mix,true);
 r.kill=()=>{const e=r.end||out,f=c.createGain();e.disconnect();e.connect(f);f.connect(c.destination);f.gain.setTargetAtTime(0,c.currentTime,.03);setTimeout(()=>{f.disconnect();e.disconnect();cv.disconnect()},300)};return r}
// ---- 合成器的一個音。回傳 off(時間)：放開琴鍵 ----
const WT={sine:["sine",.3],tri:["triangle",.38],saw:["sawtooth",.5],sqr:["square",.3]};
function voice(c,out,P,f,t,v){const A=atk(P.A),D=dec(P.D),S=P.S,[type,lv]=WT[P.w],l=c.createBiquadFilter(),g=c.createGain(),pk=lv*v,os=[];
 l.type="lowpass";l.frequency.value=Math.min(cutHz(P.cut),c.sampleRate*.45);l.Q.value=P.res*20;l.connect(g);g.connect(out);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+A);g.gain.setTargetAtTime(pk*S,t+A,D/4);
 if(P.fe){const x=P.fe*4800;l.detune.setValueAtTime(0,t);l.detune.linearRampToValueAtTime(x,t+A);l.detune.setTargetAtTime(x*S,t+A,D/4)}
 for(const d of P.det?[-P.det*25,P.det*25]:[0]){const o=c.createOscillator(),m=c.createGain();o.type=type;o.frequency.value=f;o.detune.value=d;m.gain.value=P.det?.62:1;o.connect(m);m.connect(l);o.start(t);os.push(o)}
 if(P.ld){const o=c.createOscillator(),a=c.createGain();o.frequency.value=lfoHz(P.lr);a.gain.value=P.lt==="pitch"?P.ld*P.ld*400:P.ld*3000;o.connect(a);if(P.lt==="pitch")os.forEach(x=>a.connect(x.detune));else a.connect(l.detune);o.start(t);os.push(o)}
 return e=>{e=Math.max(e,t+.005);const u=e-t,lev=u<A?u/A:S+(1-S)*Math.exp(-(u-A)/(D/4)),R=rel(P.R),x=P.fe*4800;
  g.gain.cancelScheduledValues(e);if(u<A)g.gain.linearRampToValueAtTime(pk*lev,e);else g.gain.setValueAtTime(pk*lev,e);g.gain.setTargetAtTime(0,e,R/4);
  if(P.fe){l.detune.cancelScheduledValues(e);if(u<A)l.detune.linearRampToValueAtTime(x*lev,e);else l.detune.setValueAtTime(x*lev,e);l.detune.setTargetAtTime(0,e,R/4)}
  os.forEach(o=>o.stop(e+R*1.6+.03))}}
function hiss(c,out,t,type,f,Q,g,d){const s=c.createBufferSource(),b=c.createBiquadFilter(),a=c.createGain();s.buffer=noise(c);b.type=type;b.frequency.value=f;b.Q.value=Q;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(a);a.connect(out);s.start(t,(t*7.31)%1);s.stop(t+d+.02)}
function thump(c,out,t,f0,f1,g,d,drop=.06){const o=c.createOscillator(),a=c.createGain();o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+drop);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(a);a.connect(out);o.start(t);o.stop(t+d+.02)}
function env(c,out,t,a,pk,hold,r){const g=c.createGain(),e=Math.max(t+a,t+hold);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+a);g.gain.setValueAtTime(pk,e);g.gain.setTargetAtTime(0,e,r/4);g.connect(out);return g}
function osc(c,out,t,end,type,f,det=0){const o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.detune.value=det;o.connect(out);o.start(t);o.stop(end);return o}
function lp(c,out,f,Q=.7){const b=c.createBiquadFilter();b.type="lowpass";b.frequency.value=f;b.Q.value=Q;b.connect(out);return b}
function sample(c,out,k,p,t,dur,g,a,r){let z=null;for(const x of ENG.buf[k]||[])if(!z||Math.abs(x.m-p)<Math.abs(z.m-p))z=x;if(!z)return;const s=c.createBufferSource(),e=c.createGain(),rate=2**((p-z.m)/12),len=(z.buf.duration-z.on)/rate;
 s.buffer=z.buf;s.playbackRate.value=rate;e.gain.setValueAtTime(a?0:g,t);if(a)e.gain.linearRampToValueAtTime(g,t+a);if(dur<len){e.gain.setValueAtTime(g,t+Math.max(a,dur));e.gain.setTargetAtTime(0,t+Math.max(a,dur),r/4)}s.connect(e);e.connect(out);s.start(t,z.on);s.stop(t+Math.min(len,dur+r*2)+.02)}
/* 撥弦：Karplus-Strong，算好一次就留著重用。b 亮度、d 延續 */
const KS={};function string(c,p,b,d){const k=[p,b,d].join();if(!KS[k]){const sr=44100,f=hz(p),N=sr/f-.5,n=Math.floor(N),fr=N-n,L=Math.floor(sr*2.4),x=new Float32Array(L),r=rnd(4321+p*37),w=new Float32Array(n+2);let y=0;for(let i=0;i<w.length;i++){y+=b*(r()-y);w[i]=y}const h=Math.max(1,Math.round(n*.18));
  for(let i=0;i<L;i++){let v=i<n+1?w[i]-(i>=h?w[i-h]:0):0;if(i>n+1)v+=d*((1-fr)*.5*(x[i-n]+x[i-n-1])+fr*.5*(x[i-n-1]+x[i-n-2]));x[i]=v}let m=0;for(const v of x)m=Math.max(m,Math.abs(v));const B=c.createBuffer(1,L,sr),q=B.getChannelData(0);for(let i=0;i<L;i++)q[i]=x[i]/m;KS[k]=B}return KS[k]}
function pluck(c,out,p,t,dur,g,b,d,r){const s=c.createBufferSource(),e=c.createGain();s.buffer=string(c,p,b,d);e.gain.setValueAtTime(g,t);e.gain.setValueAtTime(g,t+dur);e.gain.setTargetAtTime(0,t+dur,r/4);s.connect(e);e.connect(out);s.start(t);s.stop(t+Math.min(2.39,dur+r*2))}
/* 電鋼琴：兩個正弦波互相調變（FM），起音亮、尾巴圓 */
function fm(c,out,p,t,dur,v,ratio,ix,dx,dk,g,r){const f=hz(p),e=c.createGain(),m=c.createOscillator(),a=c.createGain(),o=c.createOscillator(),end=t+dur+r*1.6;m.frequency.value=f*ratio;a.gain.setValueAtTime(f*ratio*ix*v,t);a.gain.exponentialRampToValueAtTime(f*ratio*ix*.06,t+dx);m.connect(a);a.connect(o.frequency);o.frequency.value=f;
 e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g*v,t+.004);e.gain.setTargetAtTime(g*v*.12,t+.004,dk);o.connect(e);const q=c.createGain();q.gain.setValueAtTime(1,t+dur);q.gain.setTargetAtTime(0,t+dur,r/4);e.connect(q);q.connect(out);m.start(t);o.start(t);m.stop(end);o.stop(end)}
/* 各軌各樂器的響度修正（dB），伴奏依積木、旋律依音色；量過再填 */
const TRIM={lead:{ep:2,pno:4,cln:9,soft:-4,lead:6,bell:6,fl:5,str:9,my:2},harm:{h1:-7,h2:-6,h3:-1.5,h4:4,h5:1.5,h6:-7,h7:-3.5},pulse:{p1:1,p2:3,p3:-3,p4:0,p5:1,p6:3},bass:{b1:-4.5,b2:.5,b3:0,b4:0,b5:-3.5,b6:-1},drum:2.5};
function note(r,k,p,t,dur,v,i=0,lid){if(!Number.isFinite(p))return;const q=r.q,c=r.ctx,out=r.tr[k].g,l=k==="lead"?null:LOOP[lid||q.s.loops[k]],n=l?l.ins:lid||q.s.snd,P=q.patch&&q.patch[k]||(n==="my"?q.s.my:null),f=hz(p);v*=10**(((TRIM[k]||{})[P?"my":l?l.id:n]||0)/20);
 if(P)return voice(c,out,P,f,t,v)(t+dur);
 if(n==="pno")sample(c,out,"pno",p,t,dur,.8*v,0,.5);
 else if(n==="fl")sample(c,out,"fl",p,t,dur,.8*v,.02,.35);
 else if(n==="str")sample(c,out,"str",p,t,dur,.5*v,.12,.7);
 else if(n==="ep"){fm(c,out,p,t,dur,v,1,1.1,.9,.9,.34,.45);fm(c,out,p,t,Math.min(dur,.5),v,14,.05,.12,.08,.05,.1)}
 else if(n==="bell")fm(c,out,p,t,Math.max(dur,.9),v,3.5,.9,.7,.45,.22,1.2);
 else if(n==="gtr")pluck(c,out,p,t+i*.011,dur*1.05,.3*v,.55,.994,.14);
 else if(n==="cln"){pluck(c,out,p,t,Math.max(dur,.3),.5*v,.34,.997,.35);pluck(c,out,p,t+.013,Math.max(dur,.3),.16*v,.34,.997,.35)}
 else if(n==="mute")pluck(c,lp(c,out,1500),p,t,.07,.55*v,.4,.97,.1);
 else if(n==="soft"){const g=env(c,lp(c,out,2400),t,.03,.34*v,dur*.95,.25),a=osc(c,g,t,t+dur+.35,"triangle",f),b=osc(c,g,t,t+dur+.35,"sine",f,4);if(dur>.35){const o=c.createOscillator(),d=c.createGain();o.frequency.value=5.2;d.gain.setValueAtTime(0,t+.2);d.gain.linearRampToValueAtTime(13,t+.6);o.connect(d);d.connect(a.detune);d.connect(b.detune);o.start(t);o.stop(t+dur+.35)}}
 else if(n==="lead"){const g=env(c,lp(c,out,3800),t,.008,.11*v,dur*.94,.2);for(const d of[-14,-5,5,14])osc(c,g,t,t+dur+.3,"sawtooth",f,d)}
 else if(n==="stab"){const b=lp(c,out,500,1.2);b.frequency.setValueAtTime(3000,t);b.frequency.exponentialRampToValueAtTime(700,t+.28);const g=env(c,b,t,.004,.09*v,dur*.85,.18);for(const d of[-12,0,12])osc(c,g,t,t+dur+.3,"sawtooth",f,d)}
 else if(n==="pad"){const b=lp(c,out,700);b.frequency.setValueAtTime(600,t);b.frequency.linearRampToValueAtTime(1300,t+dur*.6);b.frequency.linearRampToValueAtTime(700,t+dur+.5);const g=env(c,b,t,.25,.1*v,dur,.9);for(const d of[-9,0,9])osc(c,g,t,t+dur+1.2,"sawtooth",f,d)}
 else if(n==="plk"){const b=lp(c,out,500,2);b.frequency.setValueAtTime(3600,t);b.frequency.exponentialRampToValueAtTime(450,t+.2);const g=env(c,b,t,.002,.17*v,.07,.4);for(const d of[-7,7])osc(c,g,t,t+.55,"sawtooth",f,d)}
 else if(n==="sub"){const g=env(c,out,t,.004,.62*v,dur,.14),o=osc(c,g,t,t+dur+.25,"sine",f);o.frequency.setValueAtTime(f*1.9,t);o.frequency.exponentialRampToValueAtTime(f,t+.035);const h=env(c,lp(c,out,420),t,.006,.13*v,dur*.9,.12);osc(c,h,t,t+dur+.25,"triangle",f*2)}
 else if(n==="ebs"){const g=env(c,lp(c,out,380),t,.006,.42*v,dur*.92,.12);osc(c,g,t,t+dur+.2,"triangle",f);const h=env(c,lp(c,out,900),t,.003,.16*v,Math.min(dur,.12),.5);osc(c,h,t,t+dur+.5,"sawtooth",f)}}
function hit(r,d,t,v){const c=r.ctx,o=r.tr.drum.g;v*=10**((TRIM.drum||0)/20);
 if(d==="kick"){thump(c,o,t,150,46,v,.34,.07);hiss(c,o,t,"lowpass",3200,.6,.16*v,.012)}
 else if(d==="snare"){hiss(c,o,t,"bandpass",3200,.5,.62*v,.16);thump(c,o,t,235,175,.5*v,.12)}
 else if(d==="dust"){hiss(c,o,t,"bandpass",1700,.6,.75*v,.14);thump(c,o,t,200,150,.5*v,.13)}
 else if(d==="snap"){hiss(c,o,t,"bandpass",2300,2.4,1.1*v,.07);hiss(c,o,t+.012,"bandpass",1500,1.2,.5*v,.15)}
 else if(d==="clap")[0,.011,.023].forEach((x,i)=>hiss(c,o,t+x,"bandpass",1600,1,.62*v,i===2?.2:.02));
 else if(d==="rim"){thump(c,o,t,1750,1650,.3*v,.035,.01);hiss(c,o,t,"bandpass",2600,3,.5*v,.025)}
 else if(d==="hat")hiss(c,o,t,"highpass",8600,.7,.17*v,.045);
 else if(d==="ohat")hiss(c,o,t,"highpass",7800,.7,.13*v,.2);
 else if(d==="shk"){const k=env(c,o,t,.02,.16*v,.03,.06);hiss(c,k,t,"bandpass",7000,1,1,.1)}
 else if(d==="crash"){hiss(c,o,t,"highpass",5200,.5,.2*v,1.6);hiss(c,o,t,"bandpass",9000,1,.12*v,.9)}
 else if(d==="crk"){const L=stepDur(r.q.s)*16,R=rnd(777+Math.floor(t*10));for(let i=0;i<9;i++)hiss(c,o,t+(R()+1)/2*L*.98,"bandpass",2500+1500*R(),2,.035*(1.2+R()),.006)}}
const shift=(q,g)=>g%2?(q.s.sw||0)*stepDur(q.s):0;
function fire(r,g,t){const q=r.q,sd=stepDur(q.s);t+=shift(q,g);for(const e of eventsAt(q,g)){if(e.k==="click")thump(r.ctx,r.out,t,e.v===1?1500:1000,900,.16,.04);else if(e.d)hit(r,e.d,t,e.v);else note(r,e.k,e.p,t,e.l*sd,e.v,e.i,e.lp)}}

/* ===== 匯出 ===== */
async function render(q,{raw=false,from=0,bars}={}){await ENG.load;const sr=44100,sd=stepDur(q.s),B=bars||barsOf(q)-from,c=new OfflineAudioContext(2,Math.ceil(sr*(B*16*sd+(bars?0:2.8))),sr),r=makeRig(c,q,raw);for(let g=0;g<B*16;g++)fire(r,g+from*16,.01+g*sd);return c.startRendering()}
const peak=b=>{let p=0;for(let h=0;h<2;h++)for(const x of b.getChannelData(h))p=Math.max(p,Math.abs(x));return p};
const rms=b=>{let s=0;for(let h=0;h<2;h++)for(const x of b.getChannelData(h))s+=x*x;return Math.sqrt(s/b.length/2)};
function wav(buf,g){const n=buf.length,v=new DataView(new ArrayBuffer(44+n*4)),w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));w(0,"RIFF");v.setUint32(4,36+n*4,true);w(8,"WAVEfmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,buf.sampleRate,true);v.setUint32(28,buf.sampleRate*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);w(36,"data");v.setUint32(40,n*4,true);
 if(g==null){const p=peak(buf);g=p?.89/p:1}const A=buf.getChannelData(0),B=buf.getChannelData(1);for(let i=0,o=44;i<n;i++,o+=4){v.setInt16(o,Math.max(-1,Math.min(1,A[i]*g))*32767,true);v.setInt16(o+2,Math.max(-1,Math.min(1,B[i]*g))*32767,true)}return new Uint8Array(v.buffer)}
function midi(q){const TK=120,vl=n=>{const o=[n&127];while(n>>=7)o.unshift(n&127|128);return o},str=x=>[...new TextEncoder().encode(x)],u32=n=>[n>>>24&255,n>>>16&255,n>>>8&255,n&255];
 const chunk=ev=>{ev.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const d=[];let l=0;for(const[t,,b]of ev){d.push(...vl(t-l),...b);l=t}d.push(0,255,47,0);return[77,84,114,107,...u32(d.length)].concat(d)},meta=(t,ty,s)=>{const b=str(s);return[t,0,[255,ty,...vl(b.length),...b]]};
 const us=Math.round(6e7/q.s.bpm),head=[meta(0,3,"Music Lab"),[0,0,[255,81,3,us>>16&255,us>>8&255,us&255]],[0,0,[255,88,4,4,2,24,8]]],tr={},last={};
 for(let g=0;g<barsOf(q)*16;g++)for(const e of eventsAt(q,g)){if(!T_[e.k]||e.d==="crk"||q.s.mix[e.k].m)continue;const c=e.k==="drum"?9:TRK.findIndex(t=>t.id===e.k),p=e.d?KIT[e.d][1]:e.p,ev=tr[e.k]||(tr[e.k]=[]),a=Math.round((g+(g%2?q.s.sw||0:0))*TK),pg=c===9?null:GMP[e.k==="lead"?e.lp:LOOP[e.lp].ins];if(pg!=null&&last[e.k]!==pg){last[e.k]=pg;ev.push([a,1.5,[192|c,pg]])}ev.push([a,2,[144|c,p,Math.round(40+80*Math.min(1,e.v))]],[a+Math.max(20,Math.round(e.l*TK)-16),1,[128|c,p,0]])}
 const cs=[chunk(head)];for(const t of TRK)if(tr[t.id]){const c=t.id==="drum"?9:TRK.indexOf(t),ev=tr[t.id];ev.unshift(meta(0,3,t.en));cs.push(chunk(ev))}
 return new Uint8Array([77,84,104,100,0,0,0,6,0,1,0,cs.length,480>>8,480&255,...cs.flat()])}
/* 分軌：每軌一樣長、從 0 秒開始、音量比例不變，在 DAW 對齊開頭就會合起來 */
async function stems(q,wet,prog){const on=ALLT.filter(t=>{for(let g=0;g<barsOf(q)*16;g++)if(eventsAt(q,g).some(e=>e.k===t.id))return true});const B=[];
 for(const t of on){const m=JSON.parse(JSON.stringify(q.s.mix));for(const x of ALLT){m[x.id].s=false;if(!wet)m[x.id].rev=0}if(prog)prog(t.n);B.push(m[t.id].m?null:await render({...q,mix:m,only:[t.id]},{raw:true}))}
 const use=on.map((t,i)=>[t,B[i]]).filter(x=>x[1]);let p=0;if(use.length)for(let h=0;h<2;h++){const D=use.map(x=>x[1].getChannelData(h));for(let i=0;i<D[0].length;i++){let a=0;for(const d of D){a+=d[i];p=Math.max(p,Math.abs(d[i]))}p=Math.max(p,Math.abs(a))}}
 return use.map(([t,b],i)=>[`${String(i+1).padStart(2,"0")}_${t.en}.wav`,wav(b,p?.89/p:1)])}
const CRC=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^n>>>1:n>>>1;return n>>>0});
function zip(files){const out=[],cd=[];let off=0;const le=(n,b)=>Array.from({length:b},(_,i)=>n>>>8*i&255);for(const[n,d]of files){const nm=new TextEncoder().encode(n);let c=~0;for(const x of d)c=CRC[(c^x)&255]^c>>>8;c=~c>>>0;const h=[...le(20,2),...le(2048,2),0,0,0,0,...le(0x5421,2),...le(c,4),...le(d.length,4),...le(d.length,4),...le(nm.length,2),0,0];out.push(new Uint8Array([80,75,3,4,...h]),nm,d);cd.push(new Uint8Array([80,75,1,2,20,0,...h,0,0,0,0,0,0,0,0,0,0,...le(off,4)]),nm);off+=30+nm.length+d.length}
 const sz=cd.reduce((a,x)=>a+x.length,0);return new Blob([...out,...cd,new Uint8Array([80,75,5,6,0,0,0,0,...le(files.length,2),...le(files.length,2),...le(sz,4),...le(off,4),0,0])],{type:"application/zip"})}
