"use strict";
/* 舞台：方塊魔王會跟著音樂被打。只是畫面，不影響聲音 */
const SPR={
golem:["....aaaaaa....","...aabbbbaa...","...abbbbbba...","...accbbcca...","...abbbbbba...","..aabaaaabaa..",".aaabbbbbbaaa.",".abaabccbaaba.",".abaabccbaaba.",".abaaabbaaaba.",".aa.aaaaaa.aa.","....aa..aa....","....bb..bb....","...aaa..aaa..."],
demon:["c............c","cc..........cc",".cc.aaaaaa.cc.","..caabbbbaac..","...abbbbbba...","...accbbcca...","...abccccba...","a..abcbbcba..a","aa.aabbbbaa.aa","abaaaabbaaaaba",".abbaabbaabba.","..aa.abba.aa..",".....a..a.....","....aa..aa...."],
slime:["..............","..............","......cc......",".....cccc.....","....abbbba....","...abbbbbba...","..abbbbbbbba..","..abcbbbbcba..",".abbcbbbbcbba.",".abbbbbbbbbba.",".abbbaaaabbba.",".abbbbbbbbbba.",".aabbbbbbbbaa.","..aaaaaaaaaa.."]};
const HERO=["...ee...","..aaaa..",".aaebea.","..abba..",".cccccc.","dcacccad","..cccc..","..d..d.."];
const calm=matchMedia("(prefers-reduced-motion:reduce)").matches;
const ST={cv:null,g:null,W:0,H:0,dpr:1,sc:null,shake:0,flash:0,charge:0,chargeT:0,chargeL:1,hurt:0,beat:0,pulse:0,aura:0,bass:0,atk:0,hp:1,hpv:1,P:[],R:[],L:[],dead:0,energy:0,combo:0,video:false};
function stageInit(cv){ST.cv=cv;ST.g=cv.getContext("2d");stageSize()}
function stageSize(){const r=ST.cv.getBoundingClientRect();ST.dpr=Math.min(2,devicePixelRatio||1);ST.W=r.width;ST.H=r.height;ST.cv.width=r.width*ST.dpr;ST.cv.height=r.height*ST.dpr}
function shade(h,k){const n=parseInt(h.slice(1),16),f=x=>Math.max(0,Math.min(255,Math.round(x*k)));return`rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`}
function voxels(g,rows,pal,x,y,s,wob){const d=s*.42;for(let r=0;r<rows.length;r++){const wx=wob?wob(r):0;for(let c=0;c<rows[r].length;c++){const k=rows[r][c];if(k===".")continue;const col=pal[k],px=x+c*s+wx,py=y+r*s;
 if(!rows[r-1]||(rows[r-1][c]||".")==="."){g.fillStyle=shade(col,1.35);g.beginPath();g.moveTo(px,py);g.lineTo(px+d,py-d);g.lineTo(px+s+d,py-d);g.lineTo(px+s,py);g.fill()}
 if((rows[r][c+1]||".")==="."){g.fillStyle=shade(col,.55);g.beginPath();g.moveTo(px+s,py);g.lineTo(px+s+d,py-d);g.lineTo(px+s+d,py+s-d);g.lineTo(px+s,py+s);g.fill()}
 g.fillStyle=col;g.fillRect(px,py,s+.5,s+.5)}}}
const bossBox=()=>{const s=Math.min(ST.H*.05,ST.W*.022),w=14*s;return{s,x:ST.W*(ST.W<620?.6:.68)-w/2,y:ST.H*.83-14*s,w}};
const heroBox=()=>{const s=Math.min(ST.H*.052,ST.W*.02);return{s,x:ST.W*(ST.W<620?.16:.4),y:ST.H*.83-8*s}};
function chips(n,x,y,pw=1){if(calm)n=Math.ceil(n/4);const b=ST.sc.boss;for(let i=0;i<n&&ST.P.length<420;i++){const a=Math.random()*6.283,v=(60+Math.random()*240)*pw;ST.P.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-120*pw,s:3+Math.random()*7*pw,r:Math.random()*6,w:(Math.random()-.5)*12,c:b[Math.floor(Math.random()*3)],t:1})}}
function stageHit(e){if(!ST.sc)return;const b=bossBox(),h=heroBox(),bx=b.x+b.w/2,by=b.y+b.s*6;ST.pulse=Math.min(1,ST.pulse+.25);
 if(e.k==="drum"){const big=["kick","taiko","ck","bd","heart","clash","crash"].includes(e.p);if(big){ST.hurt=1;ST.shake=Math.min(10,ST.shake+4*e.v);ST.atk=1;chips(Math.round(4*e.v),bx,by,.6);ST.R.push({x:bx,y:by,t:1,c:TR.drum.c,z:.6})}else{ST.hurt=Math.max(ST.hurt,.4);ST.L.push({x:h.x+h.s*8,y:h.y+h.s*(2+Math.random()*4),tx:bx,ty:by+(Math.random()-.5)*b.s*8,t:1,c:TR.drum.c,w:1.5})}}
 else if(e.k==="bass"){ST.bass=1}
 else if(e.k==="harm"){ST.aura=1}
 else if(e.k==="pulse"){ST.L.push({x:h.x+h.s*8,y:h.y+h.s*4,tx:bx,ty:b.y+b.s*(12-(e.p-50)*.22),t:1,c:TR.pulse.c,w:2,dot:1})}
 else if(e.k==="lead"){ST.L.push({x:h.x+h.s*8,y:h.y+h.s*3,tx:bx,ty:b.y+b.s*(11-(e.p-60)*.3),t:1.25,c:TR.lead.c,w:7});chips(3,bx,by,.5)}
 else if(e.k==="fx"){if(e.fx==="riser"||e.fx==="rev"){ST.charge=1;ST.chargeT=0;ST.chargeL=e.len}else if(e.fx==="impact"||e.fx==="braam"){ST.flash=.5;ST.shake=22;for(let i=0;i<3;i++)ST.R.push({x:bx,y:by,t:1+i*.25,c:i?"#ffffff":TR.fx.c,z:2.4});chips(70,bx,by,1.4)}else{ST.R.push({x:h.x,y:h.y,t:1,c:TR.fx.c,z:1.2});chips(14,bx,by,.9)}}}
