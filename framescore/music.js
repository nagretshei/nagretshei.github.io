"use strict";
/* 音樂內容：軌道、和弦進行、場景、積木（loop）。要加積木、改節奏旋律，改這個檔就好。
   每塊積木都是 4 小節 × 16 格（十六分音符）= 64 格的 MIDI 音符，會自動配合目前的和弦進行。 */
const TRACKS=[
 {id:"drum",n:"鼓",en:"Drums",c:"#e8705f",i:"",d:"腳步、心跳、往前走的力量"},
 {id:"bass",n:"低音",en:"Bass",c:"#e39a45",i:"",d:"重量和力道"},
 {id:"harm",n:"和聲",en:"Chords",c:"#a58be0",i:"",d:"氣氛和情緒"},
 {id:"pulse",n:"律動",en:"Arp",c:"#58bd95",i:"",d:"一直往前衝的感覺"},
 {id:"lead",n:"主旋律",en:"Lead",c:"#5aa9e0",i:"",d:"大家會記住、會哼的那一條"},
 {id:"fx",n:"音效",en:"FX",c:"#dcc457",i:"",d:"畫面上的聲音"}];
const TR=Object.fromEntries(TRACKS.map(t=>[t.id,t]));

const CH={Am:[9,0,4],F:[5,9,0],C:[0,4,7],G:[7,11,2],Dm:[2,5,9],E:[4,8,11],Em:[4,7,11],Bb:[10,2,5]};
const PROGS={
 hero:{n:"英雄",ch:["Am","F","C","G"],d:"熱血、往前衝"},
 epic:{n:"史詩",ch:["Am","F","Dm","E"],d:"大場面、決戰前"},
 dark:{n:"魔王",ch:["Am","Am","F","E"],d:"壓迫、危險"},
 fear:{n:"恐怖",ch:["Am","Bb","Am","E"],d:"不安、怪怪的"},
 adv:{n:"冒險",ch:["C","G","Am","F"],d:"明亮、出發"},
 calm:{n:"開闊",ch:["C","Em","F","G"],d:"溫暖、開闊"},
 sad:{n:"失落",ch:["Am","Em","F","Em"],d:"往下沉、想念"},
 home:{n:"安穩",ch:["C","F","C","G"],d:"單純、安心"}};

const STYLES={battle:"強烈",orch:"管弦",chip:"8-bit",calm:"溫柔",fear:"不安",elec:"電子",film:"主題"};
/* 鼓：每一行一種鼓，16 格一小節，| 換小節（x 重、o 輕），不足 4 小節會重複 */
const KIT={kick:["大鼓",36],snare:["小鼓",38],hat:["腳踏鈸",42],ohat:["開鈸",46],clap:["拍手",39],crash:["銅鈸",49],taiko:["太鼓",41],taikoS:["太鼓邊",45],bd:["管弦大鼓",35],tenor:["中鼓",47],msn:["軍鼓",40],msr:["軍鼓輕",37],clash:["對鈸",57],ck:["像素大鼓",36],cs:["像素小鼓",38],ch:["像素鈸",42],shk:["沙鈴",70],tick:["滴答",76],heart:["心跳",35]};

/* 音高積木的寫法：「音_長度」，長度以十六分音符計，r 是休止，+ 是同時
   m:"root" 數字＝離和弦根音幾個音階音（0 根音、2 三音、4 五音、7 高八度）
   m:"abs"  數字＝離 lo 這個音幾個音階音；重拍會自動貼到和弦音，所以換和弦也好聽
   m:"v"    v ＝這個和弦，用最近的位置 */
