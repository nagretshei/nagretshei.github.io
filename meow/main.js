import { Engine, mtof } from './audio.js';
import { Cat, COATS } from './cat.js';
import { openCamera, closeCamera, readHand } from './hand.js';

const $ = id => document.getElementById(id), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const cv = $('cv'), c = cv.getContext('2d'), video = $('video');
const TOOLS = { wand: '逗貓棒', laser: '雷射筆', hand: '用手摸' };
const PADS = [null, { n: '咚', col: '#E98A3A' }, { n: '啪', col: '#F2C84B' }, { n: '喵', col: '#7FC4B4' }];

// ───────── 房間 ─────────  goal() 回傳 0–1 的完成度
const ROOMS = [
  { id: 'free', name: '自由玩', tool: 'wand', title: '貓的客廳', idea: '揮高揮低，貓就唱高唱低；跳起來抓到會有回音；用手摸會呼嚕。', mission: '用鏡頭時：握拳是逗貓棒，伸出食指是雷射筆，張開手掌是摸貓。' },
  { id: 'pitch', name: '高低音', tool: 'wand', title: '音高：一秒振動幾次', idea: '羽毛舉得越高，聲音每秒振動越多次，聽起來就越高。看牆上的波，高音會擠得比較密。', mission: '讓貓唱到最低的音，再唱到最高的音。', goal: s => (s.low + s.high) / 2 },
  { id: 'filter', name: '亮和暗', tool: 'laser', title: '濾波器：把高的聲音擋掉', idea: '雷射往左，濾波器只讓低的聲音通過，音樂像關在門後面。往右，高的聲音也放出來，就變亮了。', mission: '帶貓跑到最左邊，再跑到最右邊。', goal: s => (s.low + s.high) / 2 },
  { id: 'purr', name: '呼嚕', tool: 'hand', title: 'LFO：讓音量自己一直動', idea: '呼嚕是低低的聲音，音量一下大、一下小。慢的時候數得出來，快到一秒二十幾次，就黏成呼嚕呼嚕了。', mission: '一直摸貓，讓呼嚕快到每秒 20 次。', goal: s => s.rate / 20 },
  { id: 'pan', name: '左和右', tool: 'laser', title: '聲像：聲音在左邊還是右邊', idea: '貓跑到左邊，左耳就比較大聲；跑到右邊，右耳比較大聲。閉上眼睛也猜得到貓在哪裡。', mission: '戴上耳機，帶貓跑到最左邊和最右邊。', goal: s => (s.low + s.high) / 2 },
  { id: 'echo', name: '回音', tool: 'wand', title: '延遲：晚一點再放一次', idea: '把聲音存起來，晚一點小聲地再放，就是回音。貓跳得越高，回音就越多次。', mission: '把羽毛舉高，讓貓跳起來抓到 3 次。', goal: s => s.catches / 3 },
  { id: 'beat', name: '貓踏節奏', tool: 'laser', title: '音序器：排好格子，自動重複', idea: '八個腳踏墊會從左到右輪流響，一直重複。雷射停在墊子上，貓就會撲過去換聲音：咚、啪、喵、關。', mission: '讓貓點亮 4 個墊子，做出自己的節奏。', goal: s => s.pads.filter(Boolean).length / 4 },
];
let room = ROOMS[0], tool = 'wand', eng = null, W = 1280, H = 720, scale = 1, floorY = 540, topY = 92, T = 0;
const freshStats = () => ({ low: 0, high: 0, rate: 0, catches: 0, pads: Array(8).fill(0) });
let stats = freshStats(), won = false, pads = Array(8).fill(0), playPad = -1;
let done = {}; try { done = JSON.parse(localStorage.getItem('meow-progress')) || {}; } catch { done = {}; }
const cat = new Cat();
const ptr = { x: 700, y: 330, sx: 700, sy: 330, src: 'mouse', seen: false };                 // 手或滑鼠的位置
const toy = { x: 700, y: 420, vx: 0, vy: 0, speed: 0, still: 0, kind: 'wand', active: true, h: 0 };
let pet = 0, purrRate = 0, notes = [], floats = [], ticks = [], hearts = [], camOn = false, handLost = 9, held = null, heldN = 0, handPts = null, lastPitch = 0, cutoff = 14000, panV = 0, lastMew = 0;

