// The pictures of the places, and everything that stands in them: the cat, and the things that were ordered.
import { calm } from './magic';
import type { CatMood, Item, Mood, Place, Way } from './story';
import type { Trait } from './things';

const $ = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;
export const box = $('stage'); const party = $('party'), cat = $('companion');
const PACE = new URLSearchParams(location.search).has('quick') ? 15 : 1, wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms / PACE)), W = 390;
type Spot = { ground: [number, number, number, number]; cat: [number, number]; who: [number, number]; far: [number, number] };
/** Where things stand (x from, x to, y back, y front), the cat, the head of the somebody, and where a won-over thing goes. In units of the pictures. */
const SPOTS: Record<Place, Spot> = {
  inn: { ground: [168, 318, 372, 392], cat: [97, 300], who: [330, 150], far: [330, 330] },
  field: { ground: [84, 226, 404, 446], cat: [38, 440], who: [290, 230], far: [236, 440] },
  tunnel: { ground: [84, 222, 404, 446], cat: [38, 440], who: [300, 250], far: [236, 440] },
  sky: { ground: [82, 222, 428, 446], cat: [36, 442], who: [310, 250], far: [236, 430] },
  foot: { ground: [78, 200, 404, 446], cat: [36, 440], who: [295, 350], far: [262, 436] },
  belfry: { ground: [84, 218, 404, 446], cat: [38, 440], who: [300, 260], far: [236, 440] },
  bell: { ground: [84, 260, 404, 446], cat: [38, 440], who: [250, 170], far: [256, 262] },
  party: { ground: [118, 372, 366, 396], cat: [97, 300], who: [215, 200], far: [250, 380] } };
export const places = Object.fromEntries((['inn', 'field', 'tunnel', 'sky', 'foot', 'belfry'] as const).map((p) => [p, $(`place-${p}`)])) as Record<Exclude<Place, 'bell' | 'party'>, HTMLElement>;
const drawn = (p: Place) => p === 'bell' ? 'belfry' : p === 'party' ? 'inn' : p, picture = (p: Place) => places[drawn(p)], svgOf = (p: Place) => picture(p).querySelector('svg')!;
export const inn = svgOf('inn');

let here: Place = 'inn', top = 0, k = 1; // k: pixels per unit of the pictures
let typed = false;
/** The part of the picture that fits: always the whole width, and the ground at the lower edge. */
export function fit(typing = typed) {
  typed = typing;
  const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; k = Math.max(w / W, h / 520); const vh = h / k, vw = w / k, face = { inn: 208, field: 255, tunnel: 262, sky: 268, foot: 300, belfry: 270, bell: 175, party: 208 }[here]; top = Math.max(0, Math.min(520 - vh, typing && vh < 260 ? face - vh / 2 : 478 - vh)); // while the keyboard is open, there is only room for the face
  for (const el of Object.values(places)) el.querySelector('svg')!.setAttribute('viewBox', `${((W - vw) / 2).toFixed(1)} ${top.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`);
  for (const s of sprites) if (s.el.style.translate) put(s); names(); putCat(); // what is new has no place yet, arrange() gives it one
}
/** The stage gets another size, and the ground glides to its new place. Above the picture there is always more of it, so no gap is seen. */
export function glide(change: () => void) { const before = box.getBoundingClientRect().bottom; change(); const by = before - box.getBoundingClientRect().bottom; if (by && !calm.matches) box.animate([{ transform: `translateY(${by}px)` }, { transform: 'none' }], { duration: 800 / PACE, easing: 'cubic-bezier(.4, 0, .2, 1)' }); }
/** A place in the picture as a point on the stage. */
export const at = (x: number, y: number): [number, number] => [(x - (W - box.clientWidth / k) / 2) * k, (y - top) * k];
export const spot = (what: 'who' | 'far'): [number, number] => at(...SPOTS[here][what]);

