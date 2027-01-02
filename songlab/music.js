"use strict";
/* 音樂內容：風格、和弦、積木（loop）、鼓。要換音樂改這個檔就好。素材是 8 小節，一小節 16 格 */
const TRK=[{id:"lead",n:"旋律",en:"Melody",c:"#62bde6"},{id:"harm",n:"和弦",en:"Chords",c:"#b99df0"},{id:"pulse",n:"點綴",en:"Arp",c:"#63c9a0"},{id:"bass",n:"低音",en:"Bass",c:"#f2a05f"},{id:"drum",n:"鼓",en:"Drums",c:"#ee7383"}];
const ALLT=TRK,T_=Object.fromEntries(TRK.map(t=>[t.id,t])),BACK=["harm","pulse","bass","drum"];
/* 和弦：t 三和弦、x 加上去的顏色音（七音、九音）、s 顯示的全名 */
const CHD={C:{t:[0,4,7],x:[11,2],s:"Cmaj7",c:"#f0b65a"},Dm:{t:[2,5,9],x:[0,4],s:"Dm7",c:"#7aa7e8"},Em:{t:[4,7,11],x:[2],s:"Em7",c:"#8f96ea"},F:{t:[5,9,0],x:[4,7],s:"Fmaj7",c:"#ec8f6a"},G:{t:[7,11,2],x:[5,9],s:"G9",c:"#e8cf62"},Am:{t:[9,0,4],x:[7,11],s:"Am7",c:"#6fb8d8"},E:{t:[4,8,11],x:[2],s:"E7",c:"#d77fb4"}};
const CH=Object.fromEntries(Object.entries(CHD).map(([k,v])=>[k,v.t]));
const WHITE=[0,2,4,5,7,9,11],mod=(a,b)=>((a%b)+b)%b,NN=["C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B"];
// ---- dice.js 會用到 ----
const alter=(m,ch)=>ch==="E"&&mod(m,12)===7?m+1:m,scaleAt=(i,ch)=>alter(12*Math.floor(i/7)+WHITE[mod(i,7)],ch);
const whiteIdx=m=>{const p=mod(m,12);let k=WHITE.indexOf(p);if(k<0)k=WHITE.indexOf(p-1);return Math.floor(m/12)*7+k};
const inChord=(m,ch)=>CH[ch].includes(mod(m,12));
const PROGS={a:{ch:["F","G","Em","Am"]},b:{ch:["Am","F","C","G"]},c:{ch:["F","Em","Dm","C"]},d:{ch:["C","G","Am","F"]}};
/* 積木寫法：「音_長度」，十六分音符計，空白隔開，+ 同時彈，~ 輕一點，r 休止
   S0–S6 分散和弦（根音、五音、七音或八度、十度、高五音、高八度、高十度），ped 尾音延續到小節結束
   R 和弦根音（左手）、V 整個和弦、0–7 和弦由低到高第幾個音；低音積木用 B 根音、F 五音、O 高八度、A 下一小節的導入音 */
