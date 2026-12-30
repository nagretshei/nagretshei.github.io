// 聲音引擎：全部即時合成，沒有任何錄音檔。
// 訊號流程：音樂 → 濾波器 → 讓位(ducking) ┐
//           貓叫 → 左右聲像 ─┬───────────┼→ 限幅 → 喇叭
//                            └→ 回音 ─────┘
export const mtof = m => 440 * 2 ** ((m - 69) / 12);

// F 調 12 小節爵士藍調。每小節 1–2 個和弦：[根音, 上方聲部(無根音), 和弦音級]
const C = {
  F7:  [41, [57, 63, 67, 74], [5, 9, 0, 3]],
  Bb7: [46, [56, 62, 67, 72], [10, 2, 5, 8]],
  Bo:  [47, [56, 62, 65, 71], [11, 2, 5, 8]],
  D7:  [38, [54, 60, 63, 69], [2, 6, 9, 0]],
  Gm7: [43, [58, 65, 69, 74], [7, 10, 2, 5]],
  C7:  [36, [58, 64, 69, 74], [0, 4, 7, 10]],
};
const FORM = [['F7'], ['Bb7'], ['F7'], ['F7'], ['Bb7'], ['Bo'], ['F7'], ['D7'], ['Gm7'], ['C7'], ['F7', 'D7'], ['Gm7', 'C7']];
const BLUES = [5, 8, 10, 11, 0, 3];                       // F 藍調音階
const chordAt = (bar, beat) => { const b = FORM[bar % 12]; return C[b[b.length > 1 && beat >= 2 ? 1 : 0]]; };

export class Engine {
  constructor(ctx) {
    this.ctx = ctx; this.bpm = 104; this.swing = 0.64;
    this.step = 0; this.nextTime = 0; this.running = false;
    this.wave = 'sawtooth'; this.drums = true; this.bell = false; this.onTick = null;
    const g = (v = 1) => { const n = ctx.createGain(); n.gain.value = v; return n; };
    this.master = g(0.9);
    this.limiter = ctx.createDynamicsCompressor();
    Object.assign(this.limiter.threshold, { value: -8 }); this.limiter.knee.value = 6;
    this.limiter.ratio.value = 12; this.limiter.attack.value = 0.003; this.limiter.release.value = 0.15;
    this.analyser = ctx.createAnalyser(); this.analyser.fftSize = 2048; this.analyser.smoothingTimeConstant = 0.75;
    this.master.connect(this.limiter); this.limiter.connect(this.analyser); this.analyser.connect(ctx.destination);

    this.music = g(1); this.musicVol = g(0.6);
    this.filter = ctx.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 14000; this.filter.Q.value = 0.5;
    this.duck = g(1);
    this.music.connect(this.filter); this.filter.connect(this.duck); this.duck.connect(this.musicVol); this.musicVol.connect(this.master);

    this.cat = g(1); this.catVol = g(0.8);
    this.pan = ctx.createStereoPanner();
    this.catAna = ctx.createAnalyser(); this.catAna.fftSize = 2048;
    this.cat.connect(this.pan); this.cat.connect(this.catAna); this.pan.connect(this.catVol); this.catVol.connect(this.master);

    this.send = g(0); this.delay = ctx.createDelay(2); this.fb = g(0.4);
    const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 3200;
    this.pan.connect(this.send); this.send.connect(this.delay); this.delay.connect(tone); tone.connect(this.fb);
    this.fb.connect(this.delay); tone.connect(this.catVol);
    this.setTempo(this.bpm);

    const n = ctx.sampleRate, buf = ctx.createBuffer(1, n, n), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    this._purr();
  }
  setTempo(b) { this.bpm = b; this.echoTime = 60 / b * 0.75; this.delay.delayTime.setTargetAtTime(this.echoTime, this.ctx.currentTime, 0.05); }
  start() { this.running = true; this.step = 0; this.nextTime = this.ctx.currentTime + 0.12; }

