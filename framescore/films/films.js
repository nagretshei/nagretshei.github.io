"use strict";
/* 示範動畫：draw(t) 畫出第 t 秒。1280×720。要改劇情改這裡，再跑 tools/build_films.sh */
const W=1280,H=720,TAU=Math.PI*2;let g;
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,u)=>a+(b-a)*u,U=(t,a,b)=>cl((t-a)/(b-a)),ease=u=>u*u*(3-2*u),out=u=>1-(1-u)**3,inn=u=>u*u*u,back=u=>1+2.7*(u-1)**3+1.7*(u-1)**2;
const rnd=i=>{const x=Math.sin(i*127.1+11.7)*43758.5453;return x-Math.floor(x)};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),lerpC=(a,b,u)=>{const A=hex(a),B=hex(b);return`rgb(${A.map((x,i)=>Math.round(mix(x,B[i],u))).join()})`};
const R=(x,y,w,h,r,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()},C=(x,y,r,c,ry)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,ry??r,0,0,TAU);g.fill()};
const P=(pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill()};
const L=(pts,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin="round";g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()};
const grad=(y0,y1,...cs)=>{const q=g.createLinearGradient(0,y0,0,y1);cs.forEach((c,i)=>q.addColorStop(i/(cs.length-1),c));return q};
const glow=(x,y,r,c,a)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,c.replace(/[\d.]+\)$/,"0)"));g.globalAlpha=a;g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);g.globalAlpha=1};
const at=(x,y,f,rot=0,sx=1,sy=sx)=>{g.save();g.translate(x,y);g.rotate(rot);g.scale(sx,sy);f();g.restore()};
const fadeIO=(t,D)=>{const a=Math.max(1-U(t,0,.8),U(t,D-1,D-.1));if(a>0){g.globalAlpha=a;g.fillStyle="#08090d";g.fillRect(0,0,W,H);g.globalAlpha=1}};

/* ───────── 最後一件包裹（30 秒）─────────
   蓋章 3.0／5.0／7.0；停電 9.0；包裹晃動 11.5、13；打開 15.0；小鳥停在頭上 21.0；燈亮 23.5；蓋上愛心 26.0 */
