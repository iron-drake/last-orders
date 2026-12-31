// Rain, fire and a few small noises, all calculated, no files. It starts with the first tap, as iOS wants it.
let ctx: AudioContext | null = null, out: GainNode;
const noise = (seconds: number) => { const b = ctx!.createBuffer(1, Math.round(ctx!.sampleRate * seconds), ctx!.sampleRate), d = b.getChannelData(0); let low = 0; for (let i = 0; i < d.length; i++) { low = 0.97 * low + 0.03 * (Math.random() * 2 - 1); d[i] = low * 6 + (Math.random() * 2 - 1) * 0.25; } return b; };
const filter = (type: BiquadFilterType, frequency: number, q = 0.7) => { const f = ctx!.createBiquadFilter(); f.type = type; f.frequency.value = frequency; f.Q.value = q; return f; };
const chain = (...nodes: AudioNode[]) => nodes.reduce((a, b) => a.connect(b));

export function startSound(on: boolean) {
  if (ctx) { void ctx.resume(); return; }
  try { (navigator as { audioSession?: { type: string } }).audioSession!.type = 'ambient'; } catch { /* only Safari has it: the silent switch is respected, music goes on */ }
  ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = on ? 1 : 0; out.connect(ctx.destination);
  const rain = ctx.createBufferSource(), level = ctx.createGain(); rain.buffer = noise(4); rain.loop = true; level.gain.value = 0.05; chain(rain, filter('highpass', 350), filter('lowpass', 2600), level, out); rain.start();
  const gust = ctx.createOscillator(), depth = ctx.createGain(); gust.frequency.value = 0.07; depth.gain.value = 0.02; gust.connect(depth).connect(level.gain); gust.start(); // the rain comes and goes
  const crackle = () => { if (!ctx) return; if (ctx.state === 'running' && !document.hidden) for (let i = 0, n = 1 + Math.random() * 3; i < n; i++) burst(ctx.currentTime + Math.random() * 0.3, 0.015 + Math.random() * 0.03, 1200 + Math.random() * 2500, 0.05 + Math.random() * 0.09); setTimeout(crackle, 250 + Math.random() * 1400); };
  crackle();
}
function burst(at: number, long: number, frequency: number, loud: number) { const s = ctx!.createBufferSource(), g = ctx!.createGain(); s.buffer = noise(0.08); g.gain.setValueAtTime(loud, at); g.gain.exponentialRampToValueAtTime(0.0001, at + long); chain(s, filter('bandpass', frequency, 2), g, out); s.start(at); s.stop(at + 0.08); }
function ping(at: number, frequency: number, long: number, loud: number, type: OscillatorType = 'sine') { const o = ctx!.createOscillator(), g = ctx!.createGain(); o.type = type; o.frequency.value = frequency; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, at + long); chain(o, g, out); o.start(at); o.stop(at + long + 0.05); }
/** After a call, a lock or another app, iOS does not always start the sound again by itself. */
export function wakeSound() { if (ctx) void ctx.suspend().catch(() => {}).then(() => ctx!.resume()).catch(() => {}); }
export function setSound(on: boolean) { if (ctx) void ctx.resume().catch(() => {}); if (ctx) out.gain.linearRampToValueAtTime(on ? 1 : 0, ctx.currentTime + 0.2); }
export function play(what: 'chime' | 'cup' | 'knock' | 'bell' | 'door' | 'flare' | 'cat' | 'rocket' | 'clock') {
  if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime + 0.02;
  if (what === 'chime') [0, 0.08, 0.17, 0.28].forEach((d, i) => ping(t + d, [880, 1109, 1319, 1760][i]!, 1.1, 0.05));
  if (what === 'cup') { ping(t, 1420, 0.12, 0.09, 'triangle'); burst(t, 0.03, 2400, 0.12); }
  if (what === 'flare') { for (let i = 0; i < 10; i++) burst(t + i * 0.06, 0.09, 500 + Math.random() * 900, 0.22); }
  if (what === 'cat') { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(760, t + 0.14); o.frequency.linearRampToValueAtTime(430, t + 0.5); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55); chain(o, filter('bandpass', 1100, 3), g, out); o.start(t); o.stop(t + 0.6); }
  if (what === 'rocket') for (let i = 0; i < 11; i++) { const at = t + 1 + i * 0.95 + Math.random() * 0.4; ping(at, 62, 0.5, 0.35); burst(at, 0.25, 420, 0.4); for (let k = 0; k < 6; k++) burst(at + 0.2 + Math.random() * 0.6, 0.03, 2600 + Math.random() * 2000, 0.05); }
  if (what === 'clock') [0, 0.6, 1.2].forEach((d) => ping(t + d, 720, 0.05, 0.14, 'square'));
  if (what === 'knock') [0, 0.22].forEach((d) => { ping(t + d, 95, 0.16, 0.5); burst(t + d, 0.03, 300, 0.25); });
  if (what === 'bell') { ping(t, 392, 2.8, 0.12); ping(t, 1045, 1.6, 0.04); ping(t, 2107, 0.8, 0.015); }
  if (what === 'door') { for (let i = 0; i < 9; i++) ping(t + i * 0.07, 180 + Math.random() * 120 + i * 9, 0.09, 0.03, 'sawtooth'); burst(t + 0.75, 0.12, 160, 0.5); }
}