  // 排程：先把接下來 0.15 秒內的音排好，節奏才不會被畫面卡頓拖累
  schedule(until = this.ctx.currentTime + 0.15) {
    if (!this.running) return;
    if (this.nextTime < this.ctx.currentTime - 0.5) this.nextTime = this.ctx.currentTime + 0.05; // 分頁睡著後醒來
    while (this.nextTime < until) {
      const t = this.nextTime, s = this.step, beat = 60 / this.bpm;
      this._band(s, t, beat);
      this.onTick && this.onTick(s, t, beat);
      this.nextTime += beat * (s % 2 ? 1 - this.swing : this.swing);
      this.step++;
    }
  }
  chordTones(step = this.step) { return chordAt(Math.floor(step / 8), (step % 8) / 2)[2]; }

  // 高度 0–1 → 音高。拍點上找和弦音，其他時候用藍調音階，所以怎麼揮都合得起來。
  pitchFor(h, step) {
    const want = 60 + Math.max(0, Math.min(1, h)) * 24;
    const set = step % 2 ? BLUES.concat(this.chordTones(step)) : this.chordTones(step);
    let best = 60, bd = 99;
    for (let m = 58; m <= 86; m++) if (set.includes(m % 12)) { const d = Math.abs(m - want); if (d < bd) { bd = d; best = m; } }
    return best;
  }