/* 角色主題：每小節都用同一個「長短—長」的節奏開頭，只用五聲音階，放在各種和弦上都不必改音。[第幾格, 長度, 音高] */
const THEME=[[0,3,72],[3,1,74],[4,4,76],[8,8,79], [16,3,81],[19,1,79],[20,4,76],[24,8,74], [32,3,72],[35,1,74],[36,4,76],[40,8,79], [48,3,81],[51,1,79],[52,4,74],[56,8,72]].map(([s,l,p])=>({s,l,p,v:s%16===0||l>=8?1:.85}));
const LOOPS=[
 {id:"d1",t:"drum",n:"太鼓",st:"battle",k:{taiko:"x..x..x.x..x..x.|x..x..x.x.x.xxxx",taikoS:"..o.o..o..o.o..o",bd:"x...............",clash:"x...............|................|................|................"}},
 {id:"d2",t:"drum",n:"搖滾鼓組",st:"battle",k:{kick:"x.x...x.x.x...x.|x.x...x.x.x.xxxx",snare:"....x.......x...|....x.......x.xx",hat:"x.o.x.o.x.o.x.o.",crash:"x...............|................|................|................"}},
 {id:"d3",t:"drum",n:"電子重拍",st:"elec",k:{kick:"x...x...x...x...",clap:"....x.......x...",ohat:"..x...x...x...x.",hat:"o.ooo.ooo.ooo.oo"}},
 {id:"d4",t:"drum",n:"8-bit 鼓",st:"chip",k:{ck:"x..x..x.x..x....|x..x..x.x.x.x...",cs:"....x.......x...|....x.......x.xx",ch:"x.x.x.x.x.x.x.x."}},
 {id:"d5",t:"drum",n:"行進小鼓",st:"orch",k:{msn:"x..xx.x.x..xx.x.|x..xx.x.xxxxx.x.",msr:".oo..o.o.oo..o.o",bd:"x.......x......."}},
 {id:"d6",t:"drum",n:"散步輕打",st:"calm",k:{shk:"o.x.o.x.o.x.o.x.",kick:"o.........o.....",tick:"....o.......o..."}},
 {id:"d7",t:"drum",n:"心跳",st:"fear",k:{heart:"x..o............"}},
 {id:"d8",t:"drum",n:"重踏慢搖",st:"elec",k:{kick:"x.....x...x.....|x.....x...x..x..",snare:"........x.......",hat:"x.x.x.xxx.x.x.xx|x.x.xxxxx.x.xxxx"}},

 {id:"b1",t:"bass",n:"急促低音",st:"battle",ins:"acid",m:"root",lo:33,p:["0_2 0_2 0_2 0_2 0_2 0_2 0_2 0_2","0_2 0_2 0_2 0_2 0_2 0_2 4_2 6_2"]},
 {id:"b2",t:"bass",n:"大提琴長弓",st:"orch",ins:"str",m:"root",lo:36,p:["0+7_16"]},
 {id:"b3",t:"bass",n:"電流低音",st:"elec",ins:"acid",m:"root",lo:33,p:["0_1 r_1 0_1 7_1 r_1 0_1 0_1 r_1 0_1 r_1 7_1 0_1 r_1 0_1 6_1 7_1"]},
 {id:"b4",t:"bass",n:"8-bit 低音",st:"chip",ins:"tri",m:"root",lo:40,p:["0_2 7_2 0_2 7_2 0_2 7_2 4_2 7_2"]},
 {id:"b5",t:"bass",n:"低沉長音",st:"fear",ins:"sub",m:"root",lo:28,p:["0_15 r_1"]},
 {id:"b6",t:"bass",n:"撥弦散步",st:"calm",ins:"pizz",m:"root",lo:36,p:["0_4 4_4 7_4 4_4","0_4 4_4 7_4 2_4"]},
 {id:"b7",t:"bass",n:"沉重銅管",st:"orch",ins:"brsL",m:"root",lo:33,p:["0_3 r_3 0_2 0_3 r_5","0_3 r_3 0_2 0_2 1_2 2_2 4_2"]},
 {id:"b8",t:"bass",n:"定音鼓",st:"battle",ins:"timp",m:"root",lo:40,p:["0_4 r_2 0_2 0_4 4_4","0_4 r_2 0_2 0_1 0_1 0_1 0_1 0_1 0_1 0_1 0_1"]},

 {id:"h1",t:"harm",n:"弦樂鋪底",st:"orch",ins:"str",m:"v",lo:57,p:["v_16"]},
 {id:"h2",t:"harm",n:"銅管重擊",st:"battle",ins:"brsS",m:"v",lo:53,p:["v_3 r_3 v_2 r_4 v_2 r_2","v_3 r_3 v_2 r_2 v_2 v_2 v_2"]},
 {id:"h3",t:"harm",n:"合唱",st:"orch",ins:"choir",m:"v",lo:57,p:["v_16"]},
 {id:"h4",t:"harm",n:"破音吉他",st:"battle",ins:"gtr",m:"root",lo:40,p:["0+4+7_2 0+4+7_1 0+4+7_1 0+4+7_2 r_2 0+4+7_2 0+4+7_1 0+4+7_1 0+4+7_4"]},
 {id:"h5",t:"harm",n:"合成器鋪底",st:"elec",ins:"pad",m:"v",lo:57,p:["v_16"]},
 {id:"h6",t:"harm",n:"溫柔鋼琴",st:"calm",ins:"pno",m:"root",lo:48,p:["0_4 4_4 7+9_4 4_4","0_4 4_4 7+9+11_8"]},
 {id:"h7",t:"harm",n:"弦樂顫音",st:"fear",ins:"trm",m:"v",lo:64,p:["v_16"]},
 {id:"h8",t:"harm",n:"法國號",st:"calm",ins:"hn",m:"v",lo:50,p:["v_14 r_2"]},

 {id:"p1",t:"pulse",n:"弦樂連擊",st:"battle",ins:"spic",m:"root",lo:52,p:["0_1 0_1 7_1 0_1 0_1 9_1 0_1 0_1 7_1 0_1 0_1 9_1 0_1 7_1 4_1 2_1"]},
 {id:"p2",t:"pulse",n:"8-bit 琶音",st:"chip",ins:"sqr",m:"root",lo:64,p:["0_1 2_1 4_1 7_1 0_1 2_1 4_1 7_1 0_1 2_1 4_1 7_1 9_1 7_1 4_1 2_1"]},
 {id:"p3",t:"pulse",n:"霓虹琶音",st:"elec",ins:"pluck",m:"root",lo:57,p:["0_1 r_1 4_1 7_1 r_1 9_1 7_1 r_1 4_1 r_1 7_1 11_1 r_1 9_1 7_1 4_1"]},
 {id:"p4",t:"pulse",n:"鐘琴",st:"calm",ins:"glk",m:"root",lo:76,p:["0_2 4_2 7_4 r_2 4_2 2_4","7_4 4_4 r_8"]},
 {id:"p5",t:"pulse",n:"豎琴流水",st:"calm",ins:"hrp",m:"root",lo:48,p:["0_2 4_2 7_2 9_2 11_2 9_2 7_2 4_2"]},
 {id:"p6",t:"pulse",n:"低弦短弓",st:"orch",ins:"spic",m:"root",lo:40,p:["0_2 0_1 0_1 0_2 0_1 0_1 0_2 0_1 0_1 2_2 1_2"]},
 {id:"p7",t:"pulse",n:"躡手躡腳撥弦",st:"orch",ins:"pizz",m:"root",lo:57,p:["0_2 r_2 4_2 r_2 2_2 r_2 4_2 7_2","0_2 r_2 4_2 r_2 2_2 1_2 0_2 r_2"]},
 {id:"p8",t:"pulse",n:"詭異時鐘",st:"fear",ins:"glk",m:"root",lo:76,p:["0_4 r_4 4_4 r_4","0_4 r_4 3_4 r_4"]},

 {id:"l1",t:"lead",n:"小號旋律",st:"orch",ins:"tpt",m:"abs",lo:69,p:["0_6 0_2 4_6 3_2","2_8 0_4 1_4","4_6 4_2 6_6 5_2","4_12 r_4"]},
 {id:"l2",t:"lead",n:"8-bit 旋律",st:"chip",ins:"sqr",m:"abs",lo:72,p:["4_2 4_2 r_2 4_2 r_2 2_2 4_4","6_4 r_4 3_4 r_4","4_4 2_2 r_2 0_4 3_2 5_2","4_2 6_2 7_4 5_4 r_4"]},
 {id:"l3",t:"lead",n:"合成器旋律",st:"elec",ins:"saw",m:"abs",lo:69,p:["4_3 4_3 2_2 4_3 5_3 7_2","5_6 4_2 2_8","4_3 4_3 5_2 7_3 8_3 9_2","8_12 r_4"]},
 {id:"l4",t:"lead",n:"小提琴旋律",st:"calm",ins:"str",m:"abs",lo:69,p:["2_12 4_4","3_12 1_4","0_8 2_8","4_14 r_2"]},
 {id:"l5",t:"lead",n:"長笛旋律",st:"calm",ins:"fl",m:"abs",lo:72,p:["2_6 4_2 5_4 4_4","2_12 r_4","3_6 5_2 7_4 5_4","4_12 r_4"]},
 {id:"l6",t:"lead",n:"低音銅管旋律",st:"battle",ins:"brsL",m:"abs",lo:45,p:["0_6 0_2 1_4 0_4","-1_8 0_8","2_6 2_2 3_4 2_4","1_4 -1_4 -3_8"]},
 {id:"l7",t:"lead",n:"電吉他旋律",st:"battle",ins:"gtrL",m:"abs",lo:69,p:["4_2 5_2 7_4 5_2 4_2 2_4","0_2 2_2 4_2 5_2 4_8","7_2 6_2 5_2 4_2 5_2 4_2 2_2 0_2","1_4 3_4 4_8"]},
 {id:"l8",t:"lead",n:"音樂盒",st:"fear",ins:"glk",m:"abs",lo:81,p:["0_4 2_4 4_4 2_4","3_8 r_8","0_4 2_4 4_4 6_4","5_8 r_8"]},

 {id:"m1",t:"lead",n:"主題",st:"film",ins:"fl",prog:"home",notes:THEME},
 {id:"m2",t:"lead",n:"主題（鋼琴）",st:"film",ins:"pno",prog:"home",notes:THEME},
 {id:"h9",t:"harm",n:"鋼琴長和弦",st:"calm",ins:"pno",m:"v",lo:55,p:["v_16"]}];
