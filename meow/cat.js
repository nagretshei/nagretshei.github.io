// 貓：行為（追、蹲、跳、撲、被摸、睡）與畫法。座標原點在腳底中央。
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const COATS = {
  orange: { name: '橘貓', wave: 'sawtooth', waveName: '鋸齒波', base: '#E98A3A', dark: '#C4642A', light: '#FBE3C2', eye: '#9CCB5A' },
  tuxedo: { name: '賓士貓', wave: 'square', waveName: '方波', base: '#34323F', dark: '#24222D', light: '#F6F1E7', eye: '#F0C341' },
  calico: { name: '三花貓', wave: 'triangle', waveName: '三角波', base: '#F7EEDD', dark: '#4A3B3A', light: '#FFFAF0', eye: '#6FB6C9', patch: '#E08B3E' },
};
export class Cat {
  constructor() {
    Object.assign(this, { x: 560, y: 0, vx: 0, vy: 0, dir: 1, face: 1, state: 'sit', t: 0, phase: 0, sit: 1, loaf: 0, crouch: 0, reach: 0, mouth: 0, eye: 1, blink: 2,
      lookX: 0, lookY: 0, pupil: 0.4, cool: 0, bored: 0, air: 0, coat: 'orange', petted: 0, stepped: 0, events: [] });
  }
  go(s) { this.state = s; this.t = 0; }
  // toy: {x,y,speed,still,kind,active}；高度以地面為 0、往上為正
  update(dt, toy, opt) {
    this.t += dt; this.cool -= dt; this.phase += dt;
    const dx = toy.x - this.x, h = toy.h, edge = this.x < 140 || this.x > opt.W - 140, near = Math.abs(dx) < (edge ? 140 : 75), hunt = toy.active && toy.kind !== 'hand';
    this.bored = toy.speed > 60 || this.petted > 0.05 ? 0 : this.bored + dt;
    if (toy.speed > 90) this.armed = true;                      // 雷射停一次只撲一次，動一下才會再撲
    let s = this.state, sit = 1, loaf = 0, crouch = 0, reach = 0;
    if (s === 'sit') {
      if (this.petted > 0.05) { /* 乖乖坐著被摸 */ }
      else if (this.bored > 22) this.go('sleep');
      else if (hunt && Math.abs(dx) > (edge && Math.sign(dx) === Math.sign(this.x - opt.W / 2) ? 1e9 : 120) && (toy.speed > 40 || this.t > 0.6)) this.go('run');
      else if (hunt && near && this.cool < 0) {
        if (h > 190 && opt.jump && this.t > 0.35) this.go('crouch');
        else if (h <= 190 && toy.kind === 'laser' && toy.still > 0.45 && this.armed) { this.armed = false; this.go('crouch'); }
        else if (h < 260) reach = 1;
      }
    } else if (s === 'run') {
      sit = 0; const want = Math.sign(dx) * clamp(Math.abs(dx) * 4, 160, 620);
      this.vx = lerp(this.vx, want, 1 - Math.exp(-dt * 7)); this.x += this.vx * dt; this.phase += dt * Math.abs(this.vx) / 60;
      this.stepped += Math.abs(this.vx) * dt; if (this.stepped > 95) { this.stepped = 0; this.events.push({ type: 'step' }); }
      if (Math.abs(dx) < 22 || Math.abs(dx) < 145 && (this.x <= 131 || this.x >= opt.W - 131) || !hunt) { this.vx = 0; this.go('sit'); }
    } else if (s === 'crouch') {
      sit = 0; crouch = 1; this.aim = toy.x; this.x += clamp(dx, -120, 120) * dt * 2;
      if (this.t > 0.38) { this.vy = Math.sqrt(2 * 1900 * clamp(h - 150, 45, 330)); this.vx = clamp(dx, -160, 160) * 1.6; this.caught = false; this.go('air'); this.events.push({ type: 'jump' }); }
    } else if (s === 'air') {
      sit = 0; reach = 1; this.vy -= 1900 * dt; this.y += this.vy * dt; this.x += this.vx * dt;
      if (!this.caught && toy.kind === 'wand' && Math.abs(dx) < 80 && Math.abs(h - (this.y + 165)) < 75) { this.caught = true; this.events.push({ type: 'catch', height: this.y }); }
      if (this.y <= 0) { this.y = 0; this.vx = this.vy = 0; this.cool = 0.9; this.go('sit'); this.events.push({ type: 'land', x: this.aim, kind: toy.kind }); }
    } else if (s === 'sleep') { loaf = 1; if (toy.speed > 90 || this.petted > 0.05) { this.bored = 0; this.go('sit'); this.events.push({ type: 'wake' }); } }
    this.x = clamp(this.x, 130, opt.W - 130);
    if (Math.abs(dx) > 30 && s !== 'sleep' && this.petted < 0.05) this.dir = Math.sign(dx);
    const k = 1 - Math.exp(-dt * 11);
    this.face = lerp(this.face, this.dir, k); this.sit = lerp(this.sit, sit, k); this.loaf = lerp(this.loaf, loaf, k * 0.5); this.crouch = lerp(this.crouch, crouch, k);
    this.reach = lerp(this.reach, reach, k); this.air = lerp(this.air, s === 'air' ? clamp(this.vy / 900, -0.6, 1) : 0, k);
    const d = Math.hypot(dx, h - this.y - 150) || 1; this.lookX = lerp(this.lookX, clamp(dx / 220, -1, 1), k); this.lookY = lerp(this.lookY, clamp((this.y + 150 - h) / 220, -1, 1), k);
    this.pupil = lerp(this.pupil, hunt && (toy.speed > 120 || crouch) ? 1 : 0.42, k * 0.6);
    this.blink -= dt; if (this.blink < -0.13) this.blink = 1.5 + Math.random() * 4;
    const open = s === 'sleep' ? 0 : this.petted > 0.12 ? 0 : this.blink < 0 ? 0 : 1; this.eye = lerp(this.eye, open, 1 - Math.exp(-dt * 26));
  }
  headPos() { return { x: this.x + this.dir * lerp(82, 24, this.sit), h: this.y + lerp(130, 172, this.sit) }; }