// ───────── 版面 ─────────
const tall = () => innerWidth < innerHeight * 0.8; // 手機直拿：貓放大，畫框和鏡子上下排
function resize() {
  const d = Math.min(2, devicePixelRatio || 1), vw = innerWidth, vh = innerHeight; cv.width = vw * d; cv.height = vh * d;
  W = tall() ? 640 : Math.max(860, Math.min(1500, 720 * vw / vh)); scale = vw / W; H = vh / scale;
  const cardH = (vh - 14 - $('card').getBoundingClientRect().top) / scale; topY = ($('top').offsetHeight + 24) / scale; floorY = Math.max(H * 0.5, H - cardH - 62 / Math.min(1, scale) * 0.75); cv._d = d;
}
addEventListener('resize', resize);
addEventListener('pointermove', e => { if (e.target !== cv && ptr.src !== 'mouse') return; ptr.src = 'mouse'; ptr.x = e.clientX / scale; ptr.y = e.clientY / scale; ptr.seen = true; });
cv.addEventListener('pointerdown', e => { ptr.src = 'mouse'; ptr.x = e.clientX / scale; ptr.y = e.clientY / scale; ptr.seen = true; });
const padX = i => { const m = tall() ? 40 : 130, w = (W - 2 * m) / 8; return m + w * (i + 0.5); };

function setRoom(r) {
  room = r; stats = freshStats(); won = false; pads = Array(8).fill(0); pet = 0; notes = []; floats = []; cat.x = W / 2; cat.y = 0; cat.vx = 0; cat.go('sit');
  setTool(r.tool);
  $('card').querySelector('h2').textContent = r.title; $('idea').textContent = r.idea; $('mission').textContent = (r.goal ? '任務：' : '') + r.mission; $('mission').className = ''; $('next').hidden = true;
  $('tools').hidden = r.id !== 'free';
  [...$('rooms').children].forEach((b, i) => { b.setAttribute('aria-current', ROOMS[i] === r); b.classList.toggle('done', !!done[ROOMS[i].id]); });
  $('rooms').children[ROOMS.indexOf(r)].scrollIntoView({ block: 'nearest', inline: 'center' });
  if (eng) mixForRoom(); resize();
}
function mixForRoom() {
  eng.drums = room.id !== 'beat';
  eng.set(eng.music.gain, { purr: 0.3, pan: 0.4, pitch: 0.75, beat: 0.8 }[room.id] ?? 1, 0.2);
  eng.set(eng.send.gain, room.id === 'free' ? 0.12 : 0, 0.05); eng.purr(0, 1);
}
function setTool(t) { tool = toy.kind = t; toy.still = 0; [...$('tools').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t)); }
ROOMS.forEach(r => { const b = document.createElement('button'); b.textContent = r.name; b.onclick = () => setRoom(r); $('rooms').append(b); });
Object.entries(TOOLS).forEach(([t, n]) => { const b = document.createElement('button'); b.textContent = n; b.dataset.t = t; b.onclick = () => setTool(t); $('tools').append(b); });
Object.entries(COATS).forEach(([k, v]) => { const b = document.createElement('button'); b.className = 'coat'; b.textContent = `${v.name}：${v.waveName}`; b.setAttribute('aria-pressed', k === cat.coat);
  b.onclick = () => { cat.coat = k; if (eng) { eng.wave = v.wave; sing(eng.ctx.currentTime + 0.05, 67, 0.55); } [...$('coats').children].forEach(x => x.setAttribute('aria-pressed', x === b)); }; $('coats').append(b); });
$('next').onclick = () => setRoom(ROOMS[(ROOMS.indexOf(room) + 1) % ROOMS.length]);
$('setBtn').onclick = () => { $('panel').hidden = !$('panel').hidden; $('setBtn').setAttribute('aria-expanded', !$('panel').hidden); };
$('vCat').oninput = e => eng?.set(eng.catVol.gain, +e.target.value); $('vMus').oninput = e => eng?.set(eng.musicVol.gain, +e.target.value);
$('vBpm').oninput = e => { $('bpmT').textContent = e.target.value; eng?.setTempo(+e.target.value); };
let toastT; function toast(m, ms = 4500) { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, ms); }