const LOOP=Object.fromEntries(LOOPS.map(l=>[l.id,l]));
/* ===== 積木 → 音符 ===== */
const WHITE=[0,2,4,5,7,9,11];
const mod=(a,b)=>((a%b)+b)%b;
const alter=(m,ch)=>{const p=mod(m,12);return ch==="E"&&p===7?m+1:ch==="Bb"&&p===11?m-1:m};      // 只有 E 和 B♭ 和弦會用到黑鍵
const scaleAt=(i,ch)=>alter(12*Math.floor(i/7)+WHITE[mod(i,7)],ch);                                // 第 i 個白鍵
const whiteIdx=m=>{const p=mod(m,12);let k=WHITE.indexOf(p);if(k<0)k=WHITE.indexOf(mod(p+(p===10?1:-1),12));return Math.floor(m/12)*7+k};
const inChord=(m,ch)=>CH[ch].includes(mod(m,12));
const inScale=(m,ch)=>{const p=mod(m,12);return ch==="E"?p!==7&&(p===8||WHITE.includes(p)):ch==="Bb"?p!==11&&(p===10||WHITE.includes(p)):WHITE.includes(p)};
const RC=new Map();
function render(loop,prog){
 if(loop.fx)return[];
 if(loop.notes){if(loop.kit||loop.prog===prog)return loop.notes;
  if(loop.t!=="lead")return morph(loop.notes,loop.prog,prog);
  const B=PROGS[prog].ch;return B.some(c=>c==="E"||c==="Bb")?loop.notes.map(n=>({...n,p:alter(n.p,B[(n.s>>4)&3])})):loop.notes}   // 主旋律不跟著和弦改音，否則就不是同一條旋律了
 const key=loop.id+prog;if(RC.has(key))return RC.get(key);const out=[];
 if(loop.k){for(const d in loop.k){const bars=loop.k[d].split("|");for(let b=0;b<4;b++)[...bars[b%bars.length]].forEach((c,i)=>{if(c==="x"||c==="o")out.push({s:b*16+i,l:1,p:d,v:c==="x"?1:.5})})}}
 else for(let b=0;b<4;b++){const ch=PROGS[prog].ch[b],root=loop.lo+mod(CH[ch][0]-loop.lo,12),ri=whiteIdx(root);let s=0;
  for(const tk of loop.p[b%loop.p.length].split(" ")){const[a,len]=tk.split("_"),l=+len;
   if(a!=="r"){let ps;if(a==="v")ps=CH[ch].map(c=>loop.lo+mod(c-loop.lo,12));
    else if(loop.m==="root")ps=a.split("+").map(x=>+x===0?root:scaleAt(ri+ +x,ch));
    else{let i=whiteIdx(loop.lo)+ +a,m=scaleAt(i,ch);if((s%4===0||l>=4)&&!inChord(m,ch)){const dn=scaleAt(i-1,ch),up=scaleAt(i+1,ch);m=inChord(dn,ch)?dn:inChord(up,ch)?up:m}ps=[m]}
    ps.forEach(p=>out.push({s:b*16+s,l,p,v:s%4===0?1:.8}))}
   s+=l}}
 RC.set(key,out);return out}