  _env(t, a, peak, d) {
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0, t + a, d); return g;
  }
  _band(s, t, beat) {
    const bar = Math.floor(s / 8), e = s % 8, b = e / 2;
    if (e % 2 === 0) {                                      // 走路低音
      const ch = chordAt(bar, b), next = b === 3 ? chordAt(bar + 1, 0) : chordAt(bar, b + 1);
      const r = ch[0], third = ch[2][1], up = x => { let m = x; while (m < r) m += 12; return m; };
      const m = b === 0 ? r : b === 3 ? next[0] + (bar % 2 ? 1 : -1) : b === 2 && FORM[bar % 12].length > 1 ? r : b === 1 ? up(third) : up(ch[2][2]);
      this.bass(t, m, beat * 0.85);
    }
    const pat = [[0, 3], [1, 6], [0, 5], [3, 7]][(bar * 7 + 1) % 4]; // 電鋼琴的切分
    if (pat.includes(e)) chordAt(bar, b)[1].forEach((m, i) => this.ep(t + i * 0.006, m, beat * (e % 2 ? 0.35 : 0.8)));
    if (this.drums) {
      if (e % 2 === 0 || e === 3 || e === 7) this.hat(t, e % 2 ? 0.05 : 0.085);
      if (e === 2 || e === 6) this.brush(t, 0.12);
      if (e === 0) this.kick(t, 0.28);
    }
  }
  bass(t, m, d) {
    const o = this.ctx.createOscillator(), o2 = this.ctx.createOscillator(), f = this.ctx.createBiquadFilter(), g = this._env(t, 0.008, 0.42, d * 0.5);
    o.type = 'triangle'; o2.type = 'sawtooth'; o.frequency.value = o2.frequency.value = mtof(m);
    f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.setTargetAtTime(260, t, 0.09);
    const q = this.ctx.createGain(); q.gain.value = 0.35;
    o.connect(f); o2.connect(q); q.connect(f); f.connect(g); g.connect(this.music);
    g.gain.setTargetAtTime(0, t + d, 0.03); o.start(t); o2.start(t); o.stop(t + d + 0.3); o2.stop(t + d + 0.3);
  }
  ep(t, m, d) {                                             // 兩個正弦波互相調變 = FM 電鋼琴
    const c = this.ctx.createOscillator(), mod = this.ctx.createOscillator(), mg = this.ctx.createGain(), g = this._env(t, 0.004, 0.075, d * 0.7 + 0.12);
    const f = mtof(m); c.frequency.value = f; mod.frequency.value = f * 2;
    mg.gain.setValueAtTime(f * 1.4, t); mg.gain.setTargetAtTime(f * 0.15, t, 0.12);
    mod.connect(mg); mg.connect(c.frequency); c.connect(g); g.connect(this.music);
    g.gain.setTargetAtTime(0, t + d, 0.06); c.start(t); mod.start(t); c.stop(t + d + 0.5); mod.stop(t + d + 0.5);
  }
  _noise(t, type, freq, q, peak, dec, out = this.music) {
    const n = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this._env(t, 0.002, peak, dec);
    n.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random() * 0.5); n.stop(t + dec * 7);
  }
  hat(t, v) { this._noise(t, 'highpass', 7500, 0.5, v, 0.035); }
  brush(t, v) { this._noise(t, 'bandpass', 2600, 0.6, v, 0.07); }
  kick(t, v = 0.7, out = this.music) {
    const o = this.ctx.createOscillator(), g = this._env(t, 0.003, v, 0.1);
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.11); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.7);
  }
  clap(t, v = 0.55) { for (const d of [0, 0.011, 0.024]) this._noise(t + d, 'bandpass', 1500, 1.1, v, d > 0.02 ? 0.07 : 0.008); }
  jingle(t = this.ctx.currentTime) {                        // 項圈鈴鐺
    [2637, 3951, 5587].forEach((f, i) => {
      const o = this.ctx.createOscillator(), g = this._env(t, 0.002, 0.05 / (i + 1), 0.07);
      o.frequency.value = f * (0.98 + Math.random() * 0.04); o.connect(g); g.connect(this.cat); o.start(t); o.stop(t + 0.6);
    });
  }

  // 貓叫 = 振盪器 + 會移動的共鳴（嘴巴從「咪」張開到「啊」再收成「嗚」）
  meow(t, midi, dur, vel = 1) {
    const { ctx } = this, f = mtof(midi), o = ctx.createOscillator(), out = this._env(t, 0.02, 0, 1);
    out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(0, t);
    const lev = { sawtooth: 0.78, square: 0.52, triangle: 0.86 }[this.wave] * vel;
    out.gain.linearRampToValueAtTime(lev, t + Math.min(0.045, dur * 0.3));
    out.gain.setValueAtTime(lev, t + dur * 0.55); out.gain.linearRampToValueAtTime(0, t + dur);
    o.type = this.wave;
    o.frequency.setValueAtTime(f * 0.84, t); o.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.07, dur * 0.35));
    o.frequency.setValueAtTime(f, t + dur * 0.7); o.frequency.exponentialRampToValueAtTime(f * (dur > 0.4 ? 0.8 : 0.95), t + dur);
    if (dur > 0.35) {
      const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 6;
      vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.018, t + dur * 0.6); v.connect(vg); vg.connect(o.frequency); v.start(t); v.stop(t + dur);
    }
    [[[420, 950, 480], 4, 1], [[2300, 1500, 950], 6, 0.7], [[3100, 2800, 2500], 8, 0.35]].forEach(([p, q, a]) => {
      const b = ctx.createBiquadFilter(), g = ctx.createGain(); b.type = 'bandpass'; b.Q.value = q; g.gain.value = a;
      b.frequency.setValueAtTime(p[0], t); b.frequency.linearRampToValueAtTime(p[1], t + dur * 0.4); b.frequency.linearRampToValueAtTime(p[2], t + dur);
      o.connect(b); b.connect(g); g.connect(out);
    });
    const dry = ctx.createGain(); dry.gain.value = 0.16; o.connect(dry); dry.connect(out);
    out.connect(this.cat); o.start(t); o.stop(t + dur + 0.02);
    this.duck.gain.setTargetAtTime(0.62, t, 0.02); this.duck.gain.setTargetAtTime(1, t + dur, 0.12); // 貓唱歌時音樂讓位
  }

  // 呼嚕 = 低沉的聲音 × 慢慢開關的音量（LFO）
  _purr() {
    const { ctx } = this, o = ctx.createOscillator(), n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), trem = ctx.createGain(), ng = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = 98; n.buffer = this.noise; n.loop = true; ng.gain.value = 0.35;
    f.type = 'lowpass'; f.frequency.value = 850;
    this.lfo = ctx.createOscillator(); this.lfo.frequency.value = 1; const depth = ctx.createGain(); depth.gain.value = 0.5; trem.gain.value = 0.5;
    this.purrGain = ctx.createGain(); this.purrGain.gain.value = 0;
    this.lfo.connect(depth); depth.connect(trem.gain); o.connect(f); n.connect(ng); ng.connect(f); f.connect(trem); trem.connect(this.purrGain); this.purrGain.connect(this.cat);
    o.start(); n.start(); this.lfo.start();
  }
  purr(level, rate) { const t = this.ctx.currentTime; this.purrGain.gain.setTargetAtTime(level * 0.55, t, 0.12); this.lfo.frequency.setTargetAtTime(rate, t, 0.08); }
  set(param, v, tc = 0.04) { param.setTargetAtTime(v, this.ctx.currentTime, tc); }
}
