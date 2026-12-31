// The magic: the player's emoji flies through the room, snow blows in, and fireworks at midnight. One canvas over everything, only running when something moves.
type Bit = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; spin: number; angle: number; pull: number; draw: (c: CanvasRenderingContext2D, b: Bit, fade: number) => void; end?: () => void };
const TAU = Math.PI * 2, rnd = (a: number, b: number) => a + Math.random() * (b - a);
/** Whoever wants less motion gets fireworks that open where they are, and a bell that does not swing. */
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

export class Magic {
  private bits: Bit[] = []; private readonly c: CanvasRenderingContext2D; private last = 0; private running = false; private pictures = new Map<string, HTMLCanvasElement>();
  constructor(private readonly canvas: HTMLCanvasElement) { this.c = canvas.getContext('2d')!; }
  private go() {
    if (this.running) return; this.running = true; this.last = 0;
    const tick = (t: number) => {
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight, r = Math.min(devicePixelRatio, 2); if (this.canvas.width !== Math.round(w * r) || this.canvas.height !== Math.round(h * r)) { this.canvas.width = Math.round(w * r); this.canvas.height = Math.round(h * r); }
      const dt = Math.min(0.05, this.last ? (t - this.last) / 1000 : 0.016); this.last = t; const c = this.c; c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h);
      const now = this.bits; this.bits = []; for (const b of now) { b.age += dt; if (b.age >= b.life) { b.end?.(); continue; } if (b.age < 0) { this.bits.push(b); continue; } b.vy += b.pull * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.angle += b.spin * dt; b.draw(c, b, 1 - b.age / b.life); this.bits.push(b); }
      c.globalAlpha = 1; if (this.bits.length) requestAnimationFrame(tick); else { this.running = false; c.clearRect(0, 0, w, h); }
    };
    requestAnimationFrame(tick);
  }
  /** An emoji as a small picture: drawing text in every frame would be slow. */
  private picture(emoji: string) { let p = this.pictures.get(emoji); if (!p) { p = document.createElement('canvas'); p.width = p.height = 128; const c = p.getContext('2d')!; c.font = '96px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(emoji, 64, 70); this.pictures.set(emoji, p); } return p; }
  private flying(emoji: string) { const p = this.picture(emoji); return (c: CanvasRenderingContext2D, b: Bit, fade: number) => { c.save(); c.globalAlpha = Math.min(1, fade * 2.5) * Math.min(1, b.age * 6); c.translate(b.x, b.y); c.rotate(b.angle); c.drawImage(p, -b.size / 2, -b.size / 2, b.size, b.size); c.restore(); }; }
  private glow(color: string) { return (c: CanvasRenderingContext2D, b: Bit, fade: number) => { c.globalAlpha = fade; c.fillStyle = color; c.beginPath(); c.arc(b.x, b.y, b.size * (0.4 + 0.6 * fade), 0, TAU); c.fill(); }; }
  private bit(b: Partial<Bit> & Pick<Bit, 'x' | 'y' | 'draw'>) { this.bits.push({ vx: 0, vy: 0, age: 0, life: 1, size: 20, spin: 0, angle: 0, pull: 0, ...b }); }

  /** The emoji bursts out of a point and floats up through the room. */
  burst(emoji: string, x: number, y: number, n = 14, strong = 1) {
    const draw = this.flying(emoji), spark = this.glow('#ffd98a');
    for (let i = 0; i < n; i++) { const a = rnd(-Math.PI, 0), v = rnd(60, 190) * strong; this.bit({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, pull: -10, life: rnd(1.6, 3), size: rnd(20, 40), spin: rnd(-2, 2), angle: rnd(-0.4, 0.4), draw }); }
    for (let i = 0; i < n * 2; i++) { const a = rnd(0, TAU), v = rnd(20, 240) * strong; this.bit({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, pull: 60, life: rnd(0.5, 1.3), size: rnd(1, 3), draw: spark }); }
    this.go();
  }
  /** Something flies in a bow from one point to another, for example into the fire. */
  toss(text: string, from: [number, number], to: [number, number], seconds = 0.9) {
    return new Promise<void>((end) => { const [x0, y0] = from, [x1, y1] = to; this.bit({ x: x0, y: y0, life: seconds, size: 16, draw: (c, b) => { const k = Math.min(1, b.age / seconds), x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 90; c.save(); c.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1; c.translate(x, y); c.rotate(-0.15 + k * 0.6); const s = 1 - 0.45 * k; c.scale(s, s); c.font = '600 15px ui-serif, Georgia, serif'; const w = Math.min(210, c.measureText(text).width + 22); c.fillStyle = '#f6ecd2'; c.beginPath(); c.roundRect(-w / 2, -15, w, 30, 4); c.fill(); c.fillStyle = '#4a2f1c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, 1, w - 14); c.restore(); }, end }); this.go(); });
  }
  sparks(x: number, y: number, n = 40, color = '#ffb347') { const draw = this.glow(color); for (let i = 0; i < n; i++) this.bit({ x: x + rnd(-18, 18), y, vx: rnd(-50, 50), vy: rnd(-260, -60), pull: 90, life: rnd(0.6, 1.7), size: rnd(1, 3.2), draw }); this.go(); }
  /** Snow that the storm blows through the room. */
  snow(seconds = 3) { const w = this.canvas.clientWidth, h = this.canvas.clientHeight, draw = this.glow('#eaf2ff'); for (let i = 0; i < 130; i++) this.bit({ x: w + rnd(0, 60), y: rnd(-40, h * 0.8), vx: rnd(-520, -220), vy: rnd(10, 90), age: -rnd(0, seconds), life: rnd(1.2, 2.4), size: rnd(1.2, 3.4), draw }); this.go(); }
  /** One rocket from below. At its top either words light up, or a flower of the player's emoji and sparks. */
  private rocket(x: number, top: number, wait: number, open: (x: number, y: number) => void) { const h = this.canvas.clientHeight, y = h * 0.62, up = 0.95; if (calm.matches) this.bit({ x, y: top, age: -wait, life: 0.01, draw: () => {}, end: () => open(x, top) }); else this.bit({ x, y, vx: rnd(-12, 12), vy: (top - y) / up * 1.45, pull: -(top - y) / up / up * 0.9, age: -wait, life: up, size: 2.6, draw: this.glow('#fff2c8'), end: () => open(x, top) }); }
  private flower(emoji: string, color: string) {
    return (x: number, y: number) => {
      const draw = this.flying(emoji), dot = this.glow(color), [far, go] = calm.matches ? [0.6, 0.05] : [0, 1], fly = (a: number, v: number, pull: number, b: Pick<Bit, 'life' | 'size' | 'draw'>) => this.bit({ x: x + Math.cos(a) * v * far, y: y + Math.sin(a) * v * far, vx: Math.cos(a) * v * go, vy: Math.sin(a) * v * go, pull: pull * go, spin: rnd(-1.5, 1.5) * go, ...b });
      for (let i = 0; i < 11; i++) fly((i / 11) * TAU + rnd(-0.1, 0.1), rnd(90, 130), 55, { life: rnd(1.4, 2), size: rnd(16, 26), draw });
      for (let i = 0; i < 46; i++) fly(rnd(0, TAU), rnd(40, 210), 70, { life: rnd(0.8, 1.7), size: rnd(1.2, 2.8), draw: dot });
    };
  }
  private words(text: string) { return (x: number, y: number) => { const w = this.canvas.clientWidth; for (let i = 0; i < 36; i++) { const a = rnd(0, TAU), v = rnd(60, 180); this.bit({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, pull: 60, life: rnd(0.7, 1.4), size: rnd(1, 2.6), draw: this.glow('#ffd98a') }); } this.bit({ x: Math.min(w - 20, Math.max(20, x)), y, vy: 6, life: 2.8, draw: (c, b, fade) => { c.save(); c.globalAlpha = Math.min(1, fade * 2) * Math.min(1, b.age * 5); c.font = 'italic 600 24px ui-serif, Georgia, serif'; c.textAlign = 'center'; c.shadowColor = '#ffb347'; c.shadowBlur = 14; c.fillStyle = '#fff3d0'; c.fillText(text, w / 2, b.y, w - 30); c.restore(); } }); }; }
  /** The first rocket writes the words into the sky, if there are any. */
  fireworks(emoji: string, words = '', seconds = 14) {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, colors = ['#ffd98a', '#ff8f6b', '#8fd3ff', '#c9a2ff', '#a8f0b4']; if (words) this.rocket(w * 0.5, h * 0.2, 0.2, this.words(words));
    for (let t = words ? 2.4 : 0, i = 0; t < seconds; t += rnd(0.45, 1.1), i++) this.rocket(rnd(0.14, 0.86) * w, rnd(0.09, 0.3) * h, t, this.flower(emoji, colors[i % colors.length]!)); this.go();
  }
  clear() { this.bits = []; }
}