const LOOPS=[
 {id:"h1",t:"harm",n:"電鋼琴 慢搖",g:"R&B",ins:"ep",p:["R+V_6 r_1 V_2~ r_1 V_5 r_1","R+V_6 r_1 V_2~ r_3 V_2~ V_2"]},
 {id:"h2",t:"harm",n:"電鋼琴 懶懶的",g:"Lo-fi",ins:"ep",p:["R+V_7 r_3 V_5~ r_1","R+V_3 r_3 V_6~ r_4"]},
 {id:"h3",t:"harm",n:"鋼琴 分解",g:"抒情",ins:"pno",ped:1,lo:41,p:["S0_2 S1_2~ S2_2~ S3_2 S4_2~ S3_2~ S2_2~ S1_2~","S0_2 S1_2~ S2_2~ S3_2 S5_4 S3_4~"]},
 {id:"h4",t:"harm",n:"吉他 刷弦",g:"樂團",ins:"gtr",p:["R+V_4 V_2~ V_2 r_2 V_2~ V_2 V_2~"]},
 {id:"h5",t:"harm",n:"合成器 切分",g:"韓系",ins:"stab",p:["V_2 r_1 V_2 r_1 V_2 r_2 V_2 r_1 V_2 r_1","V_2 r_1 V_2 r_1 V_2 r_2 V_4 r_2"]},
 {id:"h6",t:"harm",n:"鋼琴 衝刺",g:"日系",ins:"pno",p:["R+V_3 V_3 R+V_4 V_2 R+V_2~ V_2","R+V_3 V_3 R+V_2 V_4 R+V_2~ V_2"]},
 {id:"h7",t:"harm",n:"溫暖鋪底",g:"通用",ins:"pad",p:["R+V_16"]},
 {id:"p1",t:"pulse",n:"鐘聲",g:"R&B",ins:"bell",p:["r_6 6_2 r_2 5_4 r_2","r_16","r_6 7_2 r_2 6_4 r_2","r_10 4_2 5_4"]},
 {id:"p2",t:"pulse",n:"吉他 小句",g:"Lo-fi",ins:"cln",p:["r_4 5_2 6_2 r_2 4_6","r_16","r_4 6_2 5_2 r_2 7_6","r_8 5_2 4_6"]},
 {id:"p3",t:"pulse",n:"弦樂",g:"抒情",ins:"str",p:["4+6_16","5+6_16"]},
 {id:"p4",t:"pulse",n:"吉他 分解",g:"樂團",ins:"cln",ped:1,lo:45,p:["S1_2 S3_2~ S5_2 S4_2~ S3_2 S4_2~ S5_2 S3_2~"]},
 {id:"p5",t:"pulse",n:"閃亮琶音",g:"韓系",ins:"plk",lo:50,p:["S2_1 r_1 S3_1 S4_1 r_1 S5_1 r_1 S3_1 S4_1 r_1 S2_1 r_1 S3_1 S5_1 r_1 S4_1"]},
 {id:"p6",t:"pulse",n:"電吉他 悶音",g:"日系",ins:"mute",p:["R_1 R_1~ R_1 R_1 R_1~ R_1 R_1 R_1~ R_1 R_1 R_1~ R_1 R_1 R_1~ R_1 R_1~"]},
 {id:"b1",t:"bass",n:"808",g:"R&B",ins:"sub",p:["B_7 r_3 B_4 O_2~","B_7 r_1 B_2~ F_4 A_2"]},
 {id:"b2",t:"bass",n:"懶懶走",g:"Lo-fi",ins:"ebs",p:["B_6 r_2 B_2~ F_3 O_3~","B_6 r_2 F_4 A_4~"]},
 {id:"b3",t:"bass",n:"長音",g:"抒情",ins:"ebs",p:["B_14 r_2","B_10 F_4 A_2~"]},
 {id:"b4",t:"bass",n:"八分音符",g:"樂團",ins:"ebs",p:["B_2 B_2~ B_2 B_2~ B_2 B_2~ B_2 B_2~","B_2 B_2~ B_2 B_2~ B_2 F_2~ F_2 A_2"]},
 {id:"b5",t:"bass",n:"彈跳",g:"韓系",ins:"sub",p:["B_3 r_3 B_2 r_2 O_2 B_3 r_1","B_3 r_3 B_2 r_2 F_2 O_2~ A_2"]},
 {id:"b6",t:"bass",n:"奔跑",g:"日系",ins:"ebs",p:["B_2 B_1~ B_1 O_2 B_2 B_2 B_1~ B_1 O_2 F_2","B_2 B_1~ B_1 O_2 B_2 F_2 F_2 O_2 A_2"]},
 {id:"d1",t:"drum",n:"R&B 慢搖",g:"R&B",k:{kick:"x......x..x.....|x......x..x..x..",snap:"....x.......x...",hat:"x.o.x.o.x.ooo.o.|x.o.x.o.x.o.xooo",rim:"..............o.|................"}},
 {id:"d2",t:"drum",n:"Trap 碎拍",g:"R&B",k:{kick:"x.....x...x.....|x..x......x.....",clap:"........x.......",hat:"x.o.x.o.x.o.xoxo|x.o.xxx.x.o.x.o.",ohat:"................|..............o."}},
 {id:"d3",t:"drum",n:"Lo-fi 搖擺",g:"Lo-fi",k:{kick:"x......o..x.....|x......o.xx.....",dust:"....x.......x..o|....x.......x...",hat:"x.o.x.oox.o.x.o.",crk:"x..............."}},
 {id:"d4",t:"drum",n:"輕輕的",g:"抒情",k:{kick:"x.........x.....|x.........x..o..",rim:"....x.......x...",shk:"o.x.o.x.o.x.o.x."}},
 {id:"d5",t:"drum",n:"樂團",g:"樂團",k:{kick:"x.....x.x.......|x.....x.x..x....",snare:"....x.......x...|....x.......x..o",hat:"x.o.x.o.x.o.x.o."}},
 {id:"d6",t:"drum",n:"2-step",g:"韓系",k:{kick:"x.........x.....|x......x..x.....",snare:"....x.......x...",hat:"..x..ox...x..xo.|..x..ox...x.o.x.",rim:".......o........|.........o.....o"}},
 {id:"d7",t:"drum",n:"Jersey 跳拍",g:"韓系",k:{kick:"x...x...x..x..x.",clap:"....x.......x...",hat:"o.x.o.x.o.x.o.x.",rim:"......o..o......"}},
 {id:"d8",t:"drum",n:"動畫片頭",g:"日系",k:{kick:"x..x..x.x.x...x.|x..x..x.x.x.x.x.",snare:"....x.......x...|....x.......x.xx",ohat:"x.x.x.x.x.x.x.x.",crash:"x...............|................|................|................"}},
 {id:"dmy",t:"drum",n:"我的鼓",g:"自己改的",k:{}}]; // 自由創作用：內容在段落的 dr
