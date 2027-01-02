"use strict";
/* 四堂課，每堂專心一件事。need 進來前要有的部分（缺的會先放示範）、view 工作區、say 給學生的一句話、ask 跟老師一起想、goals 過關條件
   goals 的 f 拿到 (s 音樂, e 這一步做過的事)。teach 是要跟老師一起做、自己打勾的。講解和答案只放在 teacher.js */
/* 每堂最後一步是自由創作（view:"free"），畫面在 free.js，沒有過關條件 */
const LESSONS=["旋律","和弦","鼓和低音","音色和混音"];
const half=(s,h)=>s.lead.filter(n=>n.s>>6===h),pat=(s,h)=>half(s,h).map(n=>[n.s%64,n.p,n.l].join()).sort().join(";");
const STEPS=[
 {id:"write",L:1,n:"寫 4 小節",view:"roll",bars:4,solo:1,need:[],say:"先選一個背景，跟著它寫一條旋律。點一下放一個音，往右拉會變長。",ask:"先跟著背景哼，再找音。你哼的第一個音在哪裡？",
  goals:[{t:"自己放 6 個音以上",c:(s,e)=>[Math.min(6,e.notes||0),6],f:(s,e)=>e.notes>=6},{t:"有一個拉長的音",f:s=>s.lead.some(n=>n.l>=6)},{t:"播放，聽一次",f:(s,e)=>e.play&&s.lead.length>3},{t:"跟著唱一次",teach:1}]},
 {id:"vary",L:1,n:"重複，再改一點",view:"roll",solo:1,copy:1,need:["lead"],say:"把前 4 小節複製到後面，再改掉一點點。",ask:"哪裡一樣、哪裡不一樣？聽的人記住了哪一段？",
  goals:[{t:"複製到 5–8 小節",f:s=>half(s,1).length>=3},{t:"後 4 小節有改過",f:s=>half(s,1).length>=3&&pat(s,0)!==pat(s,1)},{t:"從頭聽到尾",f:(s,e)=>e.full},{t:"說出哪裡一樣、哪裡不一樣",teach:1}]},
 {id:"back",L:1,n:"換背景",view:"back",need:["lead"],say:"旋律不變，換成別的背景聽聽看。",ask:"同一條旋律，哪一個背景最像你想要的感覺？為什麼？",
  goals:[{t:"聽過 3 種背景",c:(s,e)=>[Math.min(3,(e.sty||[]).length),3],f:(s,e)=>(e.sty||[]).length>=3},{t:"替旋律換一個音色",f:(s,e)=>e.snd},{t:"說出選這個背景的原因",teach:1}]},
 {id:"free1",L:1,n:"自由創作",view:"free",need:[],goals:[],say:"沒有任務，做你想做的。寫幾個段落，再排出順序。先點積木，再點格子就能放進去。",ask:"第二個段落要跟第一個像，還是完全不一樣？"},
 {id:"pads",L:2,n:"認識和弦",view:"pads",need:["lead","back"],say:"一塊積木是一個和弦。每一塊都按按看。",ask:"哪幾塊比較亮，哪幾塊比較暗？",
  goals:[{t:"7 塊都聽過",c:(s,e)=>[(e.pads||[]).length,7],f:(s,e)=>(e.pads||[]).length>=7},{t:"在鋼琴上彈出 C 和 Am",teach:1},{t:"分成亮的和暗的",teach:1}]},
 {id:"chord",L:2,n:"替旋律配和弦",view:"chord",need:["lead","back"],say:"把和弦積木拖到旋律下面，一小節一塊。用耳朵選。",ask:"同一個小節換一塊，旋律的感覺有沒有變？",
  goals:[{t:"8 小節都放了和弦",c:s=>[s.own?s.ch.filter(Boolean).length:0,8],f:s=>s.own&&s.ch.every(Boolean)},{t:"同一小節換過另一塊",f:(s,e)=>e.swap>=1},{t:"從頭聽到尾",f:(s,e)=>e.full},{t:"選一小節，說明為什麼用這個和弦",teach:1}]},
 {id:"clash",L:2,n:"打架的音",view:"chord",clash:1,need:["lead","back","ch"],say:"聽聽看，有沒有哪個地方怪怪的？可以改旋律的音，也可以換和弦。",ask:"先用耳朵找。是哪一個音在跟和弦打架？",
  goals:[{t:"先用耳朵找出一個怪怪的地方",teach:1},{t:"按「找出打架的音」對答案",f:(s,e)=>e.look},{t:"改好一個，或換一個和弦",f:(s,e)=>e.fixed>=1||e.look&&!clashes(s).length},{t:"決定剩下的要改還是留著",teach:1}]},
 {id:"comp",L:2,n:"和弦的彈法",view:"loops",tr:["harm","pulse"],need:["lead","back","ch"],say:"和弦不變，換一種彈法。",ask:"三個音的和弦，跟加了顏色音的和弦，差在哪裡？",
  goals:[{t:"聽過 3 種彈法",c:(s,e)=>[Math.min(3,(e.lp||[]).length),3],f:(s,e)=>(e.lp||[]).length>=3},{t:"比較「三個音」和「加顏色音」",f:(s,e)=>e.color>=2},{t:"從頭聽到尾",f:(s,e)=>e.full},{t:"說出自己喜歡哪一種彈法",teach:1}]},
 {id:"free2",L:2,n:"自由創作",view:"free",need:[],goals:[],say:"換你決定和弦了。同一條旋律，可以做出兩個不同感覺的段落。",ask:"哪一段聽起來像開始，哪一段像結束？"},
 {id:"drum",L:3,n:"選鼓的 loop",view:"loops",tr:["drum"],need:["lead","back","ch"],say:"每一塊是一段會重複的鼓。配著自己的音樂聽。",ask:"聽到哪一個，身體會想跟著動？",
  goals:[{t:"聽過 4 種鼓",c:(s,e)=>[Math.min(4,(e.lp||[]).length),4],f:(s,e)=>(e.lp||[]).length>=4},{t:"選一種留下來",f:s=>s.loops.drum&&!s.mix.drum.m},{t:"跟著拍大鼓和小鼓",teach:1}]},
 {id:"edit",L:3,n:"改成自己的",view:"grid",need:["lead","back","ch","drum"],say:"點格子，放進或拿掉一下。",ask:"拿掉一下大鼓，空出來的感覺是什麼？",
  goals:[{t:"改 3 格以上",c:(s,e)=>[Math.min(3,e.cells||0),3],f:(s,e)=>e.cells>=3},{t:"和原本的比較",f:(s,e)=>e.orig},{t:"說出你改了什麼、為什麼",teach:1}]},
 {id:"bass",L:3,n:"加上低音",view:"loops",tr:["bass"],ds:1,need:["lead","back","ch","drum"],say:"低音和鼓是一組的。找一塊跟你的鼓合得來的低音。",ask:"低音跟大鼓，是一起出現還是錯開？",
  goals:[{t:"聽過 3 種低音",c:(s,e)=>[Math.min(3,(e.lp||[]).length),3],f:(s,e)=>(e.lp||[]).length>=3},{t:"只聽鼓和低音",f:(s,e)=>e.ds},{t:"關掉低音，再打開",f:(s,e)=>e.mbass>=2},{t:"說出低音和大鼓的關係",teach:1}]},
 {id:"arr",L:3,n:"一層一層進來",view:"arr",need:["lead","back","ch","drum","bass"],say:"不用一開始就全部出現。點方塊，決定誰什麼時候進來。",ask:"哪一刻你最想讓人注意到？",
  goals:[{t:"第一格不是全部一起",f:s=>TRK.filter(t=>s.arr[t.id][0]).length<=3&&TRK.some(t=>s.arr[t.id][0])},{t:"有一格是最滿的",f:s=>{const n=[0,1,2,3].map(i=>TRK.filter(t=>s.arr[t.id][i]).length);return Math.max(...n)-Math.min(...n)>=2}},{t:"從頭聽到尾",f:(s,e)=>e.full},{t:"說明為什麼這樣安排",teach:1}]},
 {id:"free3",L:3,n:"自由創作",view:"free",need:[],goals:[],say:"鼓和低音都打開了。不是每個格子都要放滿。",ask:"哪裡把鼓拿掉，反而更期待後面？"},
 {id:"synth",L:4,n:"合成器：亮和暗",view:"synth",on:["w","cut","res","det"],need:["lead","back","ch","drum","bass"],say:"這是你的旋律音色。一邊播放，一邊轉旋鈕。",ask:"轉截止頻率的時候，頻譜的哪一邊不見了？",
  goals:[{t:"四種波形都聽過",c:(s,e)=>[(e.waves||[]).length,4],f:(s,e)=>(e.waves||[]).length>=4},{t:"把聲音變很悶，再變亮",f:(s,e)=>e.cutlo&&e.cuthi},{t:"開一點共振，再慢慢轉截止頻率",f:(s,e)=>e.sweep>=8},{t:"說出濾波器做了什麼",teach:1}]},
 {id:"shape",L:4,n:"合成器：聲音的形狀",view:"synth",on:["A","D","S","R","fe","lt","lr","ld"],need:["lead","back","ch","drum","bass"],say:"這幾個旋鈕決定聲音怎麼開始、怎麼結束、會不會晃。",ask:"鋼琴按住不放，聲音會一直一樣大嗎？",
  goals:[{t:"做一個像撥弦的短聲音",f:(s,e)=>e.pluck},{t:"做一個慢慢出現的聲音",f:(s,e)=>e.slow},{t:"讓聲音晃動",f:(s,e)=>e.lp||e.lf},{t:"調成自己喜歡的，放進音樂",f:s=>s.snd==="my"},{t:"和整首音樂一起聽",f:(s,e)=>e.band}]},
 {id:"mix",L:4,n:"混音",view:"mix",need:["lead","back","ch","drum","bass"],say:"讓每個樂器都有自己的位置。戴上耳機。",ask:"哪一個最需要被聽見？哪些可以退到後面？",
  goals:[{t:"調過 2 軌的音量",f:s=>TRK.filter(t=>Math.abs(s.mix[t.id].v-.8)>.03).length>=2},{t:"一軌在左、一軌在右",f:s=>TRK.some(t=>s.mix[t.id].pan<-.1)&&TRK.some(t=>s.mix[t.id].pan>.1)},{t:"一軌近、一軌遠（殘響差多一點）",f:s=>{const r=TRK.map(t=>s.mix[t.id].rev);return Math.max(...r)-Math.min(...r)>.3}},{t:"比較調整前和調整後",f:(s,e)=>e.ab},{t:"說出你先調哪一軌",teach:1}]},
 {id:"daw",L:4,n:"搬進 DAW",view:"daw",need:["lead","back","ch","drum","bass"],say:"把自己的音樂搬到真正的音樂軟體裡。",ask:"分軌和 MIDI，哪一個可以換音色？",
  goals:[{t:"下載 DAW 包",f:(s,e)=>e.pack},{t:"在 DAW 裡排好、播放",teach:1},{t:"用 MIDI 換掉一個音色",teach:1}]},
 {id:"free4",L:4,n:"自由創作",view:"free",need:[],goals:[],say:"所有工具都打開了。完成一份想給別人聽的作品。",ask:"如果只能改一個地方，你會改哪裡？"}];
