"use strict";
/* 課程內容。ready:true 是已經做好的關。
   film 示範影片（films/<名稱>.js）、lanes 時間軸顯示哪些列、tabs 下方有哪些工具、seed(示範影片) 起始狀態、ex 示範與對照、goals 過關條件
   goals 的 f 會拿到 x（見 app.js 的 facts）：x.demo 是否示範影片、x.d 作品、x.ev 做過的事、x.near(秒,容許) 有沒有對點、x.fxAt(秒,容許) 有沒有音效 */
const cue=(t,mood,vr=0)=>{const m=mood&&MOODS[mood];return{t,mood:mood||null,vr,bpm:m?m.bpm:120,prog:m?m.prog:"home",clips:m?m.v[vr].map(id=>({t:LOOP[id].t,loop:id,c:0,n:LONG})):[]}};
const hitAt=(hit,t,v)=>({k:"hit",hit,t:HITS[hit].pre?t-HITS[hit].len:t,v:v==null?.8:v});
const syn=(p,t,v)=>({k:"syn",n:SYN[p].n,p:{f0:SYN[p].f0,f1:SYN[p].f1,len:SYN[p].len,nz:SYN[p].nz,wob:SYN[p].wob},t,v:v==null?.7:v});
const heard={t:"從頭到尾看一遍",f:x=>x.ev.played};
const FILM_N={star:"小光與星星",parcel:"最後一件包裹",cat:"半夜的貓",paper:"紙船"};
/* 第 7 關《紙船》：伴奏刻意簡單，不放其他像旋律的聲音，主題才聽得清楚 */
const SAIL=["m1","ex_bell","ex_brass","ex_piano","ex_str"];
const voyage=leads=>[["warm",0,["h9","b2"]],["walk",10,["b6","d6","h9"]],["chase",20,["d1","b2","p6"]],["sad",30,["h9"]],["joy",39,["h1","b6","d5"]]].map(([m,t,c],i)=>({...cue(t,m),clips:[...c,...(leads[i]?[leads[i]]:[])].map(id=>({t:getLoop(id).t,loop:id,c:0,n:LONG}))}));
const themeMix=()=>{const m=newMix();m.lead.v=.95;m.harm.v=.62;m.pulse.v=.55;m.drum.v=.62;m.bass.v=.7;m.orig.v=.6;return m};
const LEVELS=[
 {id:"mood",film:"star",wk:1,n:"選情緒",sub:"同一段畫面，不同音樂",ready:true,lanes:["cue","orig"],tabs:["mood"],
  say:"音樂會改變觀眾怎麼看同一個畫面。點時間軸上的段落，再從下面選一種情緒，會立刻播放那一段。",note:"每種情緒都有兩種配法，按卡片上的按鈕切換，聽聽看哪一種更適合。",
  seed:()=>({cues:[0,5,8,12,16,19].map(t=>cue(t))}),
  ex:[{n:"依畫面換情緒",d:"每一段的音樂都跟著角色的心情走。",f:()=>({cues:[cue(0,"walk"),cue(5,"wonder"),cue(8,"play"),cue(12,"sad"),cue(16,"wonder",1),cue(19,"joy")]})},{n:"全片只用「追逐」",d:"畫面完全一樣，故事卻變了。",f:()=>({cues:[cue(0,"chase")]})}],
  goals:[{t:"把影片分成 2 段以上",f:x=>x.d.cues.length>=2,mine:true},{t:"每一段都選好情緒",c:x=>[x.d.cues.filter(q=>q.mood).length,x.d.cues.length],f:x=>x.d.cues.every(q=>q.mood)},{t:"在同一段比較 2 種以上的情緒",f:x=>x.ev.tried2},{t:"播放時按「對照」，比較有配樂和沒有配樂",f:x=>x.ev.ab},heard]},
 {id:"sync",film:"parcel",wk:2,n:"Cue sheet 與對點",sub:"讓音樂跟畫面同時發生",ready:true,lanes:["mark","cue","fx","orig"],tabs:["sheet","hit","mood"],
  say:"對點（hit point）是聲音和畫面同時發生的那一格。播放影片，看到重要的瞬間就按 M；再用「±1 格」把它調到最準。",note:"Cue sheet 是配樂的工作表：幾秒、發生什麼事、音樂要做什麼。",
  seed:()=>({cues:[cue(0,"walk")]}),
  ex:[{n:"對準了",d:"燈滅的那一格，音樂同時變暗；包裹打開的那一格，光和聲音一起出來。",f:()=>({cues:[cue(0,"walk"),cue(9,"dark"),cue(15,"wonder"),cue(23.5,"joy")],marks:[{t:9,n:"停電"},{t:15,n:"包裹打開"},{t:26,n:"蓋上愛心"}],fx:[hitAt("boom",9,.5),hitAt("rise",15,.5),hitAt("star",15),hitAt("bonk",26)]})},{n:"慢了半秒",d:"同樣的音樂和音效，只是晚了 0.5 秒。",f:()=>({cues:[cue(0,"walk"),cue(9.5,"dark"),cue(15.5,"wonder"),cue(24,"joy")],marks:[{t:9,n:"停電"},{t:15,n:"包裹打開"},{t:26,n:"蓋上愛心"}],fx:[hitAt("boom",9.5,.5),hitAt("rise",15.5,.5),hitAt("star",15.5),hitAt("bonk",26.5)]})}],
  goals:[{t:"標出「停電」那一格（誤差 2 格以內）",f:x=>x.near(9,.09),demo:true},{t:"標出「包裹打開」那一格（誤差 2 格以內）",f:x=>x.near(15,.09),demo:true},{t:"標出 2 個重要的瞬間",c:x=>[Math.min(2,x.d.marks.length),2],f:x=>x.d.marks.length>=2,mine:true},{t:"替 2 個對點寫上發生什麼事",c:x=>[Math.min(2,x.d.marks.filter(m=>m.n).length),2],f:x=>x.d.marks.filter(m=>m.n).length>=2},{t:"在一個對點放上重點音效",f:x=>x.d.fx.some(k=>x.near(fxAnchor(k),.02))},{t:"在一個對點換成另一種情緒",f:x=>x.d.cues.some((q,i)=>i&&x.near(q.t,.02)&&q.mood&&q.mood!==x.d.cues[i-1].mood)},heard]},
 {id:"foley",film:"cat",wk:3,n:"自己做音效",sub:"替動作做出聲音",ready:true,lanes:["mark","fx","cue","orig"],tabs:["syn","hit","mood"],
  say:"動畫裡的每個聲音都要有人做。選一個起點，調整音高、長度和沙沙聲，或用麥克風錄身邊的東西，再放到畫面上。",note:"往上滑的聲音像跳起來，往下滑的像掉下去；越短越輕快，沙沙聲越多越像碰到東西。",
  seed:()=>({cues:[cue(0)],marks:[{t:3,n:"跳"},{t:3.5,n:"落到桌上"},{t:6,n:"拍花瓶"},{t:10.4,n:"花瓶摔破"},{t:20.5,n:"打噴嚏"}]}),
  ex:[{n:"有音效",d:"沒有音樂，只靠音效，每個動作都有了重量。",f:()=>({cues:[cue(0)],marks:[],fx:[syn("jump",3,.55),syn("land",3.5,.7),...[6,6.7,7.4].map(t=>({...syn("step",t,.7),p:{f0:900,f1:520,len:.09,nz:.15,wob:0}})),syn("whoosh",9.7,.4),{...syn("fall",10.4,.9),p:{f0:420,f1:60,len:.7,nz:.75,wob:0}},{...syn("spark",10.42,.55),p:{f0:3800,f1:2100,len:.9,nz:.25,wob:.9}},{...syn("whoosh",20.5,.8),p:{f0:1400,f1:380,len:.3,nz:1,wob:0}},...Array.from({length:14},(_,i)=>syn("step",22.7+i*.185,.5))]})},{n:"沒有音效",d:"同一段畫面，聽聽看少了什麼。",f:()=>({cues:[cue(0)],marks:[],fx:[]})}],
  goals:[{t:"做 3 種不同的音效並放上時間軸",c:x=>[Math.min(3,x.own.size),3],f:x=>x.own.size>=3},{t:"「跳」和「花瓶摔破」都有聲音（誤差 2 格以內）",f:x=>x.fxAt(3,.09)&&x.fxAt(10.4,.09),demo:true},{t:"至少 3 個音效對準對點",c:x=>[Math.min(3,x.fxOn),3],f:x=>x.fxOn>=3,mine:true},{t:"調整其中一個音效的音量",f:x=>x.ev.fxvol},heard]},
 {id:"tempo",wk:4,n:"速度與節奏",sub:"算出剛好對到畫面的速度"},
 {id:"curve",wk:5,n:"情緒曲線與留白",sub:"什麼時候滿，什麼時候安靜"},
 {id:"chord",wk:6,n:"和弦與張力",sub:"同一條旋律，不同的光"},
 {id:"theme",film:"paper",wk:7,n:"角色主題與變奏",sub:"讓觀眾認得這個角色",ready:true,lanes:["cue","harm","bass","drum","pulse","lead","fx","orig"],tabs:["track","mood"],
  say:"主題是屬於角色的一小段旋律。點「主旋律」列上的積木打開它，改成你的版本；再放到別的段落，用變奏配合角色的心情。",note:"主題不用長，兩小節就能讓人記住。變奏時保留輪廓，只改一件事，觀眾才認得出來。",
  ver:2,seed:()=>({cues:voyage(["m1"]),duck:false,mix:themeMix()}),
  ex:[{n:"主題跟著紙船走",d:"同一條旋律出現五次：長笛出發、鐘琴遇見鴨子、小號撐過暴風雨、低音鋼琴獨自漂流、弦樂進港。",f:()=>({cues:voyage(SAIL),duck:false,mix:themeMix()})},{n:"只聽主旋律",d:"拿掉伴奏，把五次主題連著聽。音高和節奏的輪廓都一樣，只換了樂器、高低和速度。",f:()=>({cues:voyage(SAIL).map(q=>({...q,clips:q.clips.filter(k=>k.t==="lead")})),duck:false,mix:{...themeMix(),orig:{v:.3,m:true,s:false}}})},{n:"每段都換新旋律",d:"每一段都好聽，但記不住誰是主角。",f:()=>({cues:voyage(["l4","l5","l7","l8","l2"]),duck:false,mix:themeMix()})}],
  goals:[{t:"打開主題，改 3 個以上的音",f:x=>x.ev.edited>=3},{t:"主題出現在 2 個以上的段落",c:x=>[Math.min(2,x.theme.cues),2],f:x=>x.theme.cues>=2},{t:"其中一段用變奏",f:x=>x.theme.vari},heard]},
 {wk:8,n:"期中報告",sub:"發表前半段作品與 cue sheet",report:true},
 {id:"color",wk:9,n:"音色與配器",sub:"誰來唱這條旋律"},
 {id:"roll",wk:10,n:"鋼琴捲簾",sub:"自己寫旋律、低音和伴奏"},
 {id:"form",wk:11,n:"轉場與段落",sub:"從一段走到下一段"},
 {id:"voice",wk:12,n:"配音",sub:"錄音、修音、角色聲音"},
 {id:"space",wk:13,n:"環境聲與空間",sub:"遠近、左右、殘響"},
 {id:"mix",wk:14,n:"混音",sub:"對白、音效、音樂的平衡"},
 {id:"daw",wk:15,n:"進入 DAW",sub:"分軌匯出，獨立完成"},
 {wk:16,n:"期末放映",sub:"完整作品與創作說明",report:true}];