const LOOP=Object.fromEntries(LOOPS.map(l=>[l.id,l])),loopsOf=t=>LOOPS.filter(l=>l.t===t),songBars=s=>s.bars||8,loopId=(s,t,b)=>s.grid?s.grid[t][b>>1]:s.loops[t];
/* 六種風格＝一組配好的背景 */
const STY={rnb:{n:"R&B",d:"慢慢搖、有空間",bpm:76,sw:.16,l:["h1","p1","b1","d1"],c:"#b06fd1"},lofi:{n:"Lo-fi",d:"讀書、下雨天",bpm:80,sw:.3,l:["h2","p2","b2","d3"],c:"#a98a63"},bal:{n:"抒情",d:"鋼琴和弦樂",bpm:70,sw:0,l:["h3","p3","b3","d4"],c:"#5f8fd0"},band:{n:"獨立樂團",d:"吉他、走路、夏天",bpm:106,sw:0,l:["h4","p4","b4","d5"],c:"#5fae78"},kpop:{n:"韓系電子",d:"輕快、跳舞",bpm:128,sw:.14,l:["h5","p5","b5","d6"],c:"#e0669a"},anime:{n:"日系動畫",d:"衝刺、片頭曲",bpm:150,sw:0,l:["h6","p6","b6","d8"],c:"#df7048"}};
const KIT={crash:["銅鈸",49],ohat:["開鈸",46],hat:["腳踏鈸",42],shk:["沙鈴",70],rim:["鼓邊",37],snap:["彈指",39],clap:["拍手",39],snare:["小鼓",38],dust:["悶小鼓",38],kick:["大鼓",36]};
const INS={ep:"電鋼琴",pno:"鋼琴",cln:"電吉他",soft:"柔和合成器",lead:"明亮合成器",bell:"鐘聲",fl:"長笛",str:"小提琴",my:"我的音色"},SNDS=["ep","pno","cln","soft","lead","bell","fl","str"];
const GMP={ep:4,pno:0,cln:27,gtr:25,mute:28,soft:80,lead:81,bell:11,fl:73,str:48,stab:90,pad:89,plk:81,sub:38,ebs:33,my:81};
// ---- 合成器旋鈕（0～1） ----
const PATCH0={w:"saw",cut:.55,res:.1,fe:0,A:.05,D:.35,S:.7,R:.25,lt:"pitch",lr:.78,ld:0,det:.25};
const cutHz=x=>80*2**(x*7.8),atk=x=>.003+x*x*1.5,dec=x=>.05+x*x*2,rel=x=>.03+x*x*2.5,lfoHz=x=>.2*2**(x*6);
// ---- 整首音樂 ----
const mixCh=(rev,pan=0)=>({v:.8,pan,lo:0,mid:0,hi:0,rev,m:false,s:false});
const newMix=()=>({lead:mixCh(.22),harm:mixCh(.16),pulse:mixCh(.24,.25),bass:{...mixCh(0),m:true},drum:{...mixCh(.05),m:true}});
const flat=()=>{const m=newMix();for(const k in m){m[k].pan=0;m[k].m=false}return m};
const newSong=()=>({name:"我的音樂",bpm:84,sw:0,style:null,lead:[],own:false,ch:Array(8).fill(null),color:true,snd:"ep",my:{...PATCH0},loops:{harm:null,pulse:null,bass:null,drum:null},dr:null,arr:Object.fromEntries(TRK.map(t=>[t.id,[1,1,1,1]])),mix:newMix()});
const setStyle=(s,k)=>{const y=STY[k];s.style=k;s.bpm=y.bpm;s.sw=y.sw;s.dr=null;BACK.forEach((t,i)=>s.loops[t]=y.l[i]);s.nobg=false;fixCh(s)};
const defLoop=(s,t)=>STY[s.style||"rnb"].l[BACK.indexOf(t)];
/* 示範旋律：用骰子規則產生，第二次改最後一小節 */
const demoLead=()=>{const a=diceMelody(rollAll(),"a"),b=diceMelody(rollAll(),"a");return[...a,...a.filter(n=>n.s<48).map(n=>({...n,s:n.s+64})),...b.filter(n=>n.s>=48).map(n=>({...n,s:n.s+64}))]};
const PART={lead:s=>s.lead=demoLead(),back:s=>setStyle(s,"rnb"),ch:s=>{s.ch=[...chs(s)];s.own=true},bass:s=>{s.loops.bass=s.loops.bass||defLoop(s,"bass");s.mix.bass.m=false},drum:s=>{s.loops.drum=s.loops.drum||defLoop(s,"drum");s.mix.drum.m=false}};
const hasPart=(s,k)=>k==="lead"?s.lead.length>0:k==="back"?!!s.loops.harm:k==="ch"?s.own&&s.ch.every(Boolean):!!s.loops[k]&&!s.mix[k].m;

