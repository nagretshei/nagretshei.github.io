"use strict";
// ===== 關卡內容：改文字、加關卡都在這裡 =====
// meter 每小節幾拍｜bars 小節數｜scales 音階（兩個就會出現切換鈕）｜lens 可用長度（1=半拍 2=一拍 4=兩拍 8=四拍）
// lane 可用和弦（0=I 1=IV 2=V 3=V7，小調時是 i iv V V7）
// blocks 積木大小（2=一小節 1=半小節，不寫就兩種都有）｜hearts 顯示愛心提示｜plainChords 載入作品時不帶和弦
// tap 打拍子（beat 跟拍、rhythm 打自己的節奏）
// save 存進寶盒的種類（Q 問句 A 樂段 B 對比段 V 變奏）｜need 要從寶盒拿哪一種｜goals 回傳 [文字, 是否完成]
const WORLDS=["節拍草原","樂句森林","和弦城堡","月光小調","曲式天空"];
const LEVELS=[
{id:"five",w:0,title:"五個音符精靈",meter:4,bars:2,plain:true,scales:["five"],
 intro:["Do、Re、Mi、Fa、Sol 住在不同的樓層，越高的音住越高。","把精靈放進格子，按播放，旋律會變成天上的星座。"],
 goals:c=>[["放 5 個以上的音",c.n.length>=5],["從頭聽到尾",c.ev.played]],
 learned:"音有高有低，排在一起就成了旋律。"},
{id:"bar4",w:0,title:"小節線和強拍",meter:4,bars:2,scales:["five"],beat:true,tap:"beat",
 intro:["音樂會每幾拍分成一組，一組叫一個「小節」，中間用小節線隔開。","四拍子數「1、2、3、4」，第 1 拍最重。放好旋律後，按「打拍子」跟著打，或按「用拍手」真的拍手！"],
 goals:c=>[["每小節第 1 拍都有音",c.eachBar(b=>c.at(b,0))],["跟著打拍子過關",c.ev.tap]],
 learned:"四拍子：強、弱、次強、弱。小節線右邊的第 1 拍最重。"},
{id:"bar3",w:0,title:"三拍子圓舞曲",meter:3,bars:4,scales:["five"],beat:true,tap:"beat",
 intro:["這次一小節只有三拍，數「1、2、3」，像在轉圈跳舞。","身體跟著第 1 拍踏下去，感覺跟四拍子哪裡不一樣？"],
 goals:c=>[["每小節第 1 拍都有音",c.eachBar(b=>c.at(b,0))],["跟著打拍子過關",c.ev.tap]],
 learned:"三拍子：強、弱、弱。華爾滋就是三拍子。"},
{id:"long",w:0,title:"長音和休息",meter:4,bars:4,scales:["five"],lens:[2,4,8],beat:true,
 intro:["四分音符唱 1 拍，二分音符唱 2 拍，全音符唱 4 拍。","空格是「休止符」。安靜也是音樂的一部分，拍子還是要在心裡數。"],
 goals:c=>[["用 2 個以上的長音",c.n.filter(n=>n.l>=4).length>=2],["留 1 拍以上的休息",c.n.length>0&&c.rest>=2],["從頭聽到尾",c.ev.played]],
 learned:"音有長有短，休止符讓音樂可以呼吸。"},
{id:"run",w:0,title:"跑步的八分音符",meter:4,bars:2,scales:["five"],lens:[1,2,4],beat:true,tap:"rhythm",
 intro:["八分音符只有半拍，兩個加起來剛好 1 拍，唸「跑跑」。四分音符唸「走」。","選八分音符後，格子會分成左右兩半。最後把「自己寫的節奏」打出來！"],
 goals:c=>[["用 4 個以上的八分音符",c.n.filter(n=>n.l===1).length>=4],["打出自己的節奏",c.ev.tap]],
 learned:"兩個八分音符＝一個四分音符。"},

{id:"step",w:1,title:"走路和跳躍",meter:4,bars:2,scales:["major"],lens:[1,2,4],
 intro:["現在有 8 個音了，從 Do 到高音 Do，這就是 C 大調音階。","到隔壁的音叫「級進」，像走路；跳過一個以上叫「跳進」。看星座的線，平的是走，陡的是跳。"],
 goals:c=>[["走路 3 次以上",c.steps>=3],["跳躍 2 次以上",c.leaps>=2],["從頭聽到尾",c.ev.played]],
 learned:"級進聽起來平順，跳進聽起來有精神。好旋律常常兩種都有。"},
{id:"ask",w:1,title:"四小節的問句",meter:4,bars:4,scales:["major"],lens:[1,2,4],save:"Q",
 intro:["四小節可以組成一個「樂句」，像說一句話。","先寫一個「問句」：最後不要停在 Do，聽起來就像話還沒說完。停在 Re 或 Sol 特別像在問問題。"],
 goals:c=>[["每小節都有音",c.eachBar(b=>c.inBar(b).length)],["最後一個音不是 Do",c.n.length>0&&!c.home],["存進寶盒",c.ev.saved]],
 learned:"沒有回到 Do，音樂就像在問問題。"},
{id:"answer",w:1,title:"對稱的答句",meter:4,bars:8,lock:4,scales:["major"],lens:[1,2,4],need:"Q",save:"A",
 intro:["前面 4 小節是你的問句，現在寫 4 小節的答句，合起來就是 8 小節。","開頭借用問句的樣子，最後回到 Do，聽起來就像回家了。"],
 goals:c=>[["答句開頭和問句一樣",c.same(0,4)],["答句每小節都有音",[4,5,6,7].every(b=>c.inBar(b).length)],["最後停在 Do",c.home&&c.last.s>=48],["存進寶盒",c.ev.saved]],
 learned:"4 小節問＋4 小節答，就是對稱的 8 小節樂段。"},

{id:"blocks",w:2,title:"和弦積木",meter:4,bars:4,scales:["major"],lens:[1,2,4],lane:[0,1,2],need:"Q",plainChords:true,
 intro:["旋律下面可以墊「和弦」，聽起來會變得更飽滿。每塊積木是一個和弦。","把積木拖到旋律下面，放開就會聽到合起來的聲音。長的是一小節，短的是半小節。","這關沒有標準答案，用耳朵選你喜歡的！"],
 goals:c=>[["把下面排滿積木",c.full],["從頭聽一次",c.ev.first],["換一塊，再聽一次比較看看",c.ev.twice]],
 learned:"同一段旋律換了和弦，感覺就會不一樣。"},
{id:"triad",w:2,title:"疊一疊三和弦",meter:3,bars:1,poly:true,slow:2,scales:["nine"],heads:["I","IV","V"],
 intro:["剛才的積木裡面，其實住著三個音。疊法：從主人開始，跳過一個鄰居，再跳過一個鄰居。","I 的主人是 Do，IV 的主人是 Fa，V 的主人是 Sol。同一格可以疊好幾隻精靈。"],
 goals:c=>[["I：從 Do 往上疊",c.stack(0,[0,2,4])],["IV：從 Fa 往上疊",c.stack(1,[3,5,7])],["V：從 Sol 往上疊",c.stack(2,[4,6,8])],["聽聽看",c.ev.played]],
 learned:"I 是 Do Mi Sol，IV 是 Fa La Do，V 是 Sol Si Re。"},
{id:"road",w:2,title:"和弦回家路",meter:4,bars:4,scales:["major"],lens:[1,2,4],lane:[0,1,2],
 intro:["I 是家，IV 是出門散步，V 是快到家了、好想回去。","拖積木排出一條從家出發、再回到家的路。上面也可以自己加旋律。"],
 goals:c=>[["排滿積木，從 I 出發",c.full&&c.seq[0]===0],["中間經過 IV",c.seq.slice(1,-1).includes(1)],["最後用 V 回到 I",c.seq.slice(-2).join()==="2,0"],["從頭聽到尾",c.ev.played]],
 learned:"I → IV → V → I 是很多歌都在用的和弦路線。"},
{id:"seven",w:2,title:"V7 的魔法",meter:4,bars:5,scales:["major"],lens:[1,2,4],lane:[0,1,2,3],compare:true,
 intro:["在 V 上面再疊一個 Fa，就變成 V7，聽起來更緊張，更想回家。","先按上面的黃色按鈕 ① 和 ②，聽聽差別。再把格子下面的彩色積木，照 I、IV、V、V7、I 的順序拖進「和弦」那一排。"],
 goals:c=>[["聽過停在 V7",c.ev.hang],["聽過 V7 回到 I",c.ev.solve],["排出 I IV V V7 I",c.full&&c.seq.join()==="0,1,2,3,0"],["從頭聽到尾",c.ev.played]],
 learned:"V7 裡的 Si 想往上到 Do，Fa 想往下到 Mi，所以特別想回到 I。"},
{id:"dress",w:2,title:"幫旋律配和弦",meter:4,bars:8,scales:["major"],lens:[1,2,4],lane:[0,1,2,3],need:"A",save:"A",hearts:true,
 intro:["從寶盒拿出你的 8 小節，用積木幫它配和弦。","積木上面的第一個音如果住在和弦裡，就會出現愛心。愛心是提示，最後還是用耳朵決定。"],
 goals:c=>[["排滿和弦積木",c.full],["5 個以上的愛心",c.hearts>=5],["最後用 V 或 V7 回到 I",c.seq.at(-1)===0&&c.seq.at(-2)>=2],["存進寶盒",c.ev.saved]],
 learned:"選有旋律音的和弦，聽起來最合。"},

{id:"moon",w:3,title:"Mi 降下來了",meter:4,bars:4,scales:["five","cminor"],lens:[1,2,4],
 intro:["把 Mi 降低一點點，變成 Mi♭，大調就變成了小調。在鋼琴上，Mi♭ 是 Mi 左邊的黑鍵。","寫一段旋律，用大調和小調各聽一次。你覺得像什麼天氣？"],
 goals:c=>[["旋律裡有 Mi",c.n.some(n=>n.r===2)],["用大調聽一次",c.ev.five],["用小調聽一次",c.ev.cminor]],
 learned:"大調和小調，差別最明顯的就是第三個音。"},
{id:"amin",w:3,title:"La 小調的夜晚",meter:4,bars:4,scales:["aminor"],lens:[1,2,4],lane:[0,1,3],
 intro:["小調也可以從 La 出發，這次 La 才是家。","Sol 升高變成 Sol♯，會很想回到 La。和弦也有小調版：i、iv、V7，小寫代表小和弦。"],
 goals:c=>[["每小節都有音",c.eachBar(b=>c.inBar(b).length)],["最後停在 La",c.home],["從 i 出發，用 V7 回到 i",c.full&&c.seq[0]===0&&c.seq.slice(-2).join()==="3,0"],["從頭聽到尾",c.ev.played]],
 learned:"換一個音當家，整首曲子的顏色就不同了。"},

{id:"bpart",w:4,title:"不一樣的 B 段",meter:4,bars:8,scales:["aminor","major"],lens:[1,2,4],lane:[0,1,2,3],copy:true,save:"B",
 intro:["一直聽 A 會膩，所以需要一段不一樣的 B。","可以換成小調、換節奏，或換到比較高的地方。寫好前 4 小節，可以複製到後面再修改。"],
 goals:c=>[["每小節都有音",c.eachBar(b=>c.inBar(b).length)],["排滿和弦積木",c.full],["最後回到家（音階最低或最高的音）",c.home],["存進寶盒",c.ev.saved]],
 learned:"對比讓音樂有新鮮感。"},
{id:"aba",w:4,title:"ABA 列車",train:3,
 intro:["把寶盒裡的段落排成三節車廂。","A 出發，去 B 旅行，再回到 A。再次聽到 A 的時候，有沒有回家的感覺？"],
 goals:c=>[["第一節是 A",c.k[0]==="A"],["第二節是 B",c.k[1]==="B"],["第三節回到 A",c.k[2]==="A"&&c.cars[2]===c.cars[0]],["從頭聽到尾",c.ev.played]],
 learned:"ABA 叫做三段體：出發、旅行、回家。"},
{id:"vary",w:4,title:"換新衣的 A′",meter:4,bars:8,scales:["major"],lens:[1,2,4],lane:[0,1,2,3],need:"A",save:"V",
 intro:["A 再回來的時候，可以換一點點，唸作「A 撇」。","改幾個音、加幾個八分音符都可以，但要讓人聽得出來還是 A。"],
 goals:c=>[["改了 2 個以上的地方",c.diff>=2],["還有一半以上和 A 一樣",c.keep>=.5],["存進寶盒",c.ev.saved]],
 learned:"重複讓人記得，變化讓人驚喜。"},
{id:"concert",w:4,title:"我的音樂會",train:8,
 intro:["你是作曲家了！用寶盒裡的段落排出自己的曲子，最多 8 節車廂。","可以是 A B A′，也可以是 A A B A。做好後下載下來，放給家人聽。"],
 goals:c=>[["排 4 節以上",c.cars.length>=4],["有 A 也有 B",c.k.includes("A")&&c.k.includes("B")],["從頭聽到尾",c.ev.played],["下載作品",c.ev.wav]],
 learned:"你完成了一首有開頭、變化和結尾的曲子！"}
];
// 還沒有作品時用的範例。數字是音階第幾個音（0 起算），- 延長一拍，| 小節線
const SAMPLES={
 Q:{name:"範例問句",scale:"major",tune:"0 2 1 2|3 2 4 -|5 4 2 0|1 - - -",chords:[0,0,1,2]},
 A:{name:"範例 A",scale:"major",tune:"0 2 1 2|3 2 4 -|5 4 2 0|1 - - -|0 2 1 2|3 2 4 -|5 4 3 1|0 - - -",chords:[0,0,1,2,0,0,3,0]},
 B:{name:"範例 B",scale:"aminor",tune:"4 3 2 4|3 - 5 -|2 1 0 2|1 - - -|4 3 2 4|5 - 3 -|1 3 1 6|0 - - -",chords:[0,1,0,3,0,1,3,0]}
};