/* 自己寫的積木換到別的和弦進行：和弦音對到最近的和弦音，其他音留在音階裡 */
function morph(notes,from,to){return notes.map(n=>{const b=n.s>>4,A=PROGS[from].ch[b],B=PROGS[to].ch[b];if(A===B)return n;let p=n.p;
 if(inChord(p,A)){for(let d=0;d<4;d++){if(inChord(p-d,B)){p-=d;break}if(inChord(p+d,B)){p+=d;break}}}else if(!inScale(p,B))p+=inScale(p-1,B)?-1:1;return{...n,p}})}

/* ===== 情緒：一張卡片＝一組配好的音樂。v 是不同配法，寫 [軌道積木...]；要改音樂改這裡就好 ===== */
const MOODS={
 walk:{n:"輕快",d:"散步、日常、開場",bpm:120,prog:"home",c:"#8fbf6a",v:[["b6","d6","p7"],["b6","d6","h9","l5"]]},
 wonder:{n:"好奇",d:"發現、注視、夢幻",bpm:88,prog:"calm",c:"#63b7c9",v:[["p5","h1"],["p4","h5","b2"]]},
 play:{n:"俏皮",d:"惡作劇、跳躍、偷偷來",bpm:126,prog:"adv",c:"#e0b34f",v:[["p7","b6","d6"],["p2","b4","d4"]]},
 warm:{n:"溫柔",d:"陪伴、擁抱、回憶",bpm:76,prog:"calm",c:"#e09a6f",v:[["h6","b2"],["h8","p5","l4"]]},
 sad:{n:"失落",d:"跌倒、分離、孤單",bpm:63,prog:"sad",c:"#6f86c9",v:[["h6"],["h9","l4"]]},
 tense:{n:"緊張",d:"等待、危機、倒數",bpm:132,prog:"epic",c:"#d9775b",v:[["p6","h7"],["p1","b2","d7"]]},
 dark:{n:"不安",d:"黑暗、懸疑、陌生",bpm:72,prog:"fear",c:"#7c6a9c",v:[["b5","h7"],["b5","p8","l8"]]},
 chase:{n:"追逐",d:"奔跑、打鬥、高速",bpm:150,prog:"hero",c:"#d6505f",v:[["d1","b2","p1"],["d2","b1","h2"]]},
 joy:{n:"歡喜",d:"成功、重逢、慶祝",bpm:126,prog:"adv",c:"#e6c64c",v:[["h1","b6","p4","d5"],["h1","b8","l1","d5"]]},
 none:{n:"安靜",d:"不放音樂，讓畫面說話",bpm:120,prog:"home",c:"#6b6e78",v:[[]]}};