/* ===== 和弦與旋律的關係 ===== */
const inBar=(n,b)=>Math.max(0,Math.min(n.s+n.l,b*16+16)-Math.max(n.s,b*16));
/* 打架：旋律長音或落在重拍，又剛好比和弦裡某個音高半音 */
const rub=(p,ch)=>!CH[ch].includes(mod(p,12))&&(CH[ch].includes(mod(p-1,12))||ch==="E"&&mod(p,12)===7);
const clashBar=(n,b,ch)=>{if(!ch)return false;const l=inBar(n,b);return l>0&&rub(n.p,ch)&&(l>=4||l>=2&&n.s>=b*16&&n.s%8===0)};
const clashes=(s,C=chs(s))=>s.lead.filter(n=>C.some((c,b)=>clashBar(n,b,c)));
/* 電腦配和弦：每小節看旋律停在哪些音，再挑順的接法 */
const NEXT={F:{G:2,Em:2,C:1.2,E:1.6,Dm:.6,Am:.5},G:{Em:1.6,Am:2,C:1.6,F:.4},Em:{Am:2.2,F:1.4,Dm:.8},Am:{F:2,G:1,Dm:1.6,Em:.8,C:.6},C:{G:1.4,Am:1.6,F:1.4,Em:1.4,E:.9},Dm:{G:2.2,Em:1.2,E:1,F:.3},E:{Am:3}};
function autoCh(lead,B=8){const K=Object.keys(CHD),fitOf=(b,c)=>{let v=c==="E"?-1.5:0;for(const n of lead){const l=inBar(n,b);if(!l)continue;const w=l+(n.s%16===0?2:0),p=mod(n.p,12);v+=CH[c].includes(p)?w*.5:CHD[c].x.includes(p)?w*.32:-w*.25;if(clashBar(n,b,c))v-=6}return v};
 let st=K.map(c=>({v:fitOf(0,c)+({F:1.5,Am:1.2,C:1}[c]||0),q:[c]}));for(let b=1;b<B;b++)st=K.map(c=>{let z=null;for(const x of st){const o=x.q.at(-1),v=x.v+fitOf(b,c)+(o===c?-2.5:(NEXT[o][c]??-.8)*1.1)+(b%8===4&&["F","Am","C"].includes(c)?1:0)+(b>=4&&x.q[b-4]===c?1:0)+(b%8===7&&["C","Am","G"].includes(c)?1:0);if(!z||v>z.v)z={v,q:[...x.q,c]}}return z});
 return st.reduce((a,x)=>x.v>a.v?x:a).q}
