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
    const make = delegate => HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: new URL('./mediapipe/hand_landmarker.task', import.meta.url).href, delegate }, runningMode: 'VIDEO', numHands: 1 });
    try { lm = await make('GPU'); } catch { lm = await make('CPU'); }
  }
}
export function closeCamera(video) { video.srcObject?.getTracks().forEach(t => t.stop()); video.srcObject = null; }
let last = -1;
// 回傳 undefined = 這一格沒有新畫面；null = 沒看到手
export function readHand(video) {
  if (!lm || !video.srcObject || video.readyState < 2 || video.currentTime === last) return undefined;
  last = video.currentTime;
  const p = lm.detectForVideo(video, performance.now()).landmarks[0];
  return p ? { points: p, gesture: gesture(p) } : null;
}