function parcel(t){const D=30,dark=ease(U(t,8.98,9.06))*(1-out(U(t,23.48,23.7))),lit=1-dark;
 g.fillStyle=grad(0,H,lerpC("#0b1020","#3a5a6b",lit),lerpC("#0a0e1a","#6f8f92",lit));g.fillRect(0,0,W,H);
 // 窗外
 R(90,90,250,190,8,lerpC("#1a2547","#1d2b4d",lit));for(let i=0;i<22;i++)C(100+rnd(i)*230,100+rnd(i+50)*120,1.3,`rgba(255,255,255,${.4+.4*Math.sin(t*2+i)})`);C(285,135,20,"#f3ead0");C(276,130,18,lerpC("#1a2547","#1d2b4d",lit));g.fillStyle=lerpC("#0d1428","#274052",lit);g.fillRect(210,90,8,190);g.fillRect(90,180,250,8);
 // 架子與箱子
 for(let r=0;r<3;r++){const y=150+r*120;R(880,y+70,340,12,3,lerpC("#131a2c","#4b6466",lit));for(let i=0;i<4;i++){const w=46+rnd(r*9+i)*24,h=36+rnd(r*7+i+3)*30;R(892+i*82,y+70-h,w,h,3,lerpC("#1b2031",["#c79a63","#b98753","#d3ac78"][(r+i)%3],lit));g.fillStyle=`rgba(255,255,255,${.06+.16*lit})`;g.fillRect(892+i*82+w/2-4,y+70-h,8,h)}}
 // 吊燈
 L([[640,0],[640,86]],"#11151f",5);P([[590,128],[690,128],[662,84],[618,84]],lerpC("#1c2335","#d98d4f",lit));if(lit>0){g.globalAlpha=lit*.9;C(640,130,26,"#fff3cf",9);g.globalAlpha=1;g.globalAlpha=lit*.16;P([[592,130],[688,130],[980,600],[300,600]],"#fff0c0");g.globalAlpha=1}
 // 桌面與輸送帶
 R(0,560,W,160,0,lerpC("#0c1019","#37474c",lit));R(0,548,W,20,4,lerpC("#151b2a","#8a5f3e",lit));const roll=t<7.6?t*90:7.6*90;for(let i=0;i<22;i++){const x=((i*62+roll)%1364)-40;R(x,585,44,10,4,lerpC("#141a28","#4f6268",lit))}
 const box=(x,y,s,c,stamp,rot=0,sq=0)=>at(x,y,()=>{R(-60,-84,120,84,4,lerpC("#202637",c,Math.max(lit,.12)));g.fillStyle=`rgba(255,255,255,${.05+.2*lit})`;g.fillRect(-9,-84,18,84);if(stamp)at(32,-52,()=>{g.strokeStyle=lerpC("#4a2630","#c8413c",lit);g.lineWidth=4;g.beginPath();g.arc(0,0,15,0,TAU);g.stroke();L([[-7,0],[-1,6],[8,-6]],g.strokeStyle,4)},-.2)},rot,s*(1+sq),s*(1-sq));
 // 前三件
 [3,5,7].forEach((h,i)=>{const x=t<h+.5?mix(-120,520,out(U(t,h-1.7,h-.45))):mix(520,1420,inn(U(t,h+.5,h+1.9)));const sq=.16*Math.exp(-Math.max(0,t-h)*14)*(t>=h);if(x>-110&&x<1400)box(x,548,1,["#d2a066","#c48f58","#dcb27c"][i],t>=h,0,sq)});
 // 最後一件
 const op=t>=15,wx=520,sh=(a)=>{const u=t-a;return u>0&&u<.9?Math.sin(u*42)*.07*(1-u/.9):0},bx=mix(-120,wx,out(U(t,7.5,8.7)));
 if(t>7.5){const sq=op?.0:.05*Math.exp(-Math.max(0,t-15)*9);at(bx,548,()=>{R(-72,-100,144,100,5,lerpC("#2a3046","#d9a05b",Math.max(lit,op?.45:.12)));g.fillStyle=`rgba(255,255,255,${.06+.2*lit})`;if(!op)g.fillRect(-10,-100,20,100);if(op){const u=back(U(t,15,15.35));at(-72,-100,()=>R(0,-7,72,8,2,lerpC("#333a55","#e7b777",Math.max(lit,.5))),-2.1*u);at(72,-100,()=>R(-72,-7,72,8,2,lerpC("#333a55","#e7b777",Math.max(lit,.5))),2.1*u)}
   if(t>=26)at(0,-48,()=>{const s=1+.5*Math.exp(-(t-26)*10);g.scale(s,s);g.fillStyle="#d3473f";g.beginPath();g.moveTo(0,20);g.bezierCurveTo(-38,-6,-20,-32,0,-12);g.bezierCurveTo(20,-32,38,-6,0,20);g.fill()},-.1)},sh(11.5)+sh(13)+sh(13.8)*1.6,1+sq,1-sq)}
 // 包裹裡的光
 if(op){const a=(1-U(t,23.4,24))*out(U(t,15,15.25));glow(wx,440,mix(140,420,out(U(t,15,15.6))),"rgba(255,214,120,1)",a*.75);for(let i=0;i<46;i++){const u=(t-15)/(1+rnd(i)*1.6);if(u<1&&u>0){const an=-Math.PI/2+(rnd(i+9)-.5)*2.4,d=out(u)*(150+rnd(i+3)*260);g.globalAlpha=1-u;C(wx+Math.cos(an)*d,445+Math.sin(an)*d+u*u*120,2.5+rnd(i+5)*4,["#ffe08a","#ffd0a0","#fff4cf"][i%3]);g.globalAlpha=1}}}
 // 機器人
 const stamp=[3,5,7,26].reduce((a,h)=>{const u=t-h;return Math.max(a,u<0?inn(U(u,-.16,0)):1-out(U(u,.12,.7)))},0),lift=[3,5,7,26].reduce((a,h)=>Math.max(a,ease(U(t,h-.75,h-.25))*(t<h-.16)),0),jump=(t>=15&&t<16)?Math.sin(U(t,15,15.6)*Math.PI)*26:0,look=t<9?-.3:t<15?(Math.sin(t*1.7)*.9):t<21?Math.sin((t-16)*1.5)*.9:t<26?0:-.3,rx=700,ry=548-jump;
 const tilt=t>21?.05*Math.sin(t*1.3):0,body=lerpC("#2b3650","#e9e2d0",lit),shade=lerpC("#1e2740","#c9bfa9",lit);
 at(rx,ry,()=>{R(-70,-170,140,172,26,body);R(-70,-60,140,62,20,shade);R(-34,-140,68,46,8,lerpC("#1b2338","#7fa6a0",lit));for(let i=0;i<3;i++)C(-18+i*18,-117,5,i===Math.floor(t*2)%3?(dark>.5?"#394a6e":"#ffd479"):lerpC("#121a2c","#4f726e",lit));
  L([[62,-130],[100,-90],[92,-40]],shade,20);
  const hx=-180,hy=mix(mix(-140,-215,lift),-118,stamp);L([[-60,-130],[-120,-150+(hy+140)*.3],[hx,hy]],body,20);R(hx-26,hy,52,16,5,"#8d2f31");R(hx-9,hy-26,18,30,5,lerpC("#3a2230","#a5593e",lit));
  at(0,-178,()=>{R(-14,-14,28,22,6,shade);R(-78,-122,156,112,34,body);R(-62,-102,124,70,24,"#141a26");const bl=(t%3.7)<.12||(t>26.2&&t<28)?.12:1,big=t>=9&&t<9.5||t>=15&&t<16.5?1.35:1,ec=dark>.5?"#8fe7ff":"#aef0e4";if(dark>.3)glow(look*16,-66,120,"rgba(130,220,255,1)",.35*dark);if(t>26.2&&t<29){L([[-38,-62],[-26,-74],[-14,-62]],ec,6);L([[14,-62],[26,-74],[38,-62]],ec,6)}else for(const s of[-1,1])C(s*26+look*12,-67,11*big,ec,12*big*bl);if(t<21||t>24){L([[0,-122],[0,-146]],shade,5);C(0,-150,8,dark>.5?"#33405f":"#e07a5a")}},tilt)});
 // 小鳥
 if(t>15.05){let x,y,f=Math.sin(t*26),fly=t<21;if(t<16.6){const u=out(U(t,15.05,16.6));x=mix(wx,600,u);y=mix(470,230,u)}else if(t<21){const u=U(t,16.6,21),a=u*TAU*1.5;x=mix(600,rx,ease(u))+Math.sin(a)*240*(1-u);y=mix(230,548-318,ease(u))-Math.sin(a*1.3)*80*(1-u)}else{x=rx;y=548-318+(t>27?-Math.abs(Math.sin((t-27)*7))*9:0);f=0}
  glow(x,y,90,"rgba(255,220,140,1)",.5*dark);at(x,y,()=>{P([[-16,2],[-44,-8],[-40,10]],"#e6a13f");C(0,0,23,"#ffc95c",20);C(13,-15,14,"#ffd678");P([[25,-17],[40,-12],[25,-8]],"#e6703f");C(17,-18,3,"#26201a");if(fly)at(-4,-6,()=>C(0,-14*Math.sign(f),13,"#f2ae45",Math.abs(f)*22+3),-.3);else{C(-6,0,13,"#f2ae45",9);L([[-4,18],[-4,26]],"#d9773f",3);L([[6,18],[6,26]],"#d9773f",3)}},0,t<16.6||Math.cos((t-16.6)/4.4*TAU*1.5)>0||t>=21?1:-1,1)}
 if(t>=9&&t<9.12){g.fillStyle="rgba(255,255,255,.35)";g.fillRect(0,0,W,H)}fadeIO(t,D)}