/* 背景的和弦固定在 s.fix，寫旋律時才不會一直變。還沒有旋律用 F G Em Am；只寫了前 4 小節就配好再重複一次 */
const fitCh=s=>{const B=songBars(s);if(!s.lead.length)return Array.from({length:B},(_,i)=>["F","G","Em","Am"][i%4]);if(B===8&&s.lead.every(n=>n.s<64)){const a=autoCh(s.lead,4);return[...a,...a]}return autoCh(s.lead,B)};
const fixCh=s=>{if(!s.own&&!s.fix)s.fix=fitCh(s)},bgOn=s=>!!s.style&&!s.nobg&&!!s.loops.harm;
const AC=new Map(),chs=s=>{if(s.own)return s.ch;const B=songBars(s);if(s.fix)return Array.from({length:B},(_,i)=>s.fix[i%s.fix.length]);const k=B+"|"+s.lead.map(n=>[n.s,n.l,n.p]).join(";");if(!AC.has(k)){if(AC.size>60)AC.clear();AC.set(k,autoCh(s.lead,B))}return AC.get(k)};
/* 和弦的彈法位置：固定在 G3 附近，換和弦時手移動很少。旋律停在根音時，大七度改成九度，才不會磨到 */
function voicing(ch,color,root){const d=CHD[ch];let pc=color?[...d.t.slice(1),...d.x]:[...d.t];if(color&&root&&(ch==="C"||ch==="F"))pc=[...d.t,d.x[1]];if(color&&pc.length<4)pc.push(d.t[0]);return pc.map(c=>55+mod(c-55,12)).sort((a,b)=>a-b)}
const inR=(pc,lo)=>lo+mod(pc-lo,12);
/* 分散和弦：照根音、五音、八度、十度往上排，音和音之間夠開，不會有兩個相鄰的音黏在一起 */
function spread(ch,color,root,lo){const d=CHD[ch],r=inR(d.t[0],lo),t=mod(d.t[1]-d.t[0],12),f=mod(d.t[2]-d.t[0],12),sv=color&&!root?mod(d.x[0]-d.t[0],12):12;return[r,r+f,r+sv,r+12+t,r+12+f,r+24,r+24+t]}
function loopBar(l,b,ch,nx,color,root){const V=voicing(ch,color,root),SP=spread(ch,color,root,l.lo||41),vn=V.length,r=CHD[ch].t[0],B=inR(r,31),out=[];let s=0;
 for(const tk of l.p[b%l.p.length].split(" ")){const m=tk.match(/^(.+)_(\d+)(~?)$/),n=+m[2];if(m[1]!=="r"){const ps=m[1].split("+").flatMap(a=>a==="V"?V:a==="R"?[inR(r,l.ins==="mute"?40:41)]:a==="B"?[B]:a==="F"?[B+7]:a==="O"?[B+12]:a==="A"?[(t=>Math.abs(t-1-B)<8?t-1:t+2)(inR(CHD[nx||ch].t[0],31))]:a[0]==="S"?[SP[+a[1]]]:[V[+a%vn]+12*Math.floor(+a/vn)]);ps.forEach((p,i)=>out.push({s,l:l.ped?16-s:n,p,i,v:(m[3]?.62:.9)*(s%4?.93:1)}))}s+=n}
 if(l.ped)for(const e of out){const x=out.find(o=>o.s>e.s&&o.p===e.p);if(x)e.l=x.s-e.s} // 同一個音再彈一次，前一個就收掉
 return out}