/* ===== 點狀音效。len 秒數；pre＝聲音要「結束」在對點上（例如上揚） ===== */
const HITS={
 star:{n:"星光",d:"閃亮、魔法",len:1.6},chord:{n:"亮相和弦",d:"重要時刻",len:2.5},bonk:{n:"碰撞",d:"落地、撞到",len:.8},boom:{n:"重擊",d:"大衝擊",len:2.2},
 boing:{n:"彈跳",d:"跳起來",len:.6},slide:{n:"滑落",d:"掉下去",len:1},pluck:{n:"輕點",d:"眨眼、小動作",len:.5},rise:{n:"上揚",d:"結束在對點",len:1.6,pre:true},swell:{n:"倒轉銅鈸",d:"結束在對點",len:2.2,pre:true}};
/* ===== 自己做音效的起點：f0 起音 Hz、f1 收音 Hz、len 秒、nz 沙沙聲 0–1、wob 抖動 0–1 ===== */
const SYN={
 step:{n:"腳步",f0:170,f1:70,len:.12,nz:.55,wob:0},jump:{n:"跳躍",f0:240,f1:780,len:.34,nz:.04,wob:.1},land:{n:"落地",f0:210,f1:70,len:.24,nz:.35,wob:0},
 fall:{n:"跌倒",f0:150,f1:40,len:.6,nz:.55,wob:0},spark:{n:"星光",f0:1500,f1:2600,len:.9,nz:0,wob:.7},whoosh:{n:"揮動",f0:500,f1:1800,len:.4,nz:1,wob:0}};