/* ───────── 半夜的貓（30 秒）─────────
   跳 3.0、落桌 3.5；拍花瓶 6.0／6.7／7.4；花瓶倒 9.6、摔破 10.4；開門 15.0；躲進箱 13.2；打噴嚏 20.5；箱子跑走 22.5–27 */
function cat(t){const D=30,door=ease(U(t,15,15.9))*(1-ease(U(t,27.6,28.4)));
 g.fillStyle=grad(0,560,"#27304f","#3d4668");g.fillRect(0,0,W,H);for(let i=0;i<9;i++){g.fillStyle="rgba(255,255,255,.022)";g.fillRect(i*150+20,0,64,560)}
 // 窗與月光
 R(470,70,270,250,10,"#151b33");for(let i=0;i<26;i++)C(480+rnd(i)*250,80+rnd(i+40)*220,1.5,`rgba(255,255,255,${.35+.35*Math.sin(t*1.6+i*2)})`);C(660,140,34,"#f5edcf");g.fillStyle="#4d577d";g.fillRect(600,70,10,250);g.fillRect(470,190,270,10);R(456,318,298,14,4,"#566089");g.globalAlpha=.1;P([[470,320],[740,320],[940,600],[360,600]],"#dfe6ff");g.globalAlpha=1;
 // 地板
 g.fillStyle=grad(560,H,"#4a3c46","#332a35");g.fillRect(0,560,W,160);for(let i=0;i<12;i++)L([[i*130-60,560],[i*150-140,720]],"rgba(0,0,0,.18)",3);
 // 門
 R(1020,150,200,412,6,"#1c2238");if(door>0){g.globalAlpha=door;R(1032,162,176,400,4,"#ffdf9c");g.globalAlpha=door*.28;P([[1032,562],[1208,562],[1100,720],[560,720]],"#ffe3a6");g.globalAlpha=door;const px=1120;R(px-34,290,68,272,30,"#4a3550");C(px,262,38,"#4a3550");C(px-30,240,14,"#4a3550");C(px+30,240,14,"#4a3550");g.globalAlpha=1}at(1032,162,()=>{R(0,0,176,400,4,"#6c5563");R(18,22,140,150,4,"#5d4856");R(18,200,140,170,4,"#5d4856");C(154,205,7,"#d9b36c")},0,mix(1,.12,door),1);
 // 桌子
 R(560,392,360,18,5,"#8a5d48");R(590,410,18,152,3,"#71493a");R(872,410,18,152,3,"#71493a");
 // 時鐘
 C(300,170,48,"#e8dfc9");C(300,170,41,"#f7f1e1");const tk=Math.floor(t)+out(U(t%1,0,.12));L([[300,170],[300+Math.sin(tk*TAU/60)*33,170-Math.cos(tk*TAU/60)*33]],"#b4503f",3);L([[300,170],[300-12,170-20]],"#40364a",5);L([[300,170],[304,140]],"#40364a",4);
 // 花瓶
 const hitv=[6,6.7,7.4],push=hitv.reduce((a,h)=>a+out(U(t,h,h+.16))*24,0);if(t<10.4){let x=800+push,y=392,rot=0;for(const h of hitv)if(t>h)rot+=Math.sin((t-h)*17)*.1*Math.exp(-(t-h)*3.5);if(t>7.5)rot+=Math.sin((t-7.5)*6.4)*.05*U(t,7.5,9);if(t>9){rot+=inn(U(t,9,9.7))*.9}if(t>9.6){const u=(t-9.6)/.8;x+=42+u*52;y=mix(392,600,u*u);rot=.9+u*2.4}
  at(x,y,()=>{at(0,-34,()=>{P([[-17,34],[17,34],[30,0],[12,-30],[-12,-30],[-30,0]],"#5fa3a8");C(0,0,30,"#5fa3a8",26);R(-15,-44,30,10,4,"#78bcc0");g.strokeStyle="#d8efe9";g.lineWidth=3;g.beginPath();g.arc(0,2,17,.3,2.8);g.stroke();for(const[a,c]of[[-.35,"#e58a7c"],[.05,"#f2c66d"],[.4,"#e58a7c"]])at(0,-44,()=>{L([[0,0],[0,-40]],"#6c9a62",4);C(0,-46,11,c);C(0,-46,4,"#fff3d8")},a)})},rot)}
 else{const u=t-10.4;for(let i=0;i<17;i++){const a=-Math.PI*rnd(i+2),v=90+rnd(i)*220,gy=612+rnd(i+8)*34,vy=Math.sin(a)*v*1.7,tl=(-vy+Math.sqrt(vy*vy+4*900*(gy-600)))/1800,tt=Math.min(u,tl),x=966+Math.cos(a)*v*tt*1.3,y=600+vy*tt+900*tt*tt;at(x,y,()=>P([[-11,7],[9,9],[3,-10]],i%4?"#5fa3a8":"#78bcc0"),rnd(i)*6+tt*9)}g.globalAlpha=.5*out(U(u,0,.5));C(966,632,110*out(U(u,0,.7)),"#8fb9d9",16);g.globalAlpha=1;at(930,622,()=>{L([[0,0],[50,-6]],"#6c9a62",4);C(56,-7,11,"#e58a7c")},.2);if(u<.1){g.fillStyle="rgba(255,255,255,.22)";g.fillRect(0,0,W,H)}}
 // 紙箱
 const run=U(t,22.5,27),inb=t>=13.2,sn=t>20.5?Math.exp(-(t-20.5)*6)*Math.sin((t-20.5)*40):0,pre=U(t,19.6,20.45)*(t<20.5),bx=250-run*run*560-(run>0?60*run:0),hop=run>0?Math.abs(Math.sin(t*17))*13:0;
 const drawBox=()=>at(bx,640-hop-pre*6,()=>{if(run>0)for(const s of[-40,-18,22,44])L([[s,-4],[s+Math.sin(t*17+s)*15,15+hop*.4]],"#2a2530",11);R(-88,-112,176,112,5,"#c39361");g.fillStyle="#d8ad7b";g.fillRect(-88,-112,176,18);if(inb&&t>14.2){const w=run>0?1:.5+.5*(Math.sin(t*3)>.9?0:1);R(-46,-70,92,24,12,"#2a2530");C(-20,-58,7,"#f6e27a",7*w);C(20,-58,7,"#f6e27a",7*w);if(sn>.1)for(let i=0;i<8;i++)C(-90-i*16*(t-20.5)*6,-60+(rnd(i)-.5)*60,3,"rgba(255,255,255,.6)")}const o=!inb||t<13.6?1:0;at(-88,-112,()=>R(0,-9,88,10,2,"#d8ad7b"),-2.3*o);at(88,-112,()=>R(-88,-9,88,10,2,"#d8ad7b"),2.3*o)},sn*.09,1+sn*.06-pre*.03,1-sn*.1+pre*.06);
 // 貓
 const K="#2a2530",kitty=(x,y,o={})=>at(x,y,()=>{const{rot=0,sit=1,eye=1,big=1,leg=0,paw=0}=o;g.rotate(rot);const tw=Math.sin(t*2.2)*16;g.strokeStyle=K;g.lineWidth=15;g.lineCap="round";g.beginPath();g.moveTo(-48,-16);g.quadraticCurveTo(-98,-10,-92+tw*.4,-70+tw);g.stroke();
   if(sit){C(-14,-36,42,K,40);R(0,-74,40,74,16,K)}else{C(0,-44,62,K,29);for(const[i,lx]of[[0,-44],[1,-26],[2,26],[3,44]])L([[lx,-32],[lx+Math.sin(leg+i*1.7)*17,-2]],K,13)}
   if(paw)L([[30,-44],[mix(44,92,paw),mix(-20,-50,paw)]],K,14);
   const hx=sit?24:58,hy=sit?-94:-76;C(hx,hy,34,K,30);P([[hx-31,hy-12],[hx-25,hy-50],[hx-3,hy-26]],K);P([[hx+31,hy-12],[hx+25,hy-50],[hx+3,hy-26]],K);P([[hx-24,hy-22],[hx-22,hy-40],[hx-11,hy-27]],"#8a5a66");P([[hx+24,hy-22],[hx+22,hy-40],[hx+11,hy-27]],"#8a5a66");for(const s of[-1,1]){C(hx+6+s*13,hy-2,8*big,"#f6e27a",9*big*eye);C(hx+8+s*13,hy-2,(big>1?6:3),"#1a161f",(big>1?7:8)*eye)}C(hx+7,hy+10,4,"#d98c93",3)},0,o.f||1,1);
 const blink=(t%4.1)<.13?.1:1;
 if(t<2.4){const x=mix(120,430,U(t,.4,2.3));kitty(x,640-Math.abs(Math.sin(t*6))*3,{sit:0,leg:t*9,eye:blink})}
 else if(t<3)kitty(430,640,{sit:1,eye:1,rot:-.12*ease(U(t,2.5,2.95))});
 else if(t<3.5){const u=U(t,3,3.5);kitty(mix(430,650,u),mix(640,392,u)-Math.sin(u*Math.PI)*110,{sit:0,rot:mix(-.7,.15,u),leg:1})}
 else if(t<11.9){const p=hitv.reduce((a,h)=>Math.max(a,t<h?inn(U(t,h-.14,h)):1-out(U(t,h+.05,h+.35))),0);kitty(650+push*.9,392,{paw:p||(.0001),eye:t>10.4?1:t>8.2&&t<9.4?.55:blink,big:t>10.4?1.4:1})}
 else if(t<12.5){const u=U(t,11.9,12.4);kitty(mix(715,470,u),mix(392,640,u*u)-Math.sin(u*Math.PI)*60,{sit:0,f:-1,leg:1,big:1.3})}
 else if(t<12.9)kitty(mix(470,345,U(t,12.5,12.9)),640,{sit:0,f:-1,leg:t*30,big:1.3});
 else if(t<13.2){const u=U(t,12.9,13.2);g.save();g.beginPath();g.rect(0,0,W,u>.5?640-104:H);g.clip();kitty(mix(345,262,u),640-Math.sin(u*Math.PI)*150-(u>.5?40*(1-u):0),{sit:0,f:-1,rot:-.4,big:1.3});g.restore()}
 drawBox();if(t>15&&t<22.4&&door>.5){const a=Math.sin((t-15.6)*1.1);g.globalAlpha=.16;P([[1095,370],[430+a*260,720],[720+a*260,720]],"#fff6cf");g.globalAlpha=1}
 fadeIO(t,D)}

