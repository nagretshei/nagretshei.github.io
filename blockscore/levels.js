"use strict";
/* 任務內容。每關：tr 可用軌道、cells 幾格（1 格＝2 小節）、sc 場景、seed 一開始就放好的積木、goals 過關條件。
   goals 的 f 會拿到 x：
   x.lay[c] 第 c 格有幾軌在響、x.at(t,c) 第 c 格某軌的積木、x.has(軌)、x.ids 用到的積木、x.ev 做過的事、x.s 整首歌、x.n(風格) 該風格有幾種積木 */
const WORLDS=[{n:"疊軌基地",d:"一層一層把音樂疊起來",i:"🧱"},{n:"場景任務",d:"不同畫面，要不同聲音",i:"🗺️"},{n:"結構戰術",d:"什麼時候安靜、什麼時候爆發",i:"📈"},{n:"製作人之路",d:"打開積木，自己改音符",i:"🎹"}];
const max=a=>Math.max(0,...a),filled=x=>x.lay.filter(Boolean).length;
const heard={t:"最後按 ▶ 從頭到尾聽一遍",f:x=>x.ev.played};
const LEVELS=[
 {id:"drum",w:0,n:"點燃引擎",sc:"battle",cells:2,tr:["drum"],
  say:["戰鬥音樂的引擎是鼓。點一下積木先試聽，再把喜歡的拖到上面的軌道。","多換幾種，聽聽看哪一個最像你的遊戲。"],daw:"一條橫的叫「軌道 Track」，每塊積木在 DAW 裡叫 Clip 或 Region。",
  goals:[{t:"拖一塊鼓到軌道上",f:x=>x.has("drum")},{t:"試聽 3 種不同的鼓",f:x=>x.ev.tried_drum>=3},heard]},
 {id:"bass",w:0,n:"加上重量",sc:"battle",cells:2,tr:["drum","bass"],seed:[["d1",0,2]],
  say:["只有鼓，聽起來還有點空。低音會讓畫面變重、變大。","戴耳機更清楚：平板的喇叭很小，低音聽不太到。"],daw:"低音和大鼓一起打，力道最強。很多歌都這樣做。",
  goals:[{t:"加一塊低音",f:x=>x.has("bass")},{t:"鼓和低音同時響",f:x=>max(x.lay)>=2},{t:"換另一種低音比比看（試聽 3 種）",f:x=>x.ev.tried_bass>=3},heard]},
 {id:"harm",w:0,n:"改變情緒",sc:"boss",cells:4,tr:["drum","bass","harm"],seed:[["d5",0,4],["b2",0,4]],
  say:["和聲決定情緒。加一塊和聲，再換換看上面發亮的「和弦進行」選單。","積木完全沒變，只換和弦，英雄就變成魔王了。"],daw:"和弦進行就是和弦的順序，例如 Am → F → C → G，每小節換一個。",
  goals:[{t:"加一塊和聲",f:x=>x.has("harm")},{t:"聽 2 種和弦進行（上面發亮的選單可以換）",f:x=>x.ev.progs>=2},heard]},
 {id:"lead",w:0,n:"主角登場",sc:"chip",cells:4,tr:["drum","bass","harm","pulse","lead"],seed:[["d4",0,4],["b4",0,4]],
  say:["主旋律是大家會記住、會哼的那一條。律動則是在後面一直跑的小音符。","四層同時響，就是一段完整的音樂了！"],daw:"主旋律只要一條就好。兩條主旋律同時唱，聽的人會不知道該聽誰。",
  goals:[{t:"加一塊主旋律",f:x=>x.has("lead")},{t:"同時有 4 層在響",f:x=>max(x.lay)>=4},heard]},

 {id:"battle",w:1,n:"生存戰鬥",sc:"battle",bpm:100,cells:4,tr:["drum","bass","harm","pulse","lead"],
  say:["任務：怪物衝過來了！做一段緊張的戰鬥音樂。","現在的速度太慢，把 BPM 拉高看看。"],daw:"BPM 是每分鐘幾拍。戰鬥音樂常常在 130 到 170。",
  goals:[{t:"速度調到 130 以上",f:x=>x.s.bpm>=130},{t:"放鼓和律動，讓它往前衝",f:x=>x.has("drum")&&x.has("pulse")},{t:"最滿的地方有 4 層以上",f:x=>max(x.lay)>=4},heard]},
 {id:"orch",star:"orch",w:1,n:"召喚交響樂團",sc:"boss",cells:4,tr:["drum","bass","harm","pulse","lead"],
  say:["任務：電影預告片的感覺。這些是真的樂器一個音一個音錄下來的。","弦樂鋪底、銅管出擊、大鼓撐場。有 ★ 的積木都是樂團的樂器。"],daw:"弦樂、銅管、木管、打擊，是管弦樂團的四大家族。",
  goals:[{t:"用 3 種管弦樂器的積木（有 ★ 的都算）",c:x=>[x.n("orch"),3],f:x=>x.n("orch")>=3},{t:"有弦樂，也有銅管（小號、法國號、低音銅管）",f:x=>x.ins(STRINGS)&&x.ins(BRASS)},heard]},
 {id:"calm",star:"calm",w:1,n:"日出探索",sc:"calm",cells:4,tr:["drum","bass","harm","pulse","lead"],
  say:["任務：主角站在山頂，看著自己蓋的世界。","這次的祕訣是「少」。留空間，畫面才會大。"],daw:"會加很厲害，會拿掉更厲害。",
  goals:[{t:"速度在 100 以下",f:x=>x.s.bpm<=100},{t:"用 2 種溫柔的積木（有 ★ 的都算）",c:x=>[x.n("calm"),2],f:x=>x.n("calm")>=2},{t:"最多只有 3 層同時響",f:x=>filled(x)>=2&&max(x.lay)<=3},heard]},
 {id:"cave",star:"fear",w:1,n:"黑暗洞穴",sc:"cave",cells:5,tr:["drum","bass","harm","pulse","lead","fx"],
  say:["任務：火把快熄了，後面好像有東西……","在中間留一格完全空白。突然安靜下來，比什麼聲音都可怕。"],daw:"休息也是音樂的一部分。恐怖片最常用的武器就是安靜。",
  goals:[{t:"用 2 種可怕的積木（有 ★ 的都算）",c:x=>[x.n("fear"),2],f:x=>x.n("fear")>=2},{t:"中間有一格完全沒有聲音",f:x=>{const e=x.end;return x.lay.some((v,c)=>c>0&&c<e-1&&v===0)}},heard]},

 {id:"build",w:2,n:"越來越近",sc:"battle",cells:6,tr:["drum","bass","harm","pulse","lead"],
  say:["敵人從遠遠的地方走過來。一開始只有一兩層，然後一層一層加上去。","看軌道最上面的「能量條」，讓它像樓梯一樣往上爬。"],daw:"這叫 Build-up，製作人用「加軌道」來製造期待。",
  goals:[{t:"第 1 格只有 1 到 2 層",f:x=>x.lay[0]>=1&&x.lay[0]<=2},{t:"6 格都有聲音，能量一路往上不往下掉",f:x=>x.lay.every((v,c)=>c===0||v>=x.lay[c-1])&&filled(x)===x.cells},{t:"最後一格有 4 層以上",f:x=>x.lay[x.cells-1]>=4},heard]},
 {id:"drop",w:2,n:"蓄力，爆發！",sc:"battle",cells:6,tr:["drum","bass","harm","pulse","lead","fx"],seed:[["p1",0,3],["b2",0,2]],
  say:["大招要先集氣！「蓄力上升」放在爆發的前一格，「大爆炸」放在爆發的第一格。","爆發前拿掉一些樂器，爆發時會更猛。"],daw:"EDM 裡叫 Riser 和 Drop，電影配樂和遊戲音樂也都在用。",
  goals:[{t:"放一塊「蓄力上升」",f:x=>x.ids.has("x1")},{t:"緊接著的下一格放「大爆炸」",f:x=>x.drop()>=0},{t:"爆炸那一格有 4 層以上（不算音效）",f:x=>x.drop()>=0&&x.lay[x.drop()]>=4},heard]},
 {id:"video",w:2,n:"對準畫面",sc:"boss",cells:6,tr:["drum","bass","harm","pulse","lead","fx"],marks:[{c:2,n:"發現敵人"},{c:4,n:"魔王出現"}],
  say:["軌道上有兩面旗子，代表影片裡發生事情的時間。讓音樂在旗子那裡改變。","也可以按「🎬 影片」放進你自己錄的遊戲畫面，邊看邊編。影片只在你的裝置上播，不會上傳。"],daw:"電影配樂家叫這個 Hit Point：音樂和畫面同時發生，觀眾會起雞皮疙瘩。",
  goals:[{t:"「發現敵人」那格，有新的積木加入",f:x=>x.s.clips.some(k=>k.c===2)},{t:"「魔王出現」那格放一個音效",f:x=>x.s.clips.some(k=>k.t==="fx"&&k.c===4)},{t:"魔王出現後，層數比最前面多",f:x=>x.lay[4]>x.lay[0]&&x.lay[0]>0},heard]},
 {id:"form",w:2,n:"開場・大戰・收尾",sc:"boss",cells:8,tr:["drum","bass","harm","pulse","lead","fx"],
  say:["一支影片的配樂，通常有三段：開場帶氣氛、大戰最滿、收尾慢慢退掉。","可以按「帶入作品」把前面關卡做的拿來接著用。"],daw:"8 格＝16 小節。看能量條，像一座山就對了。",
  goals:[{t:"第 1 格 1 到 2 層",f:x=>x.lay[0]>=1&&x.lay[0]<=2},{t:"中間有 4 層以上",f:x=>max(x.lay.slice(1,x.end-1))>=4},{t:"最後一格回到 1 到 2 層",f:x=>x.end>=3&&x.lay[x.end-1]>=1&&x.lay[x.end-1]<=2},heard]},

 {id:"open",w:3,n:"打開積木",sc:"battle",cells:4,tr:["drum","bass","harm","pulse","lead"],seed:[["d2",0,4],["b1",0,4],["l1",0,4]],
  say:["積木裡面其實是一個一個音符。點一下主旋律的積木，按「✏️ 打開」看看。","這個畫面叫鋼琴捲簾（Piano Roll），所有 DAW 都有。越上面越高，越右邊越晚。"],daw:"亮的格子是和弦音，放在那裡一定好聽。",
  goals:[{t:"打開一塊積木",f:x=>x.ev.opened},{t:"改 3 個以上的音，按「完成」",f:x=>x.ev.edited>=3},heard]},
 {id:"write",w:3,n:"你的主題曲",sc:"battle",cells:4,tr:["drum","bass","harm","pulse","lead"],seed:[["d1",0,4],["p1",0,4],["b2",0,4]],
  say:["按主旋律那排的「＋ 自己寫」，寫一條屬於你頻道的主題。","小訣竅：先寫一小節，再重複一次、改一兩個音，就很像真的主題曲了。"],daw:"開頭短短幾個音讓人一聽就認得，叫做 Motif（動機）。",
  goals:[{t:"自己寫一塊主旋律（6 個音以上）",f:x=>x.own("lead")&&x.own("lead").notes.length>=6},{t:"跟其他積木一起響",f:x=>!!x.own("lead")&&max(x.lay)>=3},heard]},
 {id:"beat",w:3,n:"自己寫鼓",sc:"chip",cells:4,tr:["drum","bass","harm","pulse","lead"],seed:[["b4",0,4],["p2",0,4]],
  say:["按鼓那排的「＋ 自己寫」。每一行是一種鼓，點格子就會打。","從這個開始：大鼓放第 1、3 拍，小鼓放第 2、4 拍。"],daw:"鼓的格子叫 Step Sequencer，做 Beat 的人每天都在用。",
  goals:[{t:"自己寫一塊鼓（8 下以上）",f:x=>x.own("drum")&&x.own("drum").notes.length>=8},{t:"用到 2 種以上的鼓",f:x=>x.own("drum")&&new Set(x.own("drum").notes.map(n=>n.p)).size>=2},heard]},
 {id:"mix",w:3,n:"混音師",sc:"boss",cells:4,tr:["drum","bass","harm","pulse","lead"],seed:[["d5",0,4],["b7",0,4],["h3",0,4],["p1",0,4],["l1",0,4]],
  say:["五軌一起響，主旋律被蓋住了？打開「🎚 混音」調音量。","S 是只聽這一軌，M 是先關掉這一軌。"],daw:"S＝Solo，M＝Mute。混音就是讓每個聲音都有自己的位子。",
  goals:[{t:"用 S 單獨聽一軌",f:x=>x.ev.solo},{t:"調整 2 軌以上的音量",f:x=>Object.values(x.s.mix).filter(m=>Math.abs(m.v-.8)>.04).length>=2},{t:"關掉所有 S，再從頭聽一遍",f:x=>x.ev.played&&!Object.values(x.s.mix).some(m=>m.s)}]},
 {id:"final",w:3,n:"最終任務：你的影片配樂",sc:"battle",cells:8,tr:["drum","bass","harm","pulse","lead","fx"],
  say:["最後一關沒有標準答案。選場景、選和弦，做一首真的可以放進影片的配樂。","做好按「⬇ 下載」：WAV 可以直接放進剪輯軟體，MIDI 可以用 GarageBand 或 Logic 繼續編。"],daw:"MIDI 檔裡是音符，不是聲音。換上別的音色，就是另一首曲子。",
  goals:[{t:"6 格以上（12 小節）",f:x=>x.end>=6},{t:"用到 4 種以上的軌道",f:x=>new Set(x.s.clips.map(k=>k.t)).size>=4},{t:"有安靜的地方，也有熱鬧的地方（差 2 層以上）",f:x=>{const a=x.lay.slice(0,x.end);return a.length>0&&max(a)-Math.min(...a)>=2}},{t:"用到自己寫或改過的積木",f:x=>x.anyOwn},{t:"下載你的作品",f:x=>x.ev.wav||x.ev.midi}]}];
const STUDIO={id:"studio",w:-1,n:"自由創作",sc:"battle",cells:8,studio:true,tr:["drum","bass","harm","pulse","lead","fx"],say:["沒有任務，想做什麼就做什麼。按「＋8 小節」可以一直加長。","想做很長的音樂？先做好幾個段落，再按「🧩 排整首歌」接起來。","不知道怎麼開始？選一個場景，按「聽示範」。"],daw:"",goals:[]};
const RANKS=["見習生","節奏戰士","低音騎士","和弦法師","編曲隊長","場景獵人","結構指揮官","旋律鍛造師","混音大師","傳說製作人"];