  draw(c, floorY, purrShake = 0) {
    const p = COATS[this.coat], { sit, loaf, crouch, phase } = this, br = Math.sin(phase * 2.2) * 1.5;
    c.save(); c.translate(this.x, floorY);
    c.fillStyle = 'rgba(20,10,25,.28)'; c.beginPath(); c.ellipse(0, 4, 100 - this.y * 0.12, Math.max(4, 14 - this.y * 0.02), 0, 0, 7); c.fill();
    c.translate(purrShake * Math.sin(phase * 90) * 1.3, -this.y);
    const f = Math.abs(this.face) < 0.15 ? 0.15 * Math.sign(this.dir) : this.face; c.scale(f, 1);
    if (this.air) { c.translate(0, -70); c.rotate(-this.air * 0.75); c.translate(0, 70); }
    const wig = crouch * Math.sin(phase * 26) * 5, m = (st, si, lo) => lerp(lerp(st, si, sit), lo, loaf);
    const S = { x: m(52, 22, 42), y: m(-82, -100, -44) + crouch * 26 + br, r: m(33, 34, 42) }, H = { x: m(-56, -30, -42) + wig, y: m(-80, -46, -42) + crouch * 4, r: m(35, 46, 42) };
    const hd = { x: S.x + m(36, 6, 22), y: S.y - m(40, 62, 34) + br * 0.5 };
    const run = this.state === 'run' ? 1 : 0, leg = this.state === 'air' ? 0.6 : 0;

    // 尾巴
    const tw = Math.sin(phase * (this.pupil > 0.7 ? 7 : 2)) * 22, tx = H.x - H.r * 0.7, ty = H.y + (sit > 0.5 ? 22 : -8);
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = this.coat === 'calico' ? p.dark : p.base; c.lineWidth = 19; c.beginPath(); c.moveTo(tx + 14, ty);
    const tipX = tx - 62 + tw * 0.4 + loaf * 95, tipY = ty - lerp(92, -2, loaf) - tw; c.bezierCurveTo(tx - 55, ty + 10, tx - 78, ty - 40 * (1 - loaf) + 18 * loaf, tipX, tipY); c.stroke();
    c.strokeStyle = this.coat === 'orange' ? p.dark : p.light; c.beginPath(); c.moveTo(tipX - 1, tipY + 9); c.lineTo(tipX, tipY); c.stroke();

    // 腿：far = 遠側（較暗）
    const legs = far => {
      if (loaf > 0.6) return; const a = far ? Math.PI : 0, sw = Math.sin(phase + a) * 30 * run, sw2 = Math.sin(phase + a + 2) * 30 * run, off = far ? 15 : 0;
      const col = far ? p.dark : p.base, sock = this.coat === 'orange' ? (far ? p.base : p.light) : p.light;
      const L = (x0, y0, x1, y1, w) => { c.strokeStyle = this.coat === 'calico' ? (far ? '#E3D5BE' : p.base) : col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 - 5, (y0 + y1) / 2, x1, y1); c.stroke(); c.strokeStyle = sock; c.beginPath(); c.moveTo(x1 - 1, y1); c.lineTo(x1 + 7, y1); c.stroke(); };
      const up = Math.max(0, Math.sin(phase + a + 1.3)) * 12 * run, up2 = Math.max(0, Math.sin(phase + a + 3.3)) * 12 * run;
      if (sit < 0.6) L(H.x - 4 + off, H.y + 8, H.x - 8 + off + sw2 - leg * 46, -11 - up2, 23);
      const rc = far ? 0 : this.reach; // 近側前腳伸出去撥
      const px = lerp(S.x + 6 + off + sw + leg * 40, S.x + 78, rc), py = lerp(-11 - up, clamp(S.y - 18 - this.lookY * -60, -190, -30) + Math.sin(phase * 13) * 12, rc);
      L(S.x + 2 + off, S.y + 14, px, py, 21);
    };
    legs(true);
    // 身體：兩個圓的外框
    const body = () => { const a = Math.atan2(S.y - H.y, S.x - H.x), d = Math.hypot(S.x - H.x, S.y - H.y), b = Math.acos(clamp((H.r - S.r) / d, -1, 1)); c.beginPath(); c.arc(H.x, H.y, H.r, a + b, a - b + Math.PI * 2); c.arc(S.x, S.y, S.r, a - b, a + b); c.closePath(); };
    c.fillStyle = p.base; body(); c.fill(); c.save(); body(); c.clip();
    if (this.coat === 'orange') { c.strokeStyle = p.dark; c.lineWidth = 9; for (let i = 0; i < 4; i++) { const k = i / 3, x = lerp(H.x - 14, S.x - 6, k), y = lerp(H.y - H.r, S.y - S.r, k); c.beginPath(); c.moveTo(x, y - 8); c.quadraticCurveTo(x - 9, y + 16, x - 2, y + 32); c.stroke(); } }
    if (this.coat === 'calico') { c.fillStyle = p.patch; c.beginPath(); c.ellipse(H.x - 4, H.y - 18, 36, 28, 0.4, 0, 7); c.fill(); c.fillStyle = p.dark; c.beginPath(); c.ellipse(lerp(H.x, S.x, 0.75), S.y - 20, 22, 17, -0.3, 0, 7); c.fill(); }
    c.fillStyle = p.light; c.beginPath(); c.ellipse(S.x + 24, S.y + 14, 20, 34, 0.15, 0, 7); c.fill(); c.restore();
    if (sit > 0.5 && loaf < 0.5) { c.fillStyle = this.coat === 'orange' ? p.dark : p.dark; c.globalAlpha = 0.22; c.beginPath(); c.ellipse(H.x + 4, H.y + 12, 33, 33, 0, 0, 7); c.fill(); c.globalAlpha = 1; c.fillStyle = this.coat === 'calico' ? p.patch : p.base; c.beginPath(); c.ellipse(H.x + 2, H.y + 14, 32, 31, 0, 0, 7); c.fill(); c.strokeStyle = p.light; c.lineWidth = 20; c.beginPath(); c.moveTo(H.x + 14, -10); c.lineTo(H.x + 34, -10); c.stroke(); }
    legs(false);
    // 項圈與鈴鐺
    c.strokeStyle = '#2F8F83'; c.lineWidth = 9; c.beginPath(); c.arc(hd.x - 2, hd.y + 8, 42, 0.75, 2.2); c.stroke();
    c.fillStyle = '#F2C84B'; c.beginPath(); c.arc(hd.x + 4, hd.y + 55, 9, 0, 7); c.fill(); c.fillStyle = '#8A5A14'; c.fillRect(hd.x + 2.5, hd.y + 55, 3, 7);
    // 頭：反向縮放，讓左右臉的花色固定
    c.translate(hd.x, hd.y); c.rotate(this.lookY * 0.12 + this.air * 0.4 + (this.petted > 0.12 ? Math.sin(phase * 3) * 0.06 : 0)); this.head(c, p); c.restore();
  }
  head(c, p) {
    const lx = this.lookX * Math.sign(this.face || 1), ly = this.lookY, perk = this.pupil * 4 - this.loaf * 4;
    const ear = (s, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(s * 50, -8); c.quadraticCurveTo(s * 54, -52 - perk, s * 42, -68 - perk); c.quadraticCurveTo(s * 22, -58, s * 12, -38); c.closePath(); c.fill(); c.fillStyle = '#EFA79B'; c.beginPath(); c.moveTo(s * 43, -26); c.quadraticCurveTo(s * 45, -46 - perk, s * 39, -55 - perk); c.quadraticCurveTo(s * 28, -48, s * 23, -36); c.closePath(); c.fill(); };
    ear(-1, this.coat === 'calico' ? p.dark : p.base); ear(1, this.coat === 'calico' ? p.patch : p.base);
    const face = () => { c.beginPath(); c.moveTo(0, -45); c.bezierCurveTo(40, -46, 60, -20, 59, 6); c.bezierCurveTo(58, 34, 30, 45, 0, 45); c.bezierCurveTo(-30, 45, -58, 34, -59, 6); c.bezierCurveTo(-60, -20, -40, -46, 0, -45); };
    c.fillStyle = p.base; face(); c.fill(); c.save(); face(); c.clip();
    if (this.coat === 'orange') { c.strokeStyle = p.dark; c.lineWidth = 7; for (const x of [-15, 0, 15]) { c.beginPath(); c.moveTo(x, -48); c.lineTo(x * 0.8, x ? -30 : -24); c.stroke(); } for (const s of [-1, 1]) for (const y of [4, 17]) { c.beginPath(); c.moveTo(s * 62, y); c.lineTo(s * 47, y + 1); c.stroke(); } }
    if (this.coat === 'calico') { c.fillStyle = p.dark; c.beginPath(); c.ellipse(-42, -26, 34, 30, 0, 0, 7); c.fill(); c.fillStyle = p.patch; c.beginPath(); c.ellipse(42, -30, 32, 28, 0, 0, 7); c.fill(); }
    c.fillStyle = p.light; c.beginPath(); c.ellipse(lx * 3, 29, 29, 20, 0, 0, 7); c.fill(); if (this.coat === 'tuxedo') { c.beginPath(); c.moveTo(-5, -20); c.lineTo(5, -20); c.lineTo(17, 24); c.lineTo(-17, 24); c.fill(); } c.restore();
    for (const s of [-1, 1]) {
      const ex = s * 25 + lx * 3, ey = -3 + ly * 2;
      if (this.eye < 0.25) { c.strokeStyle = this.coat === 'orange' ? '#4A2413' : this.coat === 'tuxedo' ? '#F6F1E7' : '#4A2413'; if (this.coat === 'calico') c.strokeStyle = s < 0 ? '#F7EEDD' : '#4A2413'; c.lineWidth = 4; c.beginPath(); c.arc(ex, ey - 3, 11, 0.35, Math.PI - 0.35); c.stroke(); continue; }
      c.save(); c.beginPath(); c.ellipse(ex, ey, 14.5, 15.5 * this.eye, 0, 0, 7); c.fillStyle = p.eye; c.fill(); c.clip();
      c.fillStyle = '#17121C'; c.beginPath(); c.ellipse(ex + lx * 4, ey + ly * 4, lerp(4, 11.5, this.pupil), 12.5, 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + lx * 4 + 4, ey + ly * 4 - 6, 3.6, 0, 7); c.fill(); c.restore();
    }
    const nx = lx * 5, o = this.mouth;
    if (o > 0.06) { c.fillStyle = '#7A2B33'; c.beginPath(); c.ellipse(nx, 29 + o * 5, 6 + o * 7, 2 + o * 13, 0, 0, 7); c.fill(); c.fillStyle = '#EC8B8B'; c.beginPath(); c.ellipse(nx, 32 + o * 11, 4 + o * 4, 1 + o * 5, 0, 0, 7); c.fill(); }
    else { c.strokeStyle = '#5A2E2A'; c.lineWidth = 2.6; c.beginPath(); c.arc(nx - 6, 23, 6, 0.1, 2.6); c.stroke(); c.beginPath(); c.arc(nx + 6, 23, 6, 0.55, 3.05); c.stroke(); }
    c.fillStyle = '#D96A6A'; c.beginPath(); c.moveTo(nx - 6, 14); c.quadraticCurveTo(nx, 11, nx + 6, 14); c.quadraticCurveTo(nx + 3, 21, nx, 21); c.quadraticCurveTo(nx - 3, 21, nx - 6, 14); c.fill();
    c.strokeStyle = 'rgba(255,250,240,.75)'; c.lineWidth = 1.7; for (const s of [-1, 1]) for (const a of [-0.16, 0.04, 0.24]) { c.beginPath(); c.moveTo(s * 32 + nx * 0.5, 23 + a * 24); c.lineTo(s * 76, 23 + a * 80); c.stroke(); }
  }
}