const LB=new Map();
function partBar(s,id,b){if(id==="lead")return s.lead.filter(n=>n.s>>4===b).map(n=>({s:n.s%16,l:n.l,p:n.p,v:n.v||.9}));
 const l=LOOP[loopId(s,id,b)];if(!l)return[];
 if(id==="drum"){const o=[],my=s.dr&&(!s.grid||l.id==="dmy");for(const d in KIT){const own=my&&d in s.dr;if(!own&&!l.k[d])continue;if(own)s.dr[d].slice(b%2*16,b%2*16+16).forEach((v,i)=>v&&o.push({s:i,l:1,d,v}));else{const B=l.k[d].split("|");[...B[b%B.length]].forEach((c,i)=>c!=="."&&o.push({s:i,l:1,d,v:c==="x"?1:.5}))}}if(l.k.crk&&b%8%1===0)o.push({s:0,l:16,d:"crk",v:1});return o}
 const C=chs(s),ch=C[b];if(!ch)return[];const nx=C[(b+1)%C.length],root=s.color&&(ch==="C"||ch==="F")&&s.lead.some(n=>inBar(n,b)>=3&&mod(n.p,12)===CHD[ch].t[0]),k=[l.id,b%l.p.length,ch,id==="bass"?nx:"",s.color,root].join();
 if(!LB.has(k))LB.set(k,loopBar(l,b,ch,nx,s.color,root));return LB.get(k)}
/* q={s, mode:"loop"|"arr", bars, only:[軌], patch, click} ；arr＝四大格，每格 4 小節（第 3、4 格重複第 1、2 格的內容） */
const barsOf=q=>q.list?q.list.reduce((a,s)=>a+s.bars,0):q.mode==="arr"?16:q.bars||songBars(q.s);
/* 自由創作的「全部」：list 是排好順序的段落，找出第 bar 小節落在哪一段 */
const segAt=(q,bar)=>{let b=bar,i=0;for(const s of q.list){if(b<s.bars)return{s,b,i};b-=s.bars;i++}return null};
function eventsAt(q,g){const bar=Math.floor(g/16),st=g%16,out=[],z=q.list?segAt(q,bar):null;if(q.list&&!z)return out;const s=z?z.s:q.s,lb=z?z.b:bar%songBars(s);
 for(const t of TRK){const id=t.id;if(q.only&&!q.only.includes(id))continue;const seg=bar>>2;if(q.mode==="arr"&&!s.arr[id][seg])continue;
  const end=q.mode==="arr"?(seg===3||!s.arr[id][seg+1]?(seg+1)*64-g:999):z?(s.bars-lb)*16-st:barsOf(q)*16-g;
  for(const e of partBar(s,id,lb))if(e.s===st)out.push({...e,lp:id==="lead"?s.snd:loopId(s,id,lb),l:Math.min(e.l,end),k:id})}
 if(q.click&&g%4===0)out.push({k:"click",v:g%16?.5:1,l:1});return out}
/* 拿掉「沒有聲音的鼓」以後，格子要顯示哪幾列 */
const drRows=s=>{const l=LOOP[s.loops.drum],k=new Set([...(l?Object.keys(l.k):[]),"kick","hat",...(l&&(l.k.clap||l.k.snap||l.k.dust||l.k.rim&&!l.k.snare)?[]:["snare"])]);return Object.keys(KIT).filter(x=>k.has(x)&&x!=="crash")};
const drInit=s=>{if(s.dr)return;const l=LOOP[s.loops.drum];s.dr={};for(const d of drRows(s)){const B=(l.k[d]||"................").split("|");s.dr[d]=[0,1].flatMap(b=>[...B[b%B.length]].map(c=>c==="x"?1:c==="o"?.5:0))}};