function stageWin(){ST.dead=.001;ST.shake=calm?0:26;ST.flash=.6;const b=bossBox();for(let k=0;k<5;k++)setTimeout(()=>{if(!ST.dead)return;chips(70,b.x+b.w*Math.random(),b.y+b.w*Math.random(),1.7);ST.shake=calm?0:18;ST.R.push({x:b.x+b.w/2,y:b.y+b.w/2,t:1.2,c:"#fff",z:3})},k*170)}
let gz=0;
function stageDraw(dt,now){const{g,W,H,dpr}=ST;if(!W||!ST.sc)return;const S=ST.sc;g.setTransform(dpr,0,0,dpr,0,0);
 const sk=calm?0:ST.shake;g.save();g.translate((Math.random()-.5)*sk,(Math.random()-.5)*sk);ST.shake*=Math.pow(.004,dt);
 const hz_=H*.6;if(ST.video){g.clearRect(-30,-30,W+60,H+60)}else{const q=g.createLinearGradient(0,0,0,hz_);q.addColorStop(0,S.sky[0]);q.addColorStop(1,S.sky[1]);g.fillStyle=q;g.fillRect(-30,-30,W+60,hz_+31);
  // 太陽／月亮
  const sr=H*.23*(1+ST.pulse*.05);g.fillStyle=S.grid;g.globalAlpha=.2+.18*ST.bass;g.beginPath();g.arc(W*.68,hz_-H*.12,sr*1.35,0,7);g.fill();g.globalAlpha=.4;g.beginPath();g.arc(W*.68,hz_-H*.12,sr,0,7);g.fill();g.globalAlpha=1;
  // 方塊山
  for(let l=0;l<2;l++){g.fillStyle=shade(S.sky[l?0:1],l?1.5:.75);const u=l?26:38;for(let x=-1;x<W/u+1;x++){const n=Math.abs(Math.sin((x+l*7)*12.9898)*43758.5)%1,hh=Math.round((n*3+1.4*Math.sin(x*.55+l*2)+2)*(l?.8:1.25))*H*.035;g.fillRect(x*u,hz_-hh,u+1,hh+1)}}
  // 地板網格
  g.fillStyle="#05060d";g.fillRect(-30,hz_,W+60,H-hz_+30);g.strokeStyle=S.grid;g.lineWidth=1;gz=(gz+dt*(ST.playing?ST.bpm/60*.5:.08))%1;const vx=W*.5;
  g.globalAlpha=.35+.45*ST.bass;g.beginPath();for(let i=-16;i<=16;i++){g.moveTo(vx+i*W*.035,hz_);g.lineTo(vx+i*W*.2,H+4)}for(let i=0;i<9;i++){const z=(i+gz)/9,y=hz_+(H-hz_)*z*z;g.moveTo(-30,y);g.lineTo(W+30,y)}g.stroke();g.globalAlpha=1}
 const b=bossBox(),h=heroBox(),bx=b.x+b.w/2,by=b.y+b.s*7;
 if(!ST.video){
 // 魔王
 if(ST.dead){ST.dead+=dt}else{const bob=Math.sin(now/480)*b.s*.25,kx=ST.hurt*b.s*.9;g.globalAlpha=.4;g.fillStyle="#000";g.beginPath();g.ellipse(bx+4,H*.845,b.w*.5,b.s,0,0,7);g.fill();g.globalAlpha=1;
  if(ST.aura>.02){g.globalAlpha=ST.aura*.35;g.fillStyle=TR.harm.c;for(let i=0;i<3;i++){g.beginPath();g.arc(bx,by,b.w*(.55+i*.13+.04*Math.sin(now/200+i)),0,7);g.fill()}g.globalAlpha=1}
  const f=ST.hurt>.75;voxels(g,SPR[S.spr],f?{a:"#ffffff",b:"#ffd9d9",c:S.boss[2]}:{a:S.boss[0],b:S.boss[1],c:S.boss[2]},b.x+kx,b.y+bob,b.s,ST.hurt>.1&&!calm?r=>Math.sin(r*1.7+now/25)*ST.hurt*b.s*.35:null);
  // 血條
  ST.hpv+=(ST.hp-ST.hpv)*Math.min(1,dt*4);const w=b.w*1.05,x=bx-w/2,y=b.y-b.s*1.7;g.fillStyle="#000a";g.fillRect(x-2,y-2,w+4,9);for(let i=0;i<20;i++){g.fillStyle=i/20<ST.hpv?(ST.hpv>.5?"#46e07a":ST.hpv>.25?"#ffd23f":"#ff4d5e"):"#ffffff18";g.fillRect(x+w*i/20,y,w/20-1,5)}}
 // 主角
 const lunge=ST.atk*h.s*2.2,hop=Math.abs(Math.sin(now/260))*(ST.playing?h.s*.6:0);voxels(g,HERO,{a:"#e9edff",b:"#20264a",c:"#ff7a1a",d:"#8d97c9",e:"#ffe14d"},h.x+lunge,h.y-hop,h.s);
 g.save();g.translate(h.x+lunge+h.s*8.6,h.y-hop+h.s*5);g.rotate(.15+ST.atk*1.2);const sw=h.s*.95;g.fillStyle="#7a4a24";g.fillRect(-sw*.5,-sw,sw,sw*1.6);g.fillStyle="#dff7ff";g.shadowColor="#6cf";g.shadowBlur=calm?0:12;for(let i=0;i<5;i++)g.fillRect(-sw*.5,-sw*(2.1+i),sw,sw*.95);g.restore();
 // 集氣
 if(ST.charge>0){ST.chargeT+=dt;const u=Math.min(1,ST.chargeT/ST.chargeL),R=b.s*9*(1-u*.75),cx=h.x+h.s*4,cy=h.y+h.s*3;g.strokeStyle=TR.fx.c;for(let i=0;i<14;i++){const a=i/14*6.283+now/(400-300*u);g.globalAlpha=.35+.6*u;g.lineWidth=2+u*3;g.beginPath();g.moveTo(cx+Math.cos(a)*R*1.5,cy+Math.sin(a)*R*1.5);g.lineTo(cx+Math.cos(a)*R*.9,cy+Math.sin(a)*R*.9);g.stroke()}g.globalAlpha=.25+.6*u;g.fillStyle="#fff";g.beginPath();g.arc(cx,cy,4+u*h.s*3,0,7);g.fill();g.globalAlpha=1;if(!calm)ST.shake=Math.max(ST.shake,u*5);if(u>=1)ST.charge=0}
 g.globalCompositeOperation="lighter";
 for(const l of ST.L){const u=1-Math.min(1,l.t);g.strokeStyle=l.c;g.fillStyle=l.c;g.globalAlpha=Math.min(1,l.t);if(l.dot){const k=Math.min(1,u*1.6);g.fillRect(l.x+(l.tx-l.x)*k-5,l.y+(l.ty-l.y)*k-3,12,6)}else{g.lineWidth=l.w*Math.min(1,l.t);g.beginPath();g.moveTo(l.x,l.y);g.lineTo(l.tx,l.ty);g.stroke();if(l.w>4){g.strokeStyle="#fff";g.lineWidth=l.w*.35*Math.min(1,l.t);g.stroke()}}l.t-=dt*(l.dot?3.4:4.2)}ST.L=ST.L.filter(l=>l.t>0).slice(-60);
 for(const r of ST.R){const u=1-Math.min(1,r.t);g.globalAlpha=Math.min(1,r.t)*.8;g.strokeStyle=r.c;g.lineWidth=1+5*(1-u);g.strokeRect(r.x-H*.3*u*r.z,r.y-H*.3*u*r.z,H*.6*u*r.z,H*.6*u*r.z);r.t-=dt*2.2}ST.R=ST.R.filter(r=>r.t>0);
 g.globalCompositeOperation="source-over";g.globalAlpha=1;
 for(const p of ST.P){p.vy+=620*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.w*dt;p.t-=dt*.75;if(p.y>H*.93&&p.vy>0){p.vy*=-.4;p.vx*=.7}g.save();g.translate(p.x,p.y);g.rotate(p.r);g.globalAlpha=Math.max(0,Math.min(1,p.t*2));g.fillStyle=p.c;g.fillRect(-p.s/2,-p.s/2,p.s,p.s);g.restore()}ST.P=ST.P.filter(p=>p.t>0);g.globalAlpha=1}
 g.restore();
 if(ST.flash>.01&&!calm){g.fillStyle=`rgba(255,255,255,${ST.flash})`;g.fillRect(0,0,W,H)}ST.flash*=Math.pow(.01,dt);
 for(const[k,r]of[["hurt",.004],["pulse",.05],["aura",.25],["bass",.03],["atk",.002]])ST[k]*=Math.pow(r,dt)}