// ───────── 開始 ─────────
async function begin() {
  if (!eng) {
    eng = new Engine(new (window.AudioContext || window.webkitAudioContext)()); eng.wave = COATS[cat.coat].wave; eng.onTick = onTick;
    eng.catVol.gain.value = +$('vCat').value; eng.musicVol.gain.value = +$('vMus').value; eng.setTempo(+$('vBpm').value);
    setInterval(() => eng.schedule(), 25); mixForRoom(); eng.start();
  }
  await eng.ctx.resume(); $('start').hidden = true; document.body.classList.remove('intro'); resize();
}
async function toggleCam() {
  if (camOn) { closeCamera(video); camOn = false; handPts = null; ptr.src = 'mouse'; $('camBtn').textContent = '開鏡頭'; return; }
  $('camBtn').disabled = $('goCam').disabled = true; $('goCam').textContent = '正在準備鏡頭…'; toast('正在載入手部偵測，第一次會久一點。', 60000);
  try { await openCamera(video); camOn = true; handLost = 0; $('camBtn').textContent = '關鏡頭'; toast('把手舉到鏡頭前，離遠一點比較好偵測。'); }
  catch (e) {
    console.error(e); closeCamera(video);
    toast({ NotAllowedError: '鏡頭沒有開啟：瀏覽器沒有拿到鏡頭權限。可以在網址列旁邊允許，現在先用滑鼠玩。', NotFoundError: '找不到鏡頭，先用滑鼠或手指玩。', NotReadableError: '鏡頭正被其他程式使用，關掉那個程式再試一次。' }[e.name] || (e.message === 'insecure' ? '這個網址不能用鏡頭，請用 https 或 localhost 開啟。' : '手部偵測沒有載入成功，請檢查網路後再試一次。'), 9000);
  }
  $('camBtn').disabled = $('goCam').disabled = false; $('goCam').textContent = '開鏡頭，用手玩';
}
$('goMouse').onclick = begin; $('goCam').onclick = async () => { const b = begin(); await toggleCam(); await b; }; $('camBtn').onclick = toggleCam;

// ───────── 聲音事件 ─────────
function sing(t, midi, dur, vel = 1, word) { eng.meow(t, midi, dur, vel); notes.push({ t, end: t + dur, midi }); floats.push({ t, word: word || (dur > 0.4 ? '喵～' : '喵'), x: 0, life: 1.1, size: 30 }); lastPitch = midi; lastMew = t; }
const height01 = () => clamp((toy.h - 25) / (floorY - 25 - 175));
function onTick(step, t, beat) {
  const e = step % 8; ticks.push({ t, e });
  if (room.id === 'beat') { const p = pads[e]; if (p === 1) eng.kick(t, 0.75); if (p === 2) eng.clap(t); if (p === 3) sing(t, eng.pitchFor(0.35 + (e % 3) * 0.12, step), beat * 0.42, 0.8); return; }
  const active = tool === 'wand' && toy.speed > 45 && cat.state !== 'sleep';
  if ((room.id === 'pitch' || room.id === 'free') && active) {
    const h = height01(), m = eng.pitchFor(h, step), long = e % 4 === 2 && toy.speed < 260;
    if (t < lastMew + 0.02 || (m === lastPitch && e % 2) || notes.some(n => n.end > t + 0.03)) return;
    sing(t, m, beat * (long ? 0.95 : 0.46), 0.85);
    if (room.id === 'pitch') { if (m <= 63) stats.low = 1; if (m >= 81) stats.high = 1; }
  }
  if (room.id === 'pan' && e % 4 === 0 && toy.speed > 20) sing(t, eng.pitchFor(e ? 0.45 : 0.3, step), beat * 0.6, 0.8);
}
function catEvents() {
  for (const ev of cat.events.splice(0)) {
    if (!eng) continue; const now = eng.ctx.currentTime + 0.01;
    if (ev.type === 'step') eng.jingle(now);
    if (ev.type === 'wake') sing(now, 65, 0.3, 0.6, '嗯？');
    if (ev.type === 'catch') {
      const h = clamp(ev.height / 260), n = Math.round(2 + h * 5); eng.set(eng.fb.gain, 0.3 + h * 0.42, 0.01); eng.set(eng.send.gain, 0.75, 0.005);
      const d = 0.24; sing(now + 0.03, eng.pitchFor(0.35 + h * 0.4, eng.step & ~1), d, 1, '喵！');
      setTimeout(() => room.id === 'echo' || room.id === 'free' ? eng.set(eng.send.gain, room.id === 'free' ? 0.12 : 0, 0.02) : 0, 420);
      for (let i = 1; i <= n; i++) floats.push({ t: now + 0.03 + i * eng.echoTime, word: '喵', x: i * 46, life: 0.8, size: 30 * (1 - i / (n + 2)), echo: true });
      stats.catches++; stats.echo = { t: now + 0.03, n, fb: 0.3 + h * 0.42 };
    }
    if (ev.type === 'land' && ev.kind === 'laser') {
      if (room.id === 'beat') { let b = 0; for (let i = 1; i < 8; i++) if (Math.abs(padX(i) - ev.x) < Math.abs(padX(b) - ev.x)) b = i; pads[b] = (pads[b] + 1) % 4; stats.pads = pads; const p = pads[b]; if (p === 1) eng.kick(now, 0.6); if (p === 2) eng.clap(now, 0.4); if (p === 3) sing(now, 65, 0.2, 0.7); }
      else sing(now, eng.pitchFor(0.5, eng.step), 0.2, 0.7, '喵？');
    }
  }
}

