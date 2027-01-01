"use strict";
/* 音樂內容：軌道、和弦進行、場景、積木（loop）。要加積木、改節奏旋律，改這個檔就好。
   每塊積木都是 4 小節 × 16 格（十六分音符）= 64 格的 MIDI 音符，會自動配合目前的和弦進行。 */
const TRACKS=[
 {id:"drum",n:"鼓",en:"Drums",c:"#ff4d5e",i:"🥁",d:"衝勁和速度"},
 {id:"bass",n:"低音",en:"Bass",c:"#ff9a2e",i:"🌋",d:"重量和力道"},
 {id:"harm",n:"和聲",en:"Chords",c:"#b277ff",i:"🏰",d:"氣氛和情緒"},
 {id:"pulse",n:"律動",en:"Arp",c:"#27e0a0",i:"⚙️",d:"一直往前衝的感覺"},
 {id:"lead",n:"主旋律",en:"Lead",c:"#35b8ff",i:"⚔️",d:"大家會記住、會哼的那一條"},
 {id:"fx",n:"音效",en:"FX",c:"#ffe14d",i:"💥",d:"段落之間的爆點"}];
const TR=Object.fromEntries(TRACKS.map(t=>[t.id,t]));

const CH={Am:[9,0,4],F:[5,9,0],C:[0,4,7],G:[7,11,2],Dm:[2,5,9],E:[4,8,11],Em:[4,7,11],Bb:[10,2,5]};
const PROGS={
 hero:{n:"英雄",ch:["Am","F","C","G"],d:"熱血、往前衝"},
 epic:{n:"史詩",ch:["Am","F","Dm","E"],d:"大場面、決戰前"},
 dark:{n:"魔王",ch:["Am","Am","F","E"],d:"壓迫、危險"},
 fear:{n:"恐怖",ch:["Am","Bb","Am","E"],d:"不安、怪怪的"},
 adv:{n:"冒險",ch:["C","G","Am","F"],d:"明亮、出發"},
 calm:{n:"探索",ch:["C","Em","F","G"],d:"溫暖、開闊"}};

const STYLES={battle:"戰鬥",orch:"管弦",chip:"8-bit",calm:"探索",fear:"恐怖",elec:"電子"};
/* 場景：速度、和弦、舞台配色、推薦積木、示範編曲 [積木, 第幾格, 長度]（1 格 = 2 小節，共 8 格） */
const SCENES={
 battle:{n:"生存戰鬥",i:"⚔️",bpm:150,prog:"hero",st:["battle","orch"],sky:["#1a0508","#5c1220"],grid:"#ff3b4f",boss:["#8b2333","#d9414f","#ffd23f"],spr:"golem",d:"跑起來、打起來。快鼓＋弦樂連擊。",
  demo:[["p1",0,8],["b2",0,2],["x1",1,1],["d1",2,4],["b1",2,4],["h2",2,4],["l1",2,4],["x2",2,1],["d2",6,1],["h1",6,2],["b2",6,2],["x4",5,1],["x2",7,1]]},
 boss:{n:"魔王降臨",i:"👹",bpm:112,prog:"dark",st:["orch","battle"],sky:["#0c0418","#3b0f52"],grid:"#b13bff",boss:["#3f1a63","#8b3bd1","#ff4d5e"],spr:"demon",d:"慢一點反而更可怕。低音銅管＋合唱＋大鼓。",
  demo:[["h3",0,2],["x7",0,1],["d5",1,3],["b2",0,2],["x1",3,1],["d1",4,3],["b7",2,5],["h2",4,3],["p1",2,5],["l6",2,2],["l1",4,3],["x2",4,1],["h3",7,1],["x2",7,1]]},
 chip:{n:"像素闖關",i:"👾",bpm:138,prog:"adv",st:["chip","elec"],sky:["#06102b","#123a7a"],grid:"#2fd0ff",boss:["#1c7a4a","#38d67a","#ffe14d"],spr:"slime",d:"復古遊戲機的聲音，跳跳跳。",
  demo:[["p2",0,8],["d4",1,3],["b4",1,7],["l2",2,3],["x8",1,1],["h5",4,4],["d3",5,2],["l3",5,2],["x1",4,1],["x8",7,1]]},
 calm:{n:"方塊世界探索",i:"⛏️",bpm:88,prog:"calm",st:["calm","orch"],sky:["#12345a","#e58f62"],grid:"#7be0a0",boss:["#4d7d4a","#7fbf6a","#ffffff"],spr:"golem",d:"蓋房子、看日出。樂器少少的，留很多空間。",
  demo:[["h6",0,8],["p5",2,4],["l5",2,2],["b6",4,3],["d6",4,3],["l4",4,3],["p4",6,2],["x6",0,1]]},
 cave:{n:"黑暗洞穴",i:"🕷️",bpm:76,prog:"fear",st:["fear"],sky:["#020608","#0c2a2c"],grid:"#2f8f86",boss:["#17323a","#2f6f70","#ff3b3b"],spr:"demon",d:"聽得到自己的心跳。安靜也是一種音樂。",
  demo:[["x6",0,2],["b5",0,3],["d7",1,2],["h7",2,2],["p8",2,2],["l8",3,3],["x4",4,1],["x7",5,1],["h7",5,3],["d7",6,2]]},
 win:{n:"勝利結算",i:"🏆",bpm:126,prog:"adv",st:["orch","calm"],sky:["#2a1a02","#a8690c"],grid:"#ffd23f",boss:["#a86f10","#ffc93d","#ffffff"],spr:"slime",d:"贏了！銅管、鐘琴、大合唱。",
  demo:[["x4",0,1],["d5",0,1],["l1",1,4],["h1",1,4],["d2",1,5],["b6",1,6],["p4",3,4],["h3",5,3],["l7",5,2],["x2",1,1],["x2",7,1]]}};

