"use strict";
/* 擲骰子寫旋律：四顆骰子決定節奏、走向、句型、起音，其餘的音由亂數挑。影格配樂和方塊戰歌共用同一份 */
const DICE={
 rh:{n:"節奏",f:[["穩穩走",[4,4,4,4]],["長短長",[6,2,8]],["附點跳",[3,1,4,8]],["小跑步",[2,2,2,2,4,4]],["切分",[2,4,2,8]],["留白",[4,4,-8]]]},
 dir:{n:"走向",f:[["往上",x=>x*5],["往下",x=>5-x*5],["山形",x=>x<.5?x*9:(1-x)*9],["山谷",x=>x<.5?4-x*8:x*8-4],["波浪",x=>2.2+2.4*Math.sin(x*12.5)],["徘徊",()=>1.5]]},
 form:{n:"句型",f:[["A A B A","AABA"],["A B A B","ABAB"],["A B A C","ABAC"],["A A A B","AAAB"],["A A B B","AABB"],["A B C A","ABCA"]]},
 st:{n:"起音",f:[["低根音",0,0],["低三音",1,0],["低五音",2,0],["高根音",0,1],["高三音",1,1],["高五音",2,1]]}};
/* 幾首很有名的旋律開頭（相鄰音差幾個半音）。擲到一樣的就重擲；只能擋這幾首，不是保證 */
const KNOWN=[[0,0,-4,4,3],[7,-2,-1,-2,10],[0,0,-4,7,-3],[5,3,-1,-2,7],[-5,5,0,2,2],[1,2,5,-10,2],[3,2,0,0,2],[-1,1,-5,-2,7]];
const looksKnown=ns=>{const d=ns.slice(1).map((n,i)=>n.p-ns[i].p);return KNOWN.some(k=>d.some((_,i)=>k.every((v,j)=>d[i+j]===v)))};
const d6=()=>Math.floor(Math.random()*6),rollAll=()=>({rh:d6(),dir:d6(),form:d6(),st:d6()});
function diceTry(d,prog){const ch=PROGS[prog].ch,form=DICE.form.f[d.form][1],F={};
 // 每個字母一小節的「樣子」：節奏＋相對高度。B、C 換一種節奏或反方向，才聽得出對比
 for(const[i,k]of["A","B","C"].entries()){const rh=i?(d.rh+1+Math.floor(Math.random()*5))%6:d.rh,dir=i?[1,0,3,2,5,4][d.dir]:d.dir,cells=[];let s=0;for(const l of DICE.rh.f[rh][1]){if(l>0)cells.push({s,l,h:Math.round(DICE.dir.f[dir][1](s/16)+(Math.random()*2.4-1.2))});s+=Math.abs(l)}F[k]=cells}
 const[,deg,up]=DICE.st.f[d.st],want=CH[ch[0]][deg],first=(up?72:62)+((want-(up?72:62))%12+12)%12,base=whiteIdx(first)-F.A[0].h,out=[];let last=null,same=0;
 const lo=whiteIdx(60),hi=whiteIdx(86);
 for(let b=0;b<4;b++)for(const c of F[form[b]]){let i=base+c.h;
  if(b===3&&form[3]!=="A"&&c===F[form[3]].at(-1))i=base+F.A[0].h;                     // 換新句子收尾時，回到起音附近
  while(i>hi)i-=7;while(i<lo)i+=7;if(last!==null){if(i-last>5)i=last+4;if(last-i>5)i=last-4}
  const strong=c.s%8===0||c.l>=4,C=ch[b];if(strong)for(const o of[0,-1,1,-2,2])if(inChord(scaleAt(i+o,C),C)){i+=o;break}
  same=i===last?same+1:0;if(same>1){i+=Math.random()<.5?1:-1;if(strong)for(const o of[1,-1,2,-2])if(inChord(scaleAt(i+o,C),C)&&i+o!==last){i+=o;break}same=0}
  last=i;out.push({s:b*16+c.s,l:c.l,p:scaleAt(i,C),v:c.s%8===0?1:.85})}
 const e=out.at(-1),C=ch[3];if(!inChord(e.p,C))for(const o of[-1,1,-2,2])if(inChord(scaleAt(last+o,C),C)){e.p=scaleAt(last+o,C);break}
 return out}
function diceMelody(d,prog){let ns;for(let k=0;k<40;k++){ns=diceTry(d,prog);if(!looksKnown(ns))return ns}return ns}
/* 視窗。H 由各網站提供：prog()、ins（音色清單）、play(積木)、stop()、use(積木,要不要打開) */
let dice=null;
function openDice(H){halt();const R=dice={d:rollAll(),ins:H.ins[0],id:0,loop:null};const box=el("div","dice"),pic=el("div","dpic"),row=el("div","row"),pb=btn("","",()=>run?halt():H.play(R.loop));
 const make=()=>{R.id++;R.loop={id:"__dice"+R.id,t:"lead",n:"骰子旋律",notes:diceMelody(R.d,H.prog()),ins:R.ins,prog:H.prog(),dice:true};pic.innerHTML=thumb(R.loop,H.prog(),2)};
 const draw=()=>{box.innerHTML="";for(const k in DICE){const b=btn("die","",()=>{let v;do v=d6();while(v===R.d[k]);R.d[k]=v;make();draw();b2(k);H.play(R.loop)},`只重擲「${DICE[k].n}」`);b.dataset.k=k;const pips=el("span","pips");pips.innerHTML=[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][R.d[k]].map(i=>`<i style="grid-area:${Math.floor(i/3)+1}/${i%3+1}"></i>`).join("");b.append(el("small","",DICE[k].n),pips,el("b","",DICE[k].f[R.d[k]][0]));box.append(b)}};
 const b2=k=>{for(const x of box.children)if(!k||x.dataset.k===k)x.classList.add("spin")};
 const sel=el("select");sel.setAttribute("aria-label","音色");for(const i of H.ins){const o=el("option","",ZH[i]||i);o.value=i;sel.append(o)}sel.onchange=()=>{R.ins=sel.value;R.loop={...R.loop,id:"__dice"+ ++R.id,ins:R.ins};H.play(R.loop)};
 pb.textContent="播放／停止";row.append(btn("pri big","全部重擲",()=>{R.d=rollAll();make();draw();b2();H.play(R.loop)}),pb,sel,btn("","放進去",()=>{const l=R.loop;dlg.close();H.use(l,false)}),btn("","放進去，再改音",()=>H.use(R.loop,true)));
 make();draw();dialog("擲骰子寫旋律",[el("p","mu","點一顆骰子只重擲那一項，聽聽看改變了什麼。旋律會自動配合這一段的和弦。"),box,pic,row]);b2();H.play(R.loop)}