// ───────── 每一格更新 ─────────
function readCamera(dt) {
  if (!camOn) return; const r = readHand(video); handLost += dt;
  if (r === undefined) return; if (!r) { if (handLost > 0.4) handPts = null; return; }
  handLost = 0; handPts = r.points; ptr.src = 'cam'; ptr.seen = true;
  if (room.id === 'free' && $('gest').checked && r.gesture) { if (r.gesture === held) heldN++; else { held = r.gesture; heldN = 0; } if (heldN === 7 && tool !== held) setTool(held); }
  const p = tool === 'laser' ? r.points[8] : tool === 'hand' ? r.points[9] : r.points[5];
  ptr.x = clamp((1 - p.x - 0.5) * 1.4 + 0.5, 0.02, 0.98) * W; ptr.y = clamp((p.y - 0.5) * 1.45 + 0.5, 0.02, 0.98) * H; // 放大手的範圍，不用伸到畫面邊緣
}
function update(dt) {
  T += dt; readCamera(dt);
  const dist = Math.hypot(ptr.x - ptr.sx, ptr.y - ptr.sy), k = 1 - Math.exp(-dt * (ptr.src === 'cam' ? 7 + dist * 0.06 : 40)); // 手抖時多平滑，快動作時少平滑
  ptr.sx = lerp(ptr.sx, ptr.x, k); ptr.sy = lerp(ptr.sy, ptr.y, k);
  const ox = toy.x, oy = toy.y;
  if (tool === 'wand') { // 羽毛用彈簧吊在棒子下面
    const n = 3; for (let i = 0; i < n; i++) { const d = dt / n, tx = ptr.sx, ty = ptr.sy + 70; toy.vx += ((tx - toy.x) * 95 - toy.vx * 7) * d; toy.vy += ((ty - toy.y) * 130 - toy.vy * 10) * d; toy.x += toy.vx * d; toy.y += toy.vy * d; }
    toy.y = Math.min(toy.y, floorY - 12);
  } else { toy.x = ptr.sx; toy.y = tool === 'laser' && room.id !== 'free' ? floorY - 14 + 26 * clamp(ptr.sy / H) : ptr.sy; toy.vx = toy.vy = 0; if (tool === 'laser') toy.y = Math.min(toy.y, floorY + 14); }
  toy.h = Math.max(0, floorY - toy.y);
  const sp = Math.min(2500, Math.hypot(toy.x - ox, toy.y - oy) / Math.max(dt, 0.004)); toy.speed = lerp(toy.speed, sp, 1 - Math.exp(-dt * 9)); toy.still = toy.speed < 45 ? toy.still + dt : 0;
  toy.active = ptr.seen && (ptr.src !== 'cam' || handLost < 0.8);
  // 摸貓
  const hp = cat.headPos(), over = tool === 'hand' && toy.active && toy.x > cat.x - 130 && toy.x < cat.x + 130 && toy.h > 5 && toy.h < hp.h + 75;
  pet = clamp(pet + (over ? Math.min(1, sp / 380) * 0.17 * dt : 0) - (over && sp > 60 ? 0.03 : 0.16) * dt); cat.petted = pet;
  if (over && sp > 80 && Math.random() < dt * 3 * (0.3 + pet)) hearts.push({ x: hp.x + (Math.random() - 0.5) * 90, y: floorY - hp.h - 30, a: 1, s: 9 + Math.random() * 9 });
  hearts = hearts.filter(h => (h.a -= dt * 0.7, h.y -= dt * 55, h.a > 0));
  cat.update(dt, toy, { W, jump: room.id !== 'pitch' && (tool === 'wand' || room.id === 'free') }); catEvents();
  purrRate = pet > 0.02 ? 1.5 * 18 ** pet : 0;
  if (eng) {
    const now = eng.ctx.currentTime; eng.purr(pet > 0.02 ? 0.45 + pet * 0.55 : 0, Math.max(1, purrRate));
    const nx = clamp((cat.x - 140) / (W - 280)); panV = nx * 2 - 1;
    eng.set(eng.pan.pan, room.id === 'pan' ? panV * 0.95 : room.id === 'free' ? panV * 0.6 : 0, 0.05);
    cutoff = room.id === 'filter' ? 180 * (13000 / 180) ** nx : room.id === 'free' && tool === 'laser' ? 500 * (13000 / 500) ** nx : 14000; eng.set(eng.filter.frequency, cutoff, 0.06);
    if ((room.id === 'filter' || room.id === 'pan') && T > 0.5) { if (nx < 0.06) stats.low = 1; if (nx > 0.94) stats.high = 1; }
    stats.rate = Math.max(stats.rate, purrRate);
    const n = notes.find(n => n.t <= now && n.end > now); cat.mouth = lerp(cat.mouth, n ? Math.sin(Math.PI * clamp((now - n.t) / (n.end - n.t))) * 0.9 + 0.1 : 0, 1 - Math.exp(-dt * 30));
    notes = notes.filter(n => n.end > now - 0.2); floats = floats.filter(f => now < f.t + f.life);
    while (ticks.length && ticks[0].t <= now) playPad = ticks.shift().e;
    if (room.goal && !won && room.goal(stats) >= 1) { won = true; done[room.id] = 1; try { localStorage.setItem('meow-progress', JSON.stringify(done)); } catch { /* 無痕模式存不了，照樣可以玩 */ }
      $('mission').textContent = '完成！可以繼續玩，或去下一間。'; $('mission').className = 'ok'; $('next').hidden = false; $('next').textContent = room === ROOMS.at(-1) ? '回到自由玩' : '去下一間'; [...$('rooms').children][ROOMS.indexOf(room)].classList.add('done'); resize(); }
  }
}