/* ───────── 紙船（48 秒）─────────
   雨夜街邊 0–10；河上的早晨 10–20；暴風雨 20–30（閃電 22.5、26.0）；平靜的夜 30–39；港口日出 39–48 */
const WAVE=(t,y,a,len,sp,c,ph=0,h=H)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,h);for(let x=0;x<=W;x+=16)g.lineTo(x,y+Math.sin(x/len+t*sp+ph)*a+Math.sin(x/len*2.3-t*sp*.7+ph)*a*.35);g.lineTo(W,h);g.fill()};
const wy=(x,t,y,a,len,sp,ph=0)=>y+Math.sin(x/len+t*sp+ph)*a+Math.sin(x/len*2.3-t*sp*.7+ph)*a*.35;
function boat(x,y,s,rot,tint=0,worn=0){at(x,y,()=>{const a=lerpC("#fbf7ec","#8d9bb8",tint),b=lerpC("#dcd5c3","#6b7898",tint),c=lerpC("#c9c0aa","#56627f",tint);P([[-26,-20],[0,-86+worn*14],[10+worn*8,-20]],b);P([[0,-86+worn*14],[34,-20],[10+worn*8,-20]],a);P([[-82,-34+worn*7],[82,-34],[48,16],[-48,16]],a);P([[-82,-34+worn*7],[-30,-22],[-48,16]],b);P([[82,-34],[30,-22],[48,16]],c);L([[-30,-22],[30,-22]],c,2.5);C(-6,-4,5,"#d3574b")},rot,s)}
function paper(t){const D=48,T=[0,10,20,30,39,48],k=t<10?0:t<20?1:t<30?2:t<39?3:4,u=t-T[k];
 if(k===0){g.fillStyle=grad(0,470,"#141b33","#39395c");g.fillRect(0,0,W,H);for(let i=0;i<8;i++){const x=((i*210-t*26)%1680+1680)%1680-200,h=210+rnd(i)*170;R(x,470-h,190,h,4,i%2?"#1d2340":"#232948");for(let a=0;a<3;a++)for(let b=0;b<Math.floor(h/70);b++)if(rnd(i*31+a*7+b)>.45)R(x+24+a*52,470-h+26+b*66,28,34,3,rnd(i+a*3+b*5)>.5?"#f2bf6b":"#a9794f")}
  for(let i=0;i<3;i++){const x=((i*560-t*60)%1680+1680)%1680-180;L([[x,490],[x,170],[x+54,150]],"#0e1326",9);glow(x+58,165,230,"rgba(255,205,120,1)",.42);C(x+58,160,13,"#ffe6ab")}
  R(0,470,W,40,0,"#4a4b66");R(0,500,W,18,0,"#33344c");g.fillStyle=grad(518,H,"#28406b","#16223f");g.fillRect(0,518,W,202);for(let i=0;i<14;i++){const x=((i*120-t*190)%1500+1500)%1500-100;L([[x,548+rnd(i)*140],[x+60+rnd(i+4)*50,548+rnd(i)*140]],"rgba(190,215,255,.28)",3)}
  const x=mix(-120,660,out(U(u,.6,5)));boat(x,612+Math.sin(t*3)*7,1,Math.sin(t*2.3)*.06,.12);for(let i=0;i<90;i++){const p=(rnd(i)+t*(1.5+rnd(i+7)*.6))%1,rx=rnd(i+20)*1400-p*60;L([[rx,p*H],[rx-7,p*H+26]],"rgba(200,220,255,.3)",2)}for(let i=0;i<18;i++){const p=(t*1.7+rnd(i))%1,q=Math.floor(t*1.7+rnd(i));g.globalAlpha=(1-p)*.5;g.strokeStyle="#cfe2ff";g.lineWidth=2;g.beginPath();g.ellipse(rnd(i*3+q)*W,540+rnd(i+q*5)*160,p*24,p*7,0,0,TAU);g.stroke();g.globalAlpha=1}}
 else if(k===1){g.fillStyle=grad(0,420,"#8fc7d6","#fbe7bf");g.fillRect(0,0,W,H);glow(960,170,300,"rgba(255,240,190,1)",.8);C(960,170,44,"#fff6d8");for(const[y,c,s,a]of[[330,"#a9cdb0",12,60],[390,"#7fb08a",26,44]]){g.fillStyle=c;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=20)g.lineTo(x,y+Math.sin((x+t*s)/170)*a*.6+Math.sin((x+t*s)/67+2)*a*.25);g.lineTo(W,H);g.fill()}
  WAVE(t,455,5,120,.8,"#6fb3b8");WAVE(t,520,7,150,1,"#57a0aa",2);const yb=wy(620,t,585,9,160,1.1,1);for(let i=0;i<5;i++){const x=((i*330-t*46)%1650+1650)%1650-150;C(x,500+(i%2)*16,52,"#5f9a66",11);if(i%2)C(x+10,490+(i%2)*16,13,"#f3a9b4",10)}
  // 鴨子一家
  const dx=mix(1400,790,out(U(u,1.5,5)))+(u>7?inn(U(u,7,10))*620:0),duck=(x,y,s,c)=>at(x,y+Math.sin(t*3+x*.01)*4,()=>{C(0,0,46,c,26);P([[38,-8],[66,-24],[46,8]],c);C(-34,-34,20,c);P([[-52,-36],[-74,-30],[-52,-26]],"#eb9440");C(-40,-39,3.5,"#2b2b33")},0,s);boat(mix(560,620,u/10),yb,1,Math.sin(t*1.6)*.05);duck(dx,565,1,"#fff8e6");for(let i=0;i<3;i++)duck(dx+110+i*72,585+(i%2)*6,.5,"#f6d463");WAVE(t,610,8,160,1.1,"#3f8896",1);for(let i=0;i<20;i++){g.globalAlpha=.5+.5*Math.sin(t*4+i*2);R(((i*97+t*14)%W),470+rnd(i)*120,22,2.5,1,"#fffbe3")}g.globalAlpha=1}
 else if(k===2){const fl=[22.5,26].reduce((a,h)=>Math.max(a,t>=h?Math.exp(-(t-h)*5)*(.6+.4*Math.cos((t-h)*40)):0),0);g.fillStyle=grad(0,500,lerpC("#10141f","#9fb0d8",fl),lerpC("#2b3346","#cfd8f0",fl));g.fillRect(0,0,W,H);for(let i=0;i<13;i++)C(((i*130-t*70)%1700+1700)%1700-200,60+rnd(i)*80,130+rnd(i+3)*70,lerpC("#1a2030","#6e7ba0",fl),58);
  for(const[h,x0]of[[22.5,900],[26,330]])if(t>=h&&t<h+.28){const p=[[x0,60]];for(let i=1;i<8;i++)p.push([x0+(rnd(i+h)-.5)*120-i*8,60+i*58]);L(p,"#f4f7ff",7);L([p[3],[p[3][0]+70,p[3][1]+60],[p[3][0]+60,p[3][1]+120]],"#dfe8ff",4)}
  WAVE(t,430,38,190,1.9,lerpC("#232d45","#5f6f99",fl));WAVE(t,500,48,230,2.3,lerpC("#1d273f","#4d5d88",fl),2);const x=640+Math.sin(t*1.1)*130,y=wy(x,t,560,62,250,2.5,1),sl=(wy(x+40,t,560,62,250,2.5,1)-wy(x-40,t,560,62,250,2.5,1))/80;boat(x,y-4,.95,Math.atan(sl)+Math.sin(t*5)*.06,.5*(1-fl),U(u,3,9));WAVE(t,586,62,250,2.5,lerpC("#162037","#3f4f7a",fl),1);WAVE(t,668,40,170,3,lerpC("#101829","#33426b",fl),3);for(let i=0;i<130;i++){const p=(rnd(i)+t*(2.3+rnd(i+7)))%1,rx=rnd(i+20)*1700-p*330;L([[rx,p*H],[rx-17,p*H+38]],"rgba(205,220,250,.32)",2)}}
 else if(k===3){g.fillStyle=grad(0,500,"#0c1330","#27386a");g.fillRect(0,0,W,H);for(let i=0;i<110;i++)C(rnd(i)*W,rnd(i+200)*420,.8+rnd(i+9)*1.3,`rgba(255,255,255,${.35+.4*Math.sin(t*1.3+i)})`);glow(640,170,260,"rgba(220,230,255,1)",.35);C(640,170,50,"#f3f0df");C(622,158,9,"#dcd8c4");C(656,184,13,"#dcd8c4");g.fillStyle=grad(470,H,"#1e2f5e","#0d1630");g.fillRect(0,470,W,250);for(let i=0;i<16;i++){const w=(120-i*4)*(1+.3*Math.sin(t*1.2+i*1.9));g.globalAlpha=.5-i*.02;R(640-w/2+Math.sin(t+i)*8,480+i*14,w,3.5,2,"#e9ecff")}g.globalAlpha=1;
  const x=mix(560,660,u/9);g.globalAlpha=.16;at(x,628,()=>boat(0,0,.8,Math.PI,.5,1),0,-1,.7);g.globalAlpha=1;boat(x,598+Math.sin(t*.9)*3,.8,.13+Math.sin(t*.7)*.03,.4,1);const a=ease(U(u,5.5,8.5));if(a>0){glow(1130,452,150,"rgba(255,214,130,1)",a*.8*(.65+.35*Math.sin(t*3)));C(1130,452,5,"#ffe7ae")}}
 else{const d=ease(U(u,0,5));g.fillStyle=grad(0,470,lerpC("#33406f","#7db3cf",d),lerpC("#e08a6a","#ffdfa6",d));g.fillRect(0,0,W,H);const sy=mix(470,300,d);glow(400,sy,420,"rgba(255,225,150,1)",.85);C(400,sy,58,"#fff3cf");
  g.fillStyle="#5b6a86";g.beginPath();g.moveTo(760,470);g.quadraticCurveTo(950,360,W,400);g.lineTo(W,470);g.fill();P([[1040,395],[1100,395],[1090,215],[1050,215]],"#f6efe0");for(let i=0;i<3;i++)P([[1042+i*1.5,370-i*56],[1098-i*1.5,370-i*56],[1096-i*1.5,345-i*56],[1044+i*1.5,345-i*56]],"#cf5b4c");R(1044,188,52,30,4,"#3e4862");P([[1038,190],[1102,190],[1070,160]],"#cf5b4c");C(1070,203,9,"#ffe9a8");for(let i=0;i<5;i++)R(1130+i*30,392-(i%2)*12,24,40,2,["#e8c9a0","#d99a80","#f0dcc0"][i%3]);
  g.fillStyle=grad(465,H,"#e9a77c","#3f7f96");g.fillRect(0,465,W,255);WAVE(t,500,5,140,.9,"rgba(86,150,166,.65)");for(let i=0;i<6;i++){const a=ease(U(u,1.5+i*.35,3.5+i*.35)),cs=["#f0b7a4","#f6dc8c","#a9d5c0","#c5b6e2","#f2c79a","#b5d3ef"];if(a>0){const x=880+(i%3)*130,y=545+Math.floor(i/3)*44;g.globalAlpha=a;at(x,y+Math.sin(t*1.7+i)*4,()=>{P([[-22,-14],[0,-62],[26,-14]],cs[i]);P([[-60,-26],[60,-26],[36,12],[-36,12]],cs[i]);P([[-60,-26],[-22,-16],[-36,12]],"rgba(0,0,0,.1)");P([[60,-26],[22,-16],[36,12]],"rgba(0,0,0,.16)")},Math.sin(t*1.5+i)*.04,.72);g.globalAlpha=1}}
  const x=mix(120,700,out(U(u,0,6.5)));boat(x,606+Math.sin(t*1.8)*5,1,Math.sin(t*1.4)*.05,.15*(1-d),.5);WAVE(t,634,7,170,1,"#35718a",1);for(let i=0;i<4;i++){const gx=300+u*70+i*64,gy=180+Math.sin(u*2+i)*22+i*14,f=Math.sin(t*8+i)*11;L([[gx-20,gy-f],[gx,gy],[gx+20,gy-f]],"#fbf7ec",5)}}
 for(const h of T.slice(1,-1)){const a=1-Math.abs(t-h)/.35;if(a>0){g.globalAlpha=cl(a);g.fillStyle="#0b0e18";g.fillRect(0,0,W,H);g.globalAlpha=1}}fadeIO(t,D)}
const FILMS={parcel:{dur:30,draw:parcel},cat:{dur:30,draw:cat},paper:{dur:48,draw:paper}};