/* 鼓：每一行一種鼓，16 格一小節，| 換小節（x 重、o 輕），不足 4 小節會重複 */
const KIT={kick:["大鼓",36],snare:["小鼓",38],hat:["腳踏鈸",42],ohat:["開鈸",46],clap:["拍手",39],crash:["銅鈸",49],taiko:["太鼓",41],taikoS:["太鼓邊",45],bd:["管弦大鼓",35],tenor:["中鼓",47],msn:["軍鼓",40],msr:["軍鼓輕",37],clash:["對鈸",57],ck:["像素大鼓",36],cs:["像素小鼓",38],ch:["像素鈸",42],shk:["沙鈴",70],tick:["滴答",76],heart:["心跳",35]};

/* 音高積木的寫法：「音_長度」，長度以十六分音符計，r 是休止，+ 是同時
   m:"root" 數字＝離和弦根音幾個音階音（0 根音、2 三音、4 五音、7 高八度）
   m:"abs"  數字＝離 lo 這個音幾個音階音；重拍會自動貼到和弦音，所以換和弦也好聽
   m:"v"    v ＝這個和弦，用最近的位置 */
const LOOPS=[
 {id:"d1",t:"drum",n:"太鼓戰場",st:"battle",k:{taiko:"x..x..x.x..x..x.|x..x..x.x.x.xxxx",taikoS:"..o.o..o..o.o..o",bd:"x...............",clash:"x...............|................|................|................"}},
 {id:"d2",t:"drum",n:"搖滾猛攻",st:"battle",k:{kick:"x.x...x.x.x...x.|x.x...x.x.x.xxxx",snare:"....x.......x...|....x.......x.xx",hat:"x.o.x.o.x.o.x.o.",crash:"x...............|................|................|................"}},
 {id:"d3",t:"drum",n:"電子重拍",st:"elec",k:{kick:"x...x...x...x...",clap:"....x.......x...",ohat:"..x...x...x...x.",hat:"o.ooo.ooo.ooo.oo"}},
 {id:"d4",t:"drum",n:"像素鼓機",st:"chip",k:{ck:"x..x..x.x..x....|x..x..x.x.x.x...",cs:"....x.......x...|....x.......x.xx",ch:"x.x.x.x.x.x.x.x."}},
 {id:"d5",t:"drum",n:"軍隊行進",st:"orch",k:{msn:"x..xx.x.x..xx.x.|x..xx.x.xxxxx.x.",msr:".oo..o.o.oo..o.o",bd:"x.......x......."}},
 {id:"d6",t:"drum",n:"散步輕打",st:"calm",k:{shk:"o.x.o.x.o.x.o.x.",kick:"o.........o.....",tick:"....o.......o..."}},
 {id:"d7",t:"drum",n:"心跳",st:"fear",k:{heart:"x..o............"}},
 {id:"d8",t:"drum",n:"重踏慢搖",st:"elec",k:{kick:"x.....x...x.....|x.....x...x..x..",snare:"........x.......",hat:"x.x.x.xxx.x.x.xx|x.x.xxxxx.x.xxxx"}},

 {id:"b1",t:"bass",n:"狂奔低音",st:"battle",ins:"acid",m:"root",lo:33,p:["0_2 0_2 0_2 0_2 0_2 0_2 0_2 0_2","0_2 0_2 0_2 0_2 0_2 0_2 4_2 6_2"]},
 {id:"b2",t:"bass",n:"大提琴長弓",st:"orch",ins:"str",m:"root",lo:36,p:["0+7_16"]},
 {id:"b3",t:"bass",n:"電流低音",st:"elec",ins:"acid",m:"root",lo:33,p:["0_1 r_1 0_1 7_1 r_1 0_1 0_1 r_1 0_1 r_1 7_1 0_1 r_1 0_1 6_1 7_1"]},
 {id:"b4",t:"bass",n:"像素低音",st:"chip",ins:"tri",m:"root",lo:40,p:["0_2 7_2 0_2 7_2 0_2 7_2 4_2 7_2"]},
 {id:"b5",t:"bass",n:"地底轟鳴",st:"fear",ins:"sub",m:"root",lo:28,p:["0_15 r_1"]},
 {id:"b6",t:"bass",n:"撥弦散步",st:"calm",ins:"pizz",m:"root",lo:36,p:["0_4 4_4 7_4 4_4","0_4 4_4 7_4 2_4"]},
 {id:"b7",t:"bass",n:"魔王腳步",st:"orch",ins:"brsL",m:"root",lo:33,p:["0_3 r_3 0_2 0_3 r_5","0_3 r_3 0_2 0_2 1_2 2_2 4_2"]},
 {id:"b8",t:"bass",n:"定音鼓",st:"battle",ins:"timp",m:"root",lo:40,p:["0_4 r_2 0_2 0_4 4_4","0_4 r_2 0_2 0_1 0_1 0_1 0_1 0_1 0_1 0_1 0_1"]},

 {id:"h1",t:"harm",n:"弦樂大海",st:"orch",ins:"str",m:"v",lo:57,p:["v_16"]},
 {id:"h2",t:"harm",n:"銅管重擊",st:"battle",ins:"brsS",m:"v",lo:53,p:["v_3 r_3 v_2 r_4 v_2 r_2","v_3 r_3 v_2 r_2 v_2 v_2 v_2"]},
 {id:"h3",t:"harm",n:"神殿合唱",st:"orch",ins:"choir",m:"v",lo:57,p:["v_16"]},
 {id:"h4",t:"harm",n:"破壞吉他",st:"battle",ins:"gtr",m:"root",lo:40,p:["0+4+7_2 0+4+7_1 0+4+7_1 0+4+7_2 r_2 0+4+7_2 0+4+7_1 0+4+7_1 0+4+7_4"]},
 {id:"h5",t:"harm",n:"太空光幕",st:"elec",ins:"pad",m:"v",lo:57,p:["v_16"]},
 {id:"h6",t:"harm",n:"溫柔鋼琴",st:"calm",ins:"pno",m:"root",lo:48,p:["0_4 4_4 7+9_4 4_4","0_4 4_4 7+9+11_8"]},
 {id:"h7",t:"harm",n:"發抖弦樂",st:"fear",ins:"trm",m:"v",lo:64,p:["v_16"]},
 {id:"h8",t:"harm",n:"法國號山谷",st:"calm",ins:"hn",m:"v",lo:50,p:["v_14 r_2"]},

 {id:"p1",t:"pulse",n:"弦樂連擊",st:"battle",ins:"spic",m:"root",lo:52,p:["0_1 0_1 7_1 0_1 0_1 9_1 0_1 0_1 7_1 0_1 0_1 9_1 0_1 7_1 4_1 2_1"]},
 {id:"p2",t:"pulse",n:"像素琶音",st:"chip",ins:"sqr",m:"root",lo:64,p:["0_1 2_1 4_1 7_1 0_1 2_1 4_1 7_1 0_1 2_1 4_1 7_1 9_1 7_1 4_1 2_1"]},
 {id:"p3",t:"pulse",n:"霓虹琶音",st:"elec",ins:"pluck",m:"root",lo:57,p:["0_1 r_1 4_1 7_1 r_1 9_1 7_1 r_1 4_1 r_1 7_1 11_1 r_1 9_1 7_1 4_1"]},
 {id:"p4",t:"pulse",n:"水晶鐘琴",st:"calm",ins:"glk",m:"root",lo:76,p:["0_2 4_2 7_4 r_2 4_2 2_4","7_4 4_4 r_8"]},
 {id:"p5",t:"pulse",n:"豎琴流水",st:"calm",ins:"hrp",m:"root",lo:48,p:["0_2 4_2 7_2 9_2 11_2 9_2 7_2 4_2"]},
 {id:"p6",t:"pulse",n:"低弦馬達",st:"orch",ins:"spic",m:"root",lo:40,p:["0_2 0_1 0_1 0_2 0_1 0_1 0_2 0_1 0_1 2_2 1_2"]},
 {id:"p7",t:"pulse",n:"偷偷摸摸",st:"orch",ins:"pizz",m:"root",lo:57,p:["0_2 r_2 4_2 r_2 2_2 r_2 4_2 7_2","0_2 r_2 4_2 r_2 2_2 1_2 0_2 r_2"]},
 {id:"p8",t:"pulse",n:"詭異時鐘",st:"fear",ins:"glk",m:"root",lo:76,p:["0_4 r_4 4_4 r_4","0_4 r_4 3_4 r_4"]},

 {id:"l1",t:"lead",n:"英雄小號",st:"orch",ins:"tpt",m:"abs",lo:69,p:["4_3 6_1 4_4 7_8","9_6 7_2 5_8","4_3 6_1 4_4 6_8","8_2 9_2 8_2 7_2 6_4 3_4"]},
 {id:"l2",t:"lead",n:"像素勇者",st:"chip",ins:"sqr",m:"abs",lo:72,p:["7_2 8_2 5_2 3_2 4_4 7_4","6_2 8_2 5_2 3_2 4_4 6_4","7_2 5_4 6_2 5_8","7_2 8_2 5_2 3_2 5_4 7_4"]},
 {id:"l3",t:"lead",n:"雷射主奏",st:"elec",ins:"saw",m:"abs",lo:69,p:["4_2 2_4 4_2 7_8","5_2 2_4 4_2 5_8","4_2 2_4 4_2 6_8","6_4 3_4 r_8"]},
 {id:"l4",t:"lead",n:"小提琴之歌",st:"calm",ins:"str",m:"abs",lo:69,p:["4_6 8_2 9_8","8_4 6_4 r_8","5_6 8_2 9_8","8_2 6_4 5_2 3_8"]},
 {id:"l5",t:"lead",n:"長笛微風",st:"calm",ins:"fl",m:"abs",lo:72,p:["2_4 0_4 r_8","-1_6 0_2 -1_8","0_6 4_2 5_8","1_4 -1_4 r_8"]},
 {id:"l6",t:"lead",n:"魔王主題",st:"battle",ins:"brsL",m:"abs",lo:45,p:["4_6 3_2 2_8","4_4 7_4 r_8","5_6 3_2 2_8","4_4 4_4 r_8"]},
 {id:"l7",t:"lead",n:"吉他獨奏",st:"battle",ins:"gtrL",m:"abs",lo:69,p:["4_2 5_2 3_2 4_2 2_4 0_4","0_6 3_2 2_8","4_2 5_2 3_2 4_2 2_4 2_4","1_4 3_4 r_8"]},
 {id:"l8",t:"lead",n:"壞掉的音樂盒",st:"fear",ins:"glk",m:"abs",lo:81,p:["4_4 2_4 4_4 2_4","3_4 1_4 5_4 1_4","4_4 2_4 r_8","4_4 1_4 4_4 1_4"]},

 {id:"x1",t:"fx",n:"蓄力上升",en:"Riser",st:"elec",fx:"riser"},
 {id:"x2",t:"fx",n:"大爆炸",en:"Impact",st:"battle",fx:"impact"},
 {id:"x3",t:"fx",n:"墜落",en:"Downer",st:"elec",fx:"down"},
 {id:"x4",t:"fx",n:"倒轉銅鈸",en:"Reverse",st:"orch",fx:"rev"},
 {id:"x5",t:"fx",n:"雷射掃射",en:"Laser",st:"chip",fx:"laser"},
 {id:"x6",t:"fx",n:"冷風",en:"Wind",st:"fear",fx:"wind"},
 {id:"x7",t:"fx",n:"末日號角",en:"Braam",st:"battle",fx:"braam"},
 {id:"x8",t:"fx",n:"升級！",en:"Level up",st:"chip",fx:"up"}];
const LOOP=Object.fromEntries(LOOPS.map(l=>[l.id,l]));
/* 關卡用來判斷「算不算」：看實際樂器，不只看標籤 */
const ORCH_INS=["str","trm","spic","pizz","tpt","hn","brsS","brsL","fl","hrp","glk","timp"],ORCH_DRUM=["taiko","taikoS","bd","tenor","msn","msr","clash"];
const drumsOf=l=>l.k?Object.keys(l.k):l.kit?[...new Set(l.notes.map(n=>n.p))]:[];
const COUNT={orch:l=>l.st==="orch"||ORCH_INS.includes(l.ins)||drumsOf(l).some(d=>ORCH_DRUM.includes(d)),
 calm:l=>l.st==="calm"||["pno","hrp","fl","hn","glk","pad"].includes(l.ins)&&l.st!=="fear"||l.id==="h1"||l.id==="b2",
 fear:l=>l.st==="fear"||["trm","sub"].includes(l.ins)||["h3","x7","p7"].includes(l.id)};
const BRASS=["tpt","hn","brsS","brsL"],STRINGS=["str","trm","spic","pizz"];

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
 if(loop.notes)return loop.kit||loop.prog===prog?loop.notes:morph(loop.notes,loop.prog,prog);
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