// ───────── 畫面 ─────────
const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const FONT = '"Yuanti TC","Noto Sans TC","PingFang TC",sans-serif';
function txt(s, x, y, size, col, al = 'left') { c.font = `600 ${size}px ${FONT}`; c.fillStyle = col; c.textAlign = al; c.fillText(s, x, y); }
function drawRoom() {
  const ft = floorY - 62; c.fillStyle = '#1F4A4F'; c.fillRect(0, 0, W, ft); c.fillStyle = '#245459'; for (let x = 24; x < W; x += 96) c.fillRect(x, 0, 48, ft);
  c.fillStyle = '#163A3F'; c.fillRect(0, ft - 20, W, 20); c.fillStyle = '#6B4334'; c.fillRect(0, ft, W, H - ft); c.strokeStyle = '#5B372B'; c.lineWidth = 3;
  for (let i = 1; i < 6; i++) { const y = ft + i * i * 11; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  if (room.id !== 'beat') { c.fillStyle = '#C99A35'; c.beginPath(); c.ellipse(W / 2, floorY + 8, Math.min(W * 0.4, 520), 44, 0, 0, 7); c.fill(); c.strokeStyle = '#E9C979'; c.lineWidth = 5; c.beginPath(); c.ellipse(W / 2, floorY + 8, Math.min(W * 0.4, 520) - 24, 34, 0, 0, 7); c.stroke(); }
}
const FR = () => { if (tall()) return { x: 34, y: topY, w: W - 68, h: Math.max(110, Math.min(200, (floorY - topY) * 0.3)) }; const w = Math.min(500, W * 0.47), h = Math.min(188, floorY - topY - 190); return { x: W * 0.5 - w * 0.62, y: topY, w, h: Math.max(110, h) }; };
function drawFrame() {
  const f = FR(); c.fillStyle = '#A9713A'; rr(f.x - 14, f.y - 14, f.w + 28, f.h + 28, 8); c.fill(); c.fillStyle = '#7F4F26'; rr(f.x - 5, f.y - 5, f.w + 10, f.h + 10, 4); c.fill(); c.fillStyle = '#10232A'; c.fillRect(f.x, f.y, f.w, f.h);
  c.save(); c.beginPath(); c.rect(f.x, f.y, f.w, f.h); c.clip(); const id = room.id, mid = f.y + f.h * 0.56, pad = 16, hi = '#F2C84B', lo = '#7FC4B4'; let cap = '現在的聲音';
  const now = eng ? eng.ctx.currentTime : 0;
  const wave = (an, amp, len) => { const b = new Float32Array(an.fftSize); an.getFloatTimeDomainData(b); let s = 0; for (let i = 1; i < 700; i++) if (b[i - 1] < 0 && b[i] >= 0) { s = i; break; } c.beginPath(); for (let i = 0; i < len; i++) { const x = f.x + i / len * f.w, y = mid - clamp(b[s + i] * amp, -1, 1) * f.h * 0.34; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); };
  c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = hi;
  if (!eng) { c.beginPath(); for (let i = 0; i <= 100; i++) c.lineTo(f.x + i / 100 * f.w, mid + Math.sin(i * 0.25 + T * 2) * 14 * Math.sin(i / 32)); c.stroke(); cap = ''; }
  else if (id === 'free') wave(eng.analyser, 2.2, 1000);
  else if (id === 'pitch') { wave(eng.catAna, 2.4, 620); cap = lastPitch ? `每秒振動 ${Math.round(mtof(lastPitch))} 次` : '揮一揮逗貓棒'; }
  else if (id === 'filter') {
    const b = new Uint8Array(eng.analyser.frequencyBinCount); eng.analyser.getByteFrequencyData(b); const N = 44, fx = q => Math.log(q / 50) / Math.log(16000 / 50);
    for (let i = 0; i < N; i++) { const q = 50 * 320 ** (i / N), q2 = 50 * 320 ** ((i + 1) / N), hz = eng.ctx.sampleRate / 2048; let m = 0; for (let j = Math.floor(q / hz); j <= q2 / hz; j++) m = Math.max(m, b[j] || 0); const h = m / 255 * f.h * 0.66; c.fillStyle = q < cutoff ? hi : '#4A5B52'; c.fillRect(f.x + i / N * f.w + 1, f.y + f.h - 26 - h, f.w / N - 3, h); }
    const x = f.x + clamp(fx(cutoff)) * f.w; c.strokeStyle = '#E9604A'; c.beginPath(); c.moveTo(x, f.y + 34); c.lineTo(x, f.y + f.h - 26); c.stroke(); txt('低', f.x + 10, f.y + f.h - 8, 15, lo); txt('高', f.x + f.w - 10, f.y + f.h - 8, 15, lo, 'right'); cap = '紅線右邊的聲音被擋掉';
  } else if (id === 'purr') { const r = purrRate; c.beginPath(); for (let i = 0; i <= 300; i++) { const y = mid - Math.sin((i / 300 - 1) * r * Math.PI * 2 + drawFrame.ph) * f.h * 0.27 * (r ? 1 : 0); i ? c.lineTo(f.x + i / 300 * f.w, y) : c.moveTo(f.x, y); } c.stroke(); cap = r ? `音量一秒動 ${r.toFixed(0)} 次` : '把手放在貓身上來回摸'; }
  else if (id === 'pan') { const th = (panV * 0.95 + 1) * Math.PI / 4, L = Math.cos(th), R = Math.sin(th); [['左耳', L, 0], ['右耳', R, 1]].forEach(([n, v, i]) => { const bw = f.w / 2 - pad * 2, x = f.x + pad + i * f.w / 2, y = f.y + f.h * 0.45, h = f.h * 0.24; c.fillStyle = '#26404A'; c.fillRect(x, y, bw, h); c.fillStyle = i ? hi : lo; c.fillRect(i ? x : x + bw * (1 - v), y, bw * v, h); txt(n, x + bw / 2, y + h + 26, 18, '#FBF1DD', 'center'); }); cap = '兩耳分到多少聲音'; }
  else if (id === 'echo') { const e = stats.echo; cap = e ? `回音大約 ${e.n} 次` : '還沒有回音，讓貓跳起來'; if (e) for (let i = 0; i <= e.n; i++) { const h = f.h * 0.6 * e.fb ** (i * 0.55), on = now >= e.t + i * eng.echoTime, bw = (f.w - pad * 2) / 9; c.fillStyle = on ? (i ? lo : hi) : '#26404A'; c.fillRect(f.x + pad + i * bw, f.y + f.h - 14 - h, bw * 0.55, h); } }
  else if (id === 'beat') { const bw = (f.w - pad * 2) / 8; for (let i = 0; i < 8; i++) { const p = PADS[pads[i]], x = f.x + pad + i * bw, y = f.y + f.h * 0.38; c.fillStyle = p ? p.col : '#26404A'; rr(x + 3, y, bw - 6, f.h * 0.4, 6); c.fill(); if (p) txt(p.n, x + bw / 2, y + f.h * 0.25, 22, '#2B1D22', 'center'); if (i === playPad) { c.fillStyle = '#FBF1DD'; c.fillRect(x + 3, y + f.h * 0.44, bw - 6, 5); } } cap = '一圈八格，一直重複'; }
  txt(cap, f.x + 14, f.y + 25, 17, '#FBF1DD'); c.restore();
}
drawFrame.ph = 0;
function drawMirror() { // 鏡子 = 鏡頭；沒開鏡頭就是夜晚的窗
  const f = FR(), t = tall(), r = t ? Math.min(104, (floorY - f.y - f.h) * 0.24) : Math.min(92, f.h / 2 + 6), x = t ? W - r - 44 : Math.min(W - r - 40, f.x + f.w + 70 + r), y = t ? f.y + f.h + r + 44 : f.y + f.h / 2; c.fillStyle = '#D9A441'; c.beginPath(); c.arc(x, y, r + 10, 0, 7); c.fill(); c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
  if (camOn && video.videoWidth) {
    const h = r * 2, w = h * video.videoWidth / video.videoHeight; c.save(); c.translate(x, y); c.scale(-1, 1); c.drawImage(video, -w / 2, -h / 2, w, h); if (handPts) { c.fillStyle = '#F2C84B'; for (const p of handPts) { c.beginPath(); c.arc((p.x - 0.5) * w, (p.y - 0.5) * h, 3, 0, 7); c.fill(); } } c.restore();
    if (!handPts) { c.fillStyle = 'rgba(18,41,47,.75)'; c.fillRect(x - r, y + r * 0.3, r * 2, 34); txt('找不到手', x, y + r * 0.3 + 23, 17, '#FBF1DD', 'center'); }
  } else { c.fillStyle = '#152A4A'; c.fillRect(x - r, y - r, r * 2, r * 2); c.fillStyle = '#F7E7B0'; c.beginPath(); c.arc(x + 28, y - 28, 20, 0, 7); c.fill(); c.fillStyle = '#152A4A'; c.beginPath(); c.arc(x + 19, y - 33, 18, 0, 7); c.fill(); c.fillStyle = '#0C1A30'; [[-90, 40, 40], [-46, 66, 32], [-10, 30, 38], [32, 54, 30], [64, 36, 40]].forEach(([a, h, w]) => c.fillRect(x + a, y + r - h, w, h)); c.fillStyle = '#F2C84B'; [[-34, 50], [-24, 34], [42, 40], [-76, 22], [74, 20]].forEach(([a, h]) => c.fillRect(x + a, y + r - h, 6, 8)); }
  c.restore();
}
function drawPads() { if (room.id !== 'beat') return; const w = padX(1) - padX(0); for (let i = 0; i < 8; i++) { const p = PADS[pads[i]], x = padX(i), on = i === playPad; c.fillStyle = p ? p.col : '#8A6A58'; c.beginPath(); c.ellipse(x, floorY + 8, w * 0.45, on ? 27 : 23, 0, 0, 7); c.fill(); if (on) { c.strokeStyle = '#FBF1DD'; c.lineWidth = 5; c.stroke(); } txt(p ? p.n : i + 1, x, floorY + 16, 22, p ? '#2B1D22' : '#D9C4B2', 'center'); } }
function drawToy() {
  if (!toy.active) return; const x = toy.x, y = toy.y;
  if (tool === 'wand') {
    c.lineCap = 'round'; const side = ptr.sx > W * 0.5 ? 1 : -1; c.strokeStyle = '#D9A441'; c.lineWidth = 8; c.beginPath(); c.moveTo(ptr.sx, ptr.sy); c.lineTo(ptr.sx + side * 170, ptr.sy + 150); c.stroke(); c.strokeStyle = '#2B1D22'; c.lineWidth = 13; c.beginPath(); c.moveTo(ptr.sx + side * 125, ptr.sy + 110); c.lineTo(ptr.sx + side * 170, ptr.sy + 150); c.stroke();
    c.strokeStyle = '#FBF1DD'; c.lineWidth = 2; c.beginPath(); c.moveTo(ptr.sx, ptr.sy); c.quadraticCurveTo((ptr.sx + x) / 2 - toy.vx * 0.02, (ptr.sy + y) / 2 + 8, x, y - 12); c.stroke();
    c.save(); c.translate(x, y - 10); c.rotate(clamp(-toy.vx * 0.0012, -0.9, 0.9)); [['#E9604A', -0.5], ['#7FC4B4', 0.5], ['#F2C84B', 0]].forEach(([col, a]) => { c.save(); c.rotate(a + Math.sin(T * 9 + a * 4) * 0.07); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-13, 24, 0, 50); c.quadraticCurveTo(13, 24, 0, 0); c.fill(); c.restore(); }); c.fillStyle = '#FBF1DD'; c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fill(); c.restore();
  } else if (tool === 'laser') { const g = c.createRadialGradient(x, y, 2, x, y, 34); g.addColorStop(0, 'rgba(255,70,60,.95)'); g.addColorStop(0.25, 'rgba(255,50,50,.5)'); g.addColorStop(1, 'rgba(255,40,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 34, 0, 7); c.fill(); c.fillStyle = '#FFE3DC'; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); }
  else { c.save(); c.translate(x, y); c.rotate(clamp(toy.speed * 0.0002, 0, 0.2)); c.fillStyle = '#F6D2B0'; c.strokeStyle = '#8A5237'; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); const F = [[-21, -30], [-8, -42], [6, -41], [19, -31]]; c.moveTo(-25, 14); for (const [a, b] of F) { c.lineTo(a - 6, b + 6); c.arc(a, b + 4, 6.2, Math.PI, 0); c.lineTo(a + 6, -6); } c.lineTo(26, 0); c.lineTo(37, -12); c.arc(42, -8, 6, -2.4, 0.9); c.lineTo(24, 24); c.quadraticCurveTo(0, 38, -25, 14); c.closePath(); c.fill(); c.stroke(); c.restore(); }
}
function drawFloats() {
  const now = eng ? eng.ctx.currentTime : 0, hp = cat.headPos(); for (const f of floats) { if (now < f.t) continue; const k = (now - f.t) / f.life; c.globalAlpha = 1 - k; txt(f.word, hp.x + cat.dir * (78 + f.x * 0.9), floorY - hp.h - 20 - k * 46 - f.x * 0.35, f.size, f.echo ? '#7FC4B4' : '#FBF1DD', 'center'); } c.globalAlpha = 1;
  for (const h of hearts) { c.globalAlpha = h.a; c.fillStyle = '#EE7F78'; const s = h.s; c.beginPath(); c.moveTo(h.x, h.y + s); c.bezierCurveTo(h.x - s * 1.6, h.y - s * 0.2, h.x - s * 0.7, h.y - s * 1.2, h.x, h.y - s * 0.3); c.bezierCurveTo(h.x + s * 0.7, h.y - s * 1.2, h.x + s * 1.6, h.y - s * 0.2, h.x, h.y + s); c.fill(); } c.globalAlpha = 1;
  if (cat.state === 'sleep') for (let i = 0; i < 3; i++) { const k = (T * 0.4 + i / 3) % 1; c.globalAlpha = Math.sin(k * Math.PI); txt('Z', hp.x + 60 + k * 50, floorY - 140 - k * 80, 18 + k * 16, '#FBF1DD'); } c.globalAlpha = 1;
}
function render(dt) { drawFrame.ph = (drawFrame.ph + dt * Math.min(purrRate, 6) * 6.283) % 6.283e3; c.setTransform(scale * cv._d, 0, 0, scale * cv._d, 0, 0); drawRoom(); drawFrame(); drawMirror(); drawPads(); cat.draw(c, floorY, pet); drawToy(); drawFloats(); }
let prev = performance.now();
function loop(now) { const dt = Math.min(0.05, (now - prev) / 1000); prev = now; update(dt); render(dt); requestAnimationFrame(loop); }
const q = new URLSearchParams(location.search).get('room'); setRoom(ROOMS.find(r => r.id === q) || ROOMS[0]); cat.x = W * 0.74; ptr.x = ptr.sx = toy.x = W * 0.8; ptr.y = ptr.sy = H * 0.3; document.fonts?.ready.then(resize); requestAnimationFrame(loop);
window.__meow = { cat, toy, ptr, ROOMS, get state() { return { room: room.id, tool, stats, won, pet, purrRate, cutoff, panV, camOn, hand: !!handPts, W, H, floorY, scale, pads, step: eng?.step, lastPitch, padX: [...Array(8)].map((_, i) => padX(i)) }; }, get eng() { return eng; } };