// ---------------------------------------------------------------- things
type Sprite = { item: Item; el: HTMLElement; body: HTMLElement; tag: HTMLElement; wide: number; name: number; front: boolean; given: boolean; x: number; y: number; units: number; lift: number; crowd: number }; // `wide`, `name`: the width and the middle of the name tag in pixels
let sprites: Sprite[] = [];
const COLORS: Partial<Record<Trait, string>> = { red: 'sepia(1) saturate(7) hue-rotate(-48deg) brightness(.85)', orange: 'sepia(1) saturate(6) hue-rotate(-18deg)', yellow: 'sepia(1) saturate(6) hue-rotate(8deg) brightness(1.25)', green: 'sepia(1) saturate(5) hue-rotate(62deg)', blue: 'sepia(1) saturate(5) hue-rotate(170deg)', purple: 'sepia(1) saturate(5) hue-rotate(225deg)', pink: 'sepia(1) saturate(4) hue-rotate(278deg) brightness(1.15)', gold: 'sepia(1) saturate(5) hue-rotate(4deg) brightness(1.15)', black: 'grayscale(1) brightness(.38)', white: 'grayscale(1) brightness(1.75)', grey: 'grayscale(1)', brown: 'sepia(1) saturate(2.4) brightness(.75)', cold: 'sepia(.7) saturate(3) hue-rotate(155deg) brightness(1.12)', ghostly: 'grayscale(.7) opacity(.5)', old: 'sepia(.75) brightness(.85)' };
const BADGES: Partial<Record<Trait, string>> = { hot: '🔥', cold: '❄️', angry: '💢', loud: '🎵', sleepy: '💤', sad: '💧', magic: '✨', electric: '⚡', gold: '✨', happy: '💛' };
const SIZES = [0, 42, 50, 64, 78, 92];
function make(item: Item): Sprite {
  const el = document.createElement('div'); el.className = `thing ${item.moves}`; el.dataset.id = String(item.id); const body = document.createElement('span'); body.className = 'body'; el.append(body);
  const n = Math.min(item.count, 7), units = SIZES[item.size]! * (item.traits.includes('big') ? 1.45 : item.traits.includes('small') ? 0.62 : 1) * (n > 1 ? 0.72 : 1);
  const color = (Object.keys(COLORS) as Trait[]).find((t) => item.traits.includes(t)); for (let i = 0; i < n; i++) { const e = document.createElement('span'); e.className = 'e'; e.textContent = item.emoji; if (color) e.style.filter = COLORS[color]!; if (item.traits.includes('rainbow')) e.classList.add('rainbow'); e.style.setProperty('--i', String(i)); body.append(e); }
  if (item.traits.includes('flying')) for (const side of ['left', 'right']) { const w = document.createElement('span'); w.className = `wing ${side}`; w.textContent = '🪽'; body.append(w); }
  const badge = item.badge || BADGES[item.traits.find((t) => BADGES[t] && !(t === 'cold' && color === 'cold' && false))!]; if (badge) { const b = document.createElement('span'); b.className = 'badge'; b.textContent = badge; body.append(b); }
  const tag = document.createElement('i'); tag.className = 'tag'; tag.textContent = item.label.length > 22 ? `${item.label.slice(0, 21).trimEnd()}…` : item.label; el.append(tag); if (item.traits.includes('dancing')) el.classList.add('dancing'); if (item.traits.includes('flying')) el.classList.add('flies');
  el.addEventListener('click', () => { body.animate([{ transform: 'none' }, { transform: 'translateY(-22%) rotate(-7deg)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); el.classList.add('named'); setTimeout(() => el.classList.remove('named'), 1600); });
  party.append(el); return { item, el, body, tag, wide: tag.offsetWidth, name: 0, front: false, given: false, x: 0, y: 0, units, lift: item.moves === 'flies' || item.moves === 'floats' || item.traits.includes('flying') ? 34 : 0, crowd: 1 };
}
/** `ms`: how long it takes to get there. The name stays on the stage, also at its edges. */
function put(s: Sprite, ms = 0) { const [x, y] = at(s.x, s.y - s.lift), from = s.el.style.translate, to = `${x.toFixed(1)}px ${y.toFixed(1)}px`, half = s.wide / 2 + 4; s.name = Math.max(half, Math.min(box.clientWidth - half, x)); s.tag.style.setProperty('--by', `${(s.name - x).toFixed(1)}px`); s.el.style.fontSize = `${(s.units * s.crowd * k * 0.86).toFixed(1)}px`; s.el.style.translate = to; s.el.style.zIndex = String(Math.round(s.y)); if (ms && from && from !== to) s.el.animate([{ translate: from }, { translate: to }], { duration: ms / PACE, easing: 'cubic-bezier(.3, .9, .4, 1)' }); }
/** Names are only shown in the front row, and only as long as none covers another: the newest comes first. What flies has its name in the air, where the next one stands in front of it. */
function names() { const shown: Sprite[] = []; for (const s of [...sprites].reverse()) { const room = s.front && !(s.lift && shown.length) && !shown.some((o) => Math.abs(o.name - s.name) < (o.wide + s.wide) / 2 + 3 && Math.abs(o.lift - s.lift) * k < 20); s.el.classList.toggle('crowd', !room); if (room) shown.push(s); } }
/** Everything finds a place on the ground, the newest in front. What was given away stays where it is. */
function arrange() {
  const mine = sprites.filter((s) => !s.given), [x0, x1, y0, y1] = SPOTS[here].ground, n = mine.length, two = n > 2, front = two ? Math.ceil(n / 2) : n; // from three things on in two rows, the newest in front
  mine.forEach((s, i) => { const back = two && i < n - front, j = back ? i : i - (n - front), m = back ? n - front : front; s.front = !back; s.x = x0 + (x1 - x0) * (j + (back ? 0.2 : 0.5)) / m; s.y = back ? y0 : y1; s.crowd = n > 4 ? 0.74 : n > 2 ? 0.86 : 1; put(s, 450); }); names();
}
/** A strip burns, and there it is. */
export async function appear(item: Item) {
  while (here === 'party' && sprites.length > 8) sprites.shift()!.el.remove();
  const s = make(item); sprites.push(s); s.el.classList.add('new'); arrange(); const fly = s.lift > 0, h = box.clientHeight;
  s.el.animate(fly ? [{ transform: 'translate(-70%, -260%) rotate(-14deg)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'translate(-50%, -100%)', opacity: 1 }] : [{ transform: `translate(-50%, calc(-100% - ${h * 0.75}px)) scale(.9, 1.15)`, easing: 'cubic-bezier(.5, 0, 1, .6)' }, { transform: 'translate(-50%, -100%) scale(1.25, .7)', offset: 0.55, easing: 'ease-out' }, { transform: 'translate(-50%, -122%) scale(.95, 1.06)', offset: 0.75, easing: 'ease-in' }, { transform: 'translate(-50%, -100%)' }], { duration: 760 / PACE });
  await wait(fly ? 700 : 430); setTimeout(() => s.el.classList.remove('new'), 2600 / PACE); await wait(260);
}
const of = (item: Item) => sprites.find((s) => s.item.id === item.id);
export const pointOf = (item: Item): [number, number] => { const s = of(item); return s ? at(s.x, s.y - s.lift - s.units * 0.5) : spot('far'); };
/** A thing from the bag steps forward. */
export async function step(item: Item) { let s = of(item); if (!s) { s = make(item); sprites.push(s); } sprites = [...sprites.filter((x) => x !== s), s]; arrange(); s.body.animate([{ transform: 'none' }, { transform: 'translateY(-55%) scale(1.15)' }, { transform: 'none' }], { duration: 520 / PACE, easing: 'ease-out' }); await wait(480); }
/** What helped moves to where it helps. */
export async function helps(item: Item, way: Way) {
  const s = of(item); if (!s) return; const [x, y] = SPOTS[here].far, up = way === 'air' || way === 'up', n = sprites.filter((o) => o.given).length; s.given = true; s.front = false; s.x = up ? s.x + 20 : x + 44 * n; s.y = up ? 230 : y + 5 * n; put(s, 600); names(); /* a second present lies beside the first */ await wait(620); if (way === 'rings') hits(s); await wait(200);
}
const hits = (s?: Sprite) => { s?.body.animate([{ transform: 'none' }, { transform: 'translateX(-30%) rotate(-20deg)' }, { transform: 'translateX(22%) rotate(16deg)' }, { transform: 'none' }], { duration: 500 / PACE }); };
export function shrug(item: Item) { of(item)?.body.animate([{ transform: 'none' }, { transform: 'translateX(-5%) rotate(-3deg)' }, { transform: 'translateX(5%) rotate(3deg)' }, { transform: 'none' }], { duration: 380 }); }

// ---------------------------------------------------------------- the somebody and the cat
export function mood(m: Mood) {
  const svg = svgOf(here), who = svg.querySelector<SVGGElement>('.who'); if (drawn(here) === 'inn') return; if (here === 'foot') { svg.toggleAttribute('data-open', false); return; } if (!who) return; if (here === 'bell') m = 'gone'; // he has fled, however well the thing rings
  for (const a of who.getAnimations()) a.cancel(); svg.setAttribute('data-who', m); who.style.visibility = m === 'gone' ? 'hidden' : ''; for (const g of svg.querySelectorAll<SVGGElement>('.rope, .clapper')) g.style.visibility = m === 'gone' ? 'hidden' : '';
}
/** They run away, out of the picture. */
export async function flee() { const who = svgOf(here).querySelector<SVGGElement>('.who'); if (!who) return; const a = who.animate([{ transform: 'none' }, { transform: 'translate(-8px, 0)', offset: 0.18 }, { transform: 'translate(230px, 0)' }], { duration: 850 / PACE, easing: 'ease-in', fill: 'forwards' }); await a.finished.catch(() => {}); who.style.visibility = 'hidden'; a.cancel(); }
export const open = () => { if (here === 'foot') svgOf(here).setAttribute('data-open', ''); };
export function catMood(m: CatMood) { cat.querySelector('svg')?.setAttribute('data-cat', m); if (drawn(here) === 'inn') inn.setAttribute('data-cat', 'awake'); if (m === 'shocked' || m === 'laughing') cat.firstElementChild?.animate([{ transform: 'none' }, { transform: 'translateY(-9%)' }, { transform: 'none' }], { duration: 300 }); }
export const miraFace = (face: string) => inn.setAttribute('data-mira', face);
export const catTalks = (on: boolean) => { cat.querySelector('svg')?.toggleAttribute('data-talks', on); };
function putCat() { const [x, y] = at(...SPOTS[here].cat); cat.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; cat.style.width = `${(66 * k).toFixed(1)}px`; cat.hidden = drawn(here) === 'inn'; }

// ---------------------------------------------------------------- from place to place
/** Shows a place at once, for example after loading the page again. */
export function show(p: Place, items: Item[]) { here = p; for (const [name, el] of Object.entries(places)) el.hidden = name !== drawn(p); box.dataset.place = p; for (const s of sprites) s.el.remove(); sprites = items.map(make); fit(); arrange(); mood(p === 'bell' ? 'gone' : 'waits'); }
export async function travel(to: Place, items: Item[]) {
  if (to === 'bell') { sprites.filter((s) => s.item.used).forEach((s) => s.el.remove()); show(to, items); return; }
  box.classList.add('leaves'); for (const el of [...sprites.map((s) => s.el), cat]) el.animate([{ translate: el.style.translate }, { translate: `${box.clientWidth * 1.25}px ${el.style.translate.split(' ')[1] ?? '0px'}` }], { duration: 640 / PACE, easing: 'ease-in', fill: 'forwards' }).finished.then((a) => setTimeout(() => a.cancel(), 60)).catch(() => {});
  await wait(620); show(to, items); box.classList.remove('leaves'); box.classList.add('comes'); for (const el of [...sprites.map((s) => s.el), cat]) el.animate([{ translate: `${-box.clientWidth * 0.5}px ${el.style.translate.split(' ')[1] ?? '0px'}` }, { translate: el.style.translate }], { duration: 700 / PACE, easing: 'cubic-bezier(.2, .8, .3, 1)' }); await wait(700); box.classList.remove('comes');
}
const bell = svgOf('belfry').querySelector<SVGGElement>('#belfry-bell'); if (bell) { bell.style.transformBox = 'view-box'; bell.style.transformOrigin = '192px 93px'; } // the axle in the beam
/** One stroke: the bell swings to one side and calms down. A stroke during a swing begins where the bell just is. Without the Old Year, the thing that helped hits it. */
export function ring(side: 1 | -1) {
  if (!bell || calm.matches) return; const m = new DOMMatrix(getComputedStyle(bell).transform), now = Math.atan2(m.b, m.a) * 180 / Math.PI, to = (deg: number, offset: number) => ({ transform: `rotate(${deg.toFixed(1)}deg)`, offset, easing: 'ease-in-out' }); for (const a of bell.getAnimations()) a.cancel();
  if (here === 'bell') hits(sprites.find((s) => s.given)); bell.animate([{ ...to(now, 0), easing: 'ease-out' }, to(15 * side, 0.16), to(-10 * side, 0.42), to(5 * side, 0.66), to(-2 * side, 0.85), to(0, 1)], { duration: 1700 / PACE });
}
/** It falls out of the tower. */
export function falls() { bell?.animate([{ transform: 'none' }, { transform: 'rotate(14deg)', offset: 0.2 }, { transform: 'translateY(460px) rotate(38deg)' }], { duration: (calm.matches ? 1 : 1300) / PACE, easing: 'cubic-bezier(.5, 0, 1, .7)', fill: 'forwards' }); }
export function reset() { for (const s of sprites) s.el.remove(); sprites = []; bell?.getAnimations().forEach((a) => a.cancel()); for (const p of Object.values(places)) { const s = p.querySelector('svg')!, who = s.querySelector<SVGGElement>('.who'); if (who) { who.style.visibility = ''; who.getAnimations().forEach((a) => a.cancel()); } } inn.removeAttribute('data-cat'); inn.setAttribute('data-mira', 'neutral'); }
/** At the end everything that was ordered this evening comes together, just above the big year. */
export function gather(items: Item[]) { for (const s of sprites) s.el.remove(); sprites = items.map(make); const n = sprites.length; sprites.forEach((s, i) => { s.x = 96 + (270 / Math.max(1, n)) * (i + 0.5); s.y = 362 + (i % 2) * 24; s.units *= n > 5 ? 0.72 : 0.85; s.el.classList.add('crowd'); put(s); s.el.animate([{ transform: 'translate(-50%, -100%) scale(0)' }, { transform: 'translate(-50%, -100%) scale(1.15)' }, { transform: 'translate(-50%, -100%)' }], { duration: 420 / PACE, delay: (i * 110) / PACE, fill: 'backwards' }); }); }
