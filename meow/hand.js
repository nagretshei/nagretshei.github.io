// 鏡頭手部偵測。影像只在瀏覽器裡計算，不上傳、不儲存。
let lm = null;
const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// 依伸直的手指判斷手勢：張開手掌=手、只伸食指=雷射筆、握拳=逗貓棒
export function gesture(p) {
  const ext = [[8, 6], [12, 10], [16, 14], [20, 18]].map(([t, j]) => D(p[t], p[0]) > D(p[j], p[0]) * 1.12), n = ext.filter(Boolean).length;
  return n === 4 ? 'hand' : n === 0 ? 'wand' : n === 1 && ext[0] ? 'laser' : null;
}
export async function openCamera(video) {
  if (!navigator.mediaDevices) throw new Error('insecure');
  video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
  await video.play();
  if (!lm) {
    const { FilesetResolver, HandLandmarker } = await import('./mediapipe/vision_bundle.mjs');
    const fs = await FilesetResolver.forVisionTasks(new URL('./mediapipe/wasm', import.meta.url).href);
    const make = delegate => HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: new URL('./mediapipe/hand_landmarker.task', import.meta.url).href, delegate }, runningMode: 'VIDEO', numHands: 2 });
    try { lm = await make('GPU'); } catch { lm = await make('CPU'); }
  }
}
export function closeCamera(video) { picker = new HandPicker(); video.srcObject?.getTracks().forEach(t => t.stop()); video.srcObject = null; }
// 鏡頭裡有兩隻手時（例如另一隻拿著手機），認準正在揮的那隻，不要跳來跳去。
export class HandPicker {
  constructor() { this.tracks = []; this.cur = null; this.lead = 0; }
  pick(hands, t) { // hands: 每隻手 21 個點；t: 秒
    const left = hands.map(p => ({ p, c: p[9] }));
    for (const k of [...this.tracks].sort((a, b) => (b === this.cur) - (a === this.cur))) { // 先讓目前的手認領
      let best = null, bd = 0.28; for (const h of left) { const d = D(h.c, k.c); if (d < bd) { bd = d; best = h; } }
      if (!best) continue; left.splice(left.indexOf(best), 1);
      const dt = Math.max(0.01, t - k.t), a = 1 - Math.exp(-dt / 0.35); k.move += (bd / dt - k.move) * a; k.p = best.p; k.c = best.c; k.t = t;
    }
    for (const h of left) this.tracks.push({ p: h.p, c: h.c, t, move: 0 });
    this.tracks = this.tracks.filter(k => t - k.t < 0.5);
    if (!this.tracks.includes(this.cur)) { this.cur = null; this.lead = 0; }
    const dt = Math.min(0.1, t - (this.t ?? t)); this.t = t;
    const live = this.tracks.filter(k => k.t === t).sort((a, b) => b.move - a.move), top = live[0];
    if (!this.cur) this.cur = top || null;
    else if (top && top !== this.cur && top.move > 0.25 && top.move > this.cur.move * 2.5) { this.lead += dt; if (this.lead > 0.25) { this.cur = top; this.lead = 0; } } // 另一隻明顯動得比較多，持續 0.25 秒才換
    else this.lead = 0;
    return this.cur && this.cur.t === t ? this.cur.p : null;
  }
}
let picker = new HandPicker();
let last = -1;
// 回傳 undefined = 這一格沒有新畫面；null = 沒看到手
export function readHand(video) {
  if (!lm || !video.srcObject || video.readyState < 2 || video.currentTime === last) return undefined;
  last = video.currentTime;
  const now = performance.now(), p = picker.pick(lm.detectForVideo(video, now).landmarks, now / 1000);
  return p ? { points: p, gesture: gesture(p) } : null;
}
