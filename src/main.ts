import lines from './lines.json';
import list from '../data/things.txt';
import alias from '../data/alias.txt';
import english from '../data/english.txt';
import { calm, Magic } from './magic';
import { DOWNLOAD, download, NoRoom, Phone, stored, unable, type Model } from './model';
import { pretend } from './pretend';
import { ROLES } from './roles';
import { play as sound, setSound, startSound, wakeSound } from './sound';
import * as stage from './stage';
import { elsewhere, FEWEST, fresh, PLACES_IN_ALL, Story, STRIPS, stripsAfter, toMidnight, type Ending, type Event, type Item, type State } from './story';
import { parse, Things } from './things';

/** Only the test version tells its server what happens (see build.mjs). */
declare const TEST: boolean;
// ---------------------------------------------------------------- the page
const $ = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;
const game = $('game'), talk = $('talk'), input = $<HTMLTextAreaElement>('line'), choices = $('choices'), start = $<HTMLButtonElement>('start'), load = $('load'), magic = new Magic($<HTMLCanvasElement>('magic')), things = new Things(parse(list), alias, english);
const options = new URLSearchParams(location.search), PACE = options.has('quick') ? 15 : 1, wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms / PACE)); // ?quick: for tests of the page
// The visible part of the page: Safari does not make the page smaller for the keyboard, it only lays it over the page. Whoever has zoomed in only sees a part of it, that is nothing to fit.
function fit() {
  const v = visualViewport; if (!v || v.scale > 1.01) return; const typing = v.height < 0.75 * screen.height && document.activeElement === input; if (typing && !typed) back = false; /* whoever begins to write sees the question */ typed = typing;
  game.style.setProperty('--height', `${v.height}px`); game.style.transform = `translateY(${v.offsetTop}px)`; game.classList.toggle('typing', typing); game.classList.toggle('tight', typing && v.height < 330); game.style.setProperty('--stage', typing ? '42%' : '55%'); stage.fit(typing); follow();
}
visualViewport?.addEventListener('resize', fit); visualViewport?.addEventListener('scroll', fit);
// The talk follows the words, except while a finger rests on it, or when the player has scrolled back to read.
let typed = false, back = false, finger: number | null = null, was = 0; const atEnd = () => talk.scrollHeight - talk.scrollTop - talk.clientHeight < 30, follow = () => { if (!back && finger === null) talk.scrollTop = talk.scrollHeight; };
talk.addEventListener('touchstart', () => { finger = talk.scrollTop; }, { passive: true }); for (const x of ['touchend', 'touchcancel']) talk.addEventListener(x, () => { back = talk.scrollTop < (finger ?? 0) - 4 || back && !atEnd(); finger = null; follow(); });
talk.addEventListener('wheel', (e) => { if (e.deltaY < 0 && talk.scrollTop > 0) back = true; }, { passive: true }); talk.addEventListener('scroll', () => { if (finger === null && talk.scrollTop > was && atEnd()) back = false; was = talk.scrollTop; }, { passive: true });
// Before and after the evening: words that do not fit fade out where they go on, the less there is to come, the less.
for (const w of document.querySelectorAll<HTMLElement>('.words')) { const look = () => { for (const [side, more, most] of [['--above', w.scrollTop, 24], ['--below', w.scrollHeight - w.scrollTop - w.clientHeight, 44]] as const) w.style.setProperty(side, `${Math.max(0, Math.min(most, more))}px`); }; look(); w.addEventListener('scroll', look, { passive: true }); new ResizeObserver(look).observe(w); }

// ---------------------------------------------------------------- words appear as if somebody spoke them
type Who = 'story' | 'cat' | 'mira' | 'ghost' | 'wind' | 'year' | 'you' | 'note';
let skip = false, readBy = 0, onward = () => {}; const hurry = () => { skip = true; onward(); if (!remember(HURRIED, false)) keep(HURRIED, true); }; talk.addEventListener('click', hurry);
/** The longer a bubble is, the longer nothing else happens after it. At the end of a turn nobody has to wait for this, and a tap on the words ends it. */
const toRead = (text: string, ms: number) => { readBy = performance.now() + (ms + Math.min(1600, 14 * text.length)) / PACE; }, read = () => { const ms = readBy - performance.now(); return ms > 0 ? Promise.race([new Promise<void>((r) => setTimeout(r, skip ? Math.min(60, ms) : ms)), new Promise<void>((r) => { onward = r; })]) : Promise.resolve(); };
function entry(kind: Who, text = '') { const p = document.createElement('p'); p.className = kind; p.textContent = text; talk.append(p); while (talk.children.length > 60) talk.firstElementChild!.remove(); follow(); return p; }
const speaks = (who: Who, on: boolean) => { if (who === 'cat') stage.catTalks(on); if (who === 'mira') { if (on) stage.inn.setAttribute('data-talking', 'mira'); else stage.inn.removeAttribute('data-talking'); } };
class Typing {
  private wanted = ''; private shown = 0; private last = 0; private ended = false; private readonly finish: Promise<void>; private done!: () => void; private pause = 0;
  constructor(private readonly p: HTMLElement, private readonly who: Who) { p.classList.add('waits'); this.finish = new Promise((r) => { this.done = r; }); requestAnimationFrame((t) => this.tick(t)); }
  set(text: string, ended: boolean) { this.wanted = text; if (ended) this.ended = true; }
  whole() { return this.finish; }
  private tick(t: number) {
    const dt = this.last ? Math.min(100, t - this.last) : 16; this.last = t; this.pause -= dt * PACE;
    if (skip) { this.shown = this.wanted.length; this.pause = 0; } else if (this.pause <= 0 && this.shown < this.wanted.length) { this.shown = Math.min(this.wanted.length, this.shown + dt * 0.095 * PACE); const c = this.wanted[Math.floor(this.shown) - 1]; if (c && /[.!?]/.test(c) && this.wanted[Math.floor(this.shown)] === ' ') { this.pause = 140; this.shown = Math.floor(this.shown) + 1; } }
    const n = Math.floor(this.shown); if (n > 0) { this.p.classList.remove('waits'); if (this.p.textContent!.length !== n) { this.p.textContent = this.wanted.slice(0, n); follow(); } }
    speaks(this.who, n > 0 && n < this.wanted.length && this.pause <= 0);
    if (this.ended && this.shown >= this.wanted.length) { this.p.textContent = this.wanted; this.p.classList.remove('waits'); speaks(this.who, false); if (!this.wanted) this.p.remove(); follow(); this.done(); } else requestAnimationFrame((x) => this.tick(x));
  }
}

// ---------------------------------------------------------------- the evening
const KEY = 'orders-evening', PAPER = 'orders-strips', SEEN = 'orders-places', FOUND = 'orders-endings', LINES = 'orders-lines', EVENINGS = 'orders-evenings', HURRIED = 'orders-hurried', run = Math.random().toString(36).slice(2, 10);
const remember = <T>(name: string, other: T): T => { try { return JSON.parse(localStorage.getItem(name)!) as T ?? other; } catch { return other; } }, keep = (name: string, what: unknown) => { try { localStorage.setItem(name, JSON.stringify(what)); } catch { /* a private tab: then without saving */ } }, forget = (name: string) => { try { localStorage.removeItem(name); } catch { /* the same */ } };
let story!: Story, model!: Model & { recover?: () => Promise<void> }, busy = false, offered: Event | null = null, typing: Typing | null = null;
const tell = (kind: string, data: object = {}) => { if (TEST) void fetch('result', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ run, kind, at: new Date().toISOString(), ...data }) }).catch(() => {}); };
const save = () => keep(KEY, { state: story.state, offered, said: [...talk.children].filter((p) => !p.classList.contains('private')).slice(-14).map((p) => [p.className.split(' ')[0], p.textContent]) });
const party = () => story.state.place === 'party' ? story.state.items.slice(-9) : story.state.items.filter((i) => !i.used);

function clock(burns = false) {
  const free = story.state.place === 'party', left = free ? 0 : toMidnight(story.state), m = 24 * 60 - left, n = story.state.left, all = story.state.strips ?? STRIPS; $('time').textContent = left <= 0 ? '00:00' : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; $('time').classList.toggle('late', n <= 2 && !free);
  const strips = $('strips'); if (strips.childElementCount !== all) strips.replaceChildren(...Array.from({ length: all }, () => document.createElement('i'))); [...strips.children].forEach((e, i) => { const gone = i >= n; if (burns && i === n) { e.classList.add('burns'); setTimeout(() => { e.classList.remove('burns'); e.classList.add('gone'); }, 560); } else e.classList.toggle('gone', gone); }); strips.setAttribute('aria-label', `${n} paper strips left`);
  const turn = (id: string, deg: number) => stage.inn.querySelector<SVGGElement>(id)?.setAttribute('transform', `rotate(${deg} 35 190)`); turn('#minute', (m % 60) * 6); turn('#hour', (m / 60 % 12) * 30);
}
let asked = 0; /** What is tapped while somebody still speaks is done as soon as he has finished, and he hurries. Of several taps the last one counts. */
const soon = (does: () => void) => async (e: globalThis.Event) => { const b = e.currentTarget as HTMLElement, me = ++asked; if (busy) { hurry(); b.classList.add('asked'); while (busy) await wait(50); b.classList.remove('asked'); } if (me === asked) does(); };
function choose(list: { text: string; go: (e: MouseEvent) => void }[], title = '') { const label = title ? [Object.assign(document.createElement('span'), { textContent: title })] : []; choices.replaceChildren(...label, ...list.map(({ text, go }) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.addEventListener('click', go); return b; })); if (title) choices.scrollLeft = 0; follow(); }
const bag = () => choose(story.bag().map((i) => ({ text: `${i.emoji} ${i.label.length > 18 ? `${i.label.slice(0, 17)}…` : i.label}`, go: soon(() => void say({ again: i.id }, i)) })), story.bag().length ? 'Try again:' : '');

/** The Old Year explains the bell, and then the bell covers his words. So they stay long enough, even if the player has hurried before; only a new tap goes on at once. */
const lastWords = () => { skip = false; readBy = Math.max(readBy, performance.now() + Math.max(2500, 35 * (talk.lastElementChild?.textContent?.length ?? 0)) / PACE); return read(); };
async function show(e: Event) {
  if (e.type === 'end' && e.ending.won && e.ending.id !== 'win_boom') await lastWords(); else if (e.type !== 'bag' && e.type !== 'ideas') await read();
  if (e.type === 'say') { const t = new Typing(entry(e.who), e.who); t.set(e.text, true); await t.whole(); toRead(e.text, e.who === 'story' ? 330 : 260); }
  if (e.type === 'write') typing = new Typing(entry(e.who), e.who);
  if (e.type === 'written') { typing?.set(e.text, true); await typing?.whole(); typing = null; if (e.text) toRead(e.text, 330); }
  if (e.type === 'strip') { clock(!e.found); if (!e.found) sound('flare'); }
  if (e.type === 'thing') { if (story.state.place === 'party') sound('flare'); const [x, y] = stage.pointOf(e.item); magic.sparks(x || 200, y || 200, 26, '#ffe3ab'); await stage.appear(e.item); sound('cup'); }
  if (e.type === 'use') { await stage.step(e.item); sound('cup'); }
  if (e.type === 'cat') stage.catMood(e.mood);
  if (e.type === 'care') { const p = entry('cat'), [before, after] = e.text.split('{link}'); p.append(before!, Object.assign(document.createElement('a'), { href: `https://${e.link}`, target: '_blank', rel: 'noopener', textContent: e.link }), after ?? ''); follow(); toRead(e.text, 330); } // somebody may be in danger: all at once, and the link can be tapped
  if (e.type === 'mira') stage.miraFace(e.face);
  if (e.type === 'mood') { stage.mood(e.mood); if (e.mood === 'likes') sound('chime'); if (e.mood === 'fears') sound('knock'); }
  if (e.type === 'solved') await solved(e);
  if (e.type === 'go') { if (e.to !== 'bell') sound('door'); await stage.travel(e.to, party()); }
  if (e.type === 'ideas' || e.type === 'bag') offered = e;
  if (e.type === 'ideas') choose(e.list.map((text) => ({ text, go: () => { input.value = text; input.focus(); grow(); ready(); } })));
  if (e.type === 'bag') bag();
  if (e.type === 'end') await ending(e.ending);
}
async function solved(e: Event & { type: 'solved' }) {
  const { item, way, place } = e, who = stage.spot('who'); if (way === 'fears') { stage.box.classList.remove('shake'); void stage.box.offsetWidth; stage.box.classList.add('shake'); await stage.helps(item, way); await stage.flee(); return; }
  if (item.sort === 'boom') { sound('rocket'); magic.sparks(...who, 90); } await stage.helps(item, way); if (place === 'foot') { if (way === 'through') stage.open(); sound('door'); } magic.burst(way === 'likes' ? '💛' : item.emoji, ...who, way === 'likes' ? 9 : 7, 0.7); await wait(420);
}

let gone = false; // was the page in the background? Then iOS has stopped the magic, and that is no failure
/** One line of the player, or a thing from the bag. If the phone took the GPU away meanwhile, the model is started again and the line is played once more. */
async function say(what: string | { again: number }, item?: Item) {
  if (busy || typeof what === 'string' && !what.trim()) return; speaking(); offered = null; choices.replaceChildren(); const mine = entry('you', typeof what === 'string' ? what.trim() : `${item!.emoji} ${item!.label}, once more`); input.blur(); const before = structuredClone(story.state), t = performance.now();
  for (let attempt = 1; ; attempt++) {
    gone = document.hidden;
    try {
      for await (const e of story.play(what)) await show(e); const last = story.state.log.at(-1); tell('turn', { ...last, left: story.state.left, next: story.state.place, ms: Math.round(performance.now() - t), times: (model as Phone).times?.splice(0) }); break;
    } catch (e) {
      tell('problem', { line: what, message: String((e as Error)?.message ?? e), attempt }); typing?.set('', true); typing = null; readBy = 0; while (talk.lastElementChild && talk.lastElementChild !== mine) talk.lastElementChild.remove(); choices.replaceChildren(); Object.assign(story.state, structuredClone(before)); stage.show(story.state.place, party()); clock();
      const note = entry('note', gone || attempt < 3 ? 'The magic was interrupted. One moment …' : 'The magic does not work any more. Please load the page again: the evening goes on where it was.'); while (document.hidden) await wait(500); if (gone) attempt--; else if (attempt >= 3) { if (typeof what === 'string') input.value = what; else bag(); silent(); return; }
      await model.recover?.().catch((x) => tell('problem', { message: `start: ${x?.message ?? x}` })); note.remove();
    }
  }
  if (story.state.log.at(-1)?.line === '(not kept)') for (let x: Element | null = mine; x; x = x.nextElementSibling) x.classList.add('private'); // somebody was serious: that is nobody's business
  if (!story.state.over) save(); silent();
}
const speaking = () => { busy = true; skip = back = false; finger = null; readBy = 0; ready(); }, silent = () => { busy = false; ready(); };
/** Without strips one can still say something kind, as long as that may help. */
const ready = () => { const none = !!story && !story.mayWrite(), empty = !!story && story.state.left <= 0 && story.state.place !== 'party'; $<HTMLButtonElement>('send').disabled = busy || !input.value.trim() || none; input.disabled = none; input.placeholder = none ? 'No strips left' : busy && !remember(HURRIED, false) ? matchMedia('(pointer: coarse)').matches ? 'Tap the words: faster' : 'Enter: faster' : empty ? 'Say something nice' : 'Order anything'; };
const grow = () => { input.style.height = 'auto'; input.style.height = `${Math.min(74, input.scrollHeight + 2)}px`; follow(); };
input.addEventListener('input', () => { grow(); ready(); }); input.addEventListener('focus', () => setTimeout(fit, 60)); input.addEventListener('blur', () => setTimeout(fit, 60));
/** Enter while somebody still speaks: they hurry, and then the line is sent, unless the story has gone on to another place meanwhile. Then the player should read first. */
const send = async () => { const typed = !!input.value.trim(); if (busy) { hurry(); if (!typed) return; const at = story.state.place, me = ++asked; $('send').classList.add('asked'); while (busy) await wait(50); $('send').classList.remove('asked'); if (me !== asked || story.state.place !== at || story.state.over) return; } const text = input.value; if (!text.trim() || input.disabled) return; input.value = ''; grow(); void say(text); };
input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); void send(); } });
$('say').addEventListener('submit', (e) => { e.preventDefault(); void send(); }); $('send').addEventListener('pointerdown', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) gone = true; else { wakeSound(); void stayAwake(); } });

// ---------------------------------------------------------------- the end
const ENDINGS = Object.keys(lines).filter((k) => /^(win|lose)_.*_title$/.test(k)).map((k) => k.replace('_title', ''));
/** The ways of this evening in gold, places of earlier evenings, and question marks where the player has never been. */
function map(seen: string[]) {
  const N: Record<string, [number, number, string]> = { inn: [26, 62, '🏠'], sky: [112, 19, '🌬️'], field: [112, 62, '🐺'], tunnel: [112, 105, '👻'], foot: [226, 88, '🚪'], belfry: [290, 48, '👴'], bell: [346, 48, '🔔'] }, L = [['inn', 'sky'], ['inn', 'field'], ['inn', 'tunnel'], ['sky', 'belfry'], ['field', 'belfry'], ['tunnel', 'belfry'], ['sky', 'foot'], ['field', 'foot'], ['tunnel', 'foot'], ['foot', 'belfry'], ['belfry', 'bell']] as const, NAMES: Record<string, string> = { sky: 'through the air', field: 'over the snow', tunnel: 'under the snow' };
  const been = [...story.state.ways.map((w) => w.place as string), story.state.place].filter((p, i, a) => p !== a[i - 1]), went = (a: string, b: string) => been.some((p, i) => p === a && been[i + 1] === b), lines = (went('inn', 'foot') ? [...L, ['inn', 'foot'] as const] : L).map(([a, b]) => { const [x1, y1] = N[a]!, [x2, y2] = N[b]!, on = went(a, b); return `<path d="M${x1} ${y1}Q${(x1 + x2) / 2} ${a === 'inn' && b === 'foot' ? 134 : (y1 + y2) / 2} ${x2} ${y2}" fill="none" stroke="${on ? '#f0be6a' : '#56453a'}" stroke-width="${on ? 3 : 1.6}"${on ? '' : ' stroke-dasharray="3 4"'}/>`; });
  const used = (p: string) => story.state.ways.find((w) => w.place === p)?.emoji ?? '', dots = Object.entries(N).map(([p, [x, y, e]]) => { const on = been.includes(p), known = on || seen.includes(p); return `<g><circle cx="${x}" cy="${y}" r="15" fill="${on ? '#3a2a20' : '#201917'}" stroke="${on ? '#f0be6a' : known ? '#8a6f55' : '#6d584a'}" stroke-width="${on ? 2 : 1.4}"/><text x="${x}" y="${y + 5.5}" text-anchor="middle"${on ? '' : ' opacity=".65"'}${known ? '' : ' class="unknown"'}>${known ? e : '?'}</text>${used(p) ? `<text x="${x + 14}" y="${y - 9}" text-anchor="middle" font-size="13">${used(p)}</text>` : ''}${NAMES[p] ? `<text x="${x + 21}" y="${y + (p === 'tunnel' ? 12 : p === 'sky' ? -1 : 3.5)}" class="name${known ? '' : ' missed'}">${NAMES[p]}</text>` : ''}</g>`; }); return `<svg viewBox="0 0 372 124" role="img" aria-label="The map of this evening">${lines.join('')}${dots.join('')}</svg>`;
}
let last: Ending | null = null;
async function ending(e: Ending) {
  const s = story.state; input.blur(); magic.clear(); keep(KEY, { state: s, ended: e }); keep(EVENINGS, evenings() + 1); // from now on the evening is over, whatever happens to the page
  tell('end', { ending: e.id, won: e.won, left: s.left, ways: s.ways, ordered: s.items.map((i) => `${i.emoji} ${i.label}`), found: new Set([...remember<string[]>(FOUND, []), e.id]).size });
  if (!e.won) { sound('clock'); await wait(1500); } else if (e.id !== 'win_boom') await midnight(); else { stage.falls(); for (let i = 0; i < 5; i++) { sound('bell'); await wait(700); } $('time').textContent = '00:00'; magic.fireworks(s.ways.at(-1)?.emoji ?? '🎆', '2027'); sound('rocket'); await wait(2600); }
  stage.glide(() => panel(e));
}
/** The player rings: every tap is a stroke, however fast they come. If nobody taps for a while, the bell strikes by itself, so nobody gets stuck here. */
async function midnight() {
  const ring = $('ring'), count = $('count'), small = calm.matches ? 1 : 0.6; let stroke = () => {}; const from = performance.now() + 450 / PACE; ring.onpointerdown = () => { if (performance.now() > from) stroke(); }; ring.onclick = (e) => { if (!e.detail) stroke(); }; // a second quick tap on the words is no stroke yet. A click without a finger comes from VoiceOver
  const number = (text: string, stays = false) => { const first = !count.textContent; count.textContent = text; for (const a of count.getAnimations()) a.cancel(); count.animate([{ opacity: first ? 0 : 1, scale: first ? small : (1 + small) / 2 }, { opacity: 1, scale: 1, offset: 0.12 }, { opacity: 1, scale: 1, offset: 0.55 }, { opacity: stays ? 1 : 0, scale: 1 }], { duration: 1100 / PACE, fill: 'forwards' }); };
  count.textContent = ''; ring.classList.remove('done'); stage.glide(() => { game.classList.add('rings'); ring.hidden = false; fit(); });
  for (let n = 1; n <= 12; n++) {
    await new Promise<void>((r) => { stroke = r; setTimeout(r, PACE > 1 ? 10 : n > 1 ? 1800 : 2500); }); // the first time there is also something to read
    sound('bell'); stage.ring(n % 2 ? 1 : -1); number(String(n)); if (n === 1) { $('time').textContent = '00:00'; $('time').classList.remove('late'); stage.catMood('shocked'); }
  }
  stroke = () => {}; await wait(500); number('2027', true); ring.classList.add('done'); stage.catMood('pleased'); magic.fireworks(story.state.ways.at(-1)?.emoji ?? '🎆'); sound('rocket'); await wait(2600);
}
/** What became of the evening, the map, and what one can do now. After loading the page again this is all of the end. */
function panel(e: Ending) {
  const s = story.state, found = [...new Set([...remember<string[]>(FOUND, []), e.id])]; last = e; keep(FOUND, found); keep(LINES, s.used); keep(PAPER, stripsAfter(e.won, s.strips));
  $('ring').hidden = true; game.classList.remove('rings'); game.classList.add('over'); fit(); stage.gather(s.items); $('year').textContent = e.won ? '2027' : '32 Dec 2026'; $('ending-title').textContent = e.title; $('ending-text').textContent = e.text; const seen = [...new Set([...remember<string[]>(SEEN, []), 'inn', ...s.ways.map((w) => w.place as string), s.place as string, ...(s.ways.some((w) => w.way === 'door') ? ['door'] : [])])]; keep(SEEN, seen);
  $('map').innerHTML = map(seen); $('more').textContent = elsewhere(s, seen, found, e.won); $('found').textContent = `So far you have seen ${seen.filter((x) => x !== 'door' && x !== 'bell').length} of ${PLACES_IN_ALL} places and ${found.filter((x) => ENDINGS.includes(x)).length} of ${ENDINGS.length} endings.`; $('party-on').hidden = !e.won; $('ending').hidden = false; $('ending').querySelector('.words')!.scrollTop = 0;
}
/** The evening as a row of emojis, for friends. */
function report() { const s = story.state, P: Record<string, string> = { inn: '🏠', field: '🐺', tunnel: '👻', sky: '🌬️', foot: '🚪', belfry: '👴', bell: '🔔' }; const steps = s.log.filter((l) => l.item).reduce<{ place: string; tries: string[] }[]>((a, l) => { if (a.at(-1)?.place !== l.place) a.push({ place: l.place, tries: [] }); a.at(-1)!.tries.push(`${l.emoji}${l.way === 'none' || l.way === 'nice' ? '✗' : ''}`); return a; }, []); return `Last orders before midnight\n${steps.map((x) => `${P[x.place]} ${x.tries.join(' ')}`).join('\n')}\n${last?.won ? '🎆 2027' : '📅 32 December 2026'}: ${last?.title}`; }
$('share').addEventListener('click', async () => { const text = report(), b = $('share'); try { if (navigator.share) await navigator.share({ text }); else throw new Error('no share'); } catch (e) { if ((e as Error).name === 'AbortError') return; try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { b.textContent = 'Not possible'; } setTimeout(() => { b.textContent = 'Share'; }, 2000); } });
/** Away from the end. If the page was loaded again there, the magic may still be missing: then the first page helps. */
const leaves = () => { startSound(!$('sound').classList.contains('off')); magic.clear(); $('ending').hidden = true; game.classList.remove('over'); if (go !== begin) { $('intro').hidden = false; game.classList.add('intro'); } fit(); return go === begin; };
$('party-on').addEventListener('click', soon(async () => { if (!leaves()) return; game.classList.add('free'); talk.replaceChildren(); choices.replaceChildren(); speaking(); story.state.place = 'party'; stage.reset(); stage.show('party', party()); clock(); fit(); ready(); tell('party', {}); for (const e of story.celebrate()) await show(e); save(); silent(); }));
$('home').addEventListener('click', soon(() => void evening()));
$('anew').addEventListener('click', soon(() => { if (leaves()) void evening(); }));

const evenings = () => remember(EVENINGS, remember<string[]>(FOUND, []).length); // how many there were before this one
async function evening(old?: State, again?: Event | null) {
  talk.replaceChildren(); choices.replaceChildren(); story = new Story(old ? { ...fresh(), strips: Math.max(FEWEST, old.left), ...(old as Partial<State>) } : fresh(remember(LINES, {}), remember(PAPER, STRIPS), evenings()), model, things, lines); game.classList.remove('intro'); game.classList.toggle('free', story.state.place === 'party'); $('intro').hidden = true; stage.reset(); stage.show(story.state.place, party()); stage.catMood('bored'); clock(); fit(); offered = again ?? null; ready(); if (old) { if (again) await show(again); return; }
  forget(KEY); speaking(); for (const e of story.begin()) await show(e); silent(); save();
}

// ---------------------------------------------------------------- the beginning
$('sound').addEventListener('click', () => { const off = $('sound').classList.toggle('off'); setSound(!off); });
const saved = remember<{ state: State; offered?: Event | null; said?: [string, string][]; ended?: Ending } | null>(KEY, null), goesOn = !!saved?.state && !saved.ended && !saved.state.over && saved.state.log.length > 0, OPEN = !goesOn ? 'Open the door' : saved.state.place === 'party' ? 'Go on with the party' : 'Go on with the evening';
const begin = () => { startSound(true); if (goesOn) { void evening(saved.state, saved.offered); for (const [kind, text] of saved.said ?? []) entry(kind as Who, text); } else void evening(); };
/** What the big button does now. As long as the page does not know if the magic is there, it does nothing. */
let go = () => {}; const offer = (text: string, does: () => void) => { start.textContent = text; go = does; start.disabled = $<HTMLButtonElement>('restart').disabled = false; $('restart').hidden = !goesOn || does !== begin; };
start.addEventListener('click', () => go()); $('restart').addEventListener('click', () => { startSound(!$('sound').classList.contains('off')); void evening(); }); start.textContent = OPEN; $('restart').hidden = !goesOn;
// While the magic is loading the screen has to stay on: when the phone locks itself, iOS breaks the download off. Safari allows this only after a tap, and ends it whenever the page is hidden.
let loading = false, lock: WakeLockSentinel | null = null; async function stayAwake() { if (!loading || document.hidden) return; const l = await navigator.wakeLock?.request('screen').catch(() => null) ?? null; if (loading) lock = l; else void l?.release(); }
const phone = options.has('pretend') ? null : new Phone(ROLES); model = phone ?? pretend();
async function open() {
  if (!phone) { offer(OPEN, begin); return; }
  let kept = true; for (let text = `Load the magic (${Math.round(DOWNLOAD / 1e6)} MB, once)`; !(await stored()); text = 'Try again') {
    await new Promise<void>((r) => offer(text, r)); start.disabled = true; load.classList.remove('bad'); loading = true; void stayAwake();
    const shows = (share: number) => { load.textContent = `Loading the magic … ${Math.round(share * 100)} %. Please keep this page open.`; }; shows(0);
    try { await download(shows); if (!(await stored())) throw new NoRoom('nothing was stored'); } catch (e) {
      loading = false; void lock?.release(); if (!(e instanceof NoRoom)) { problem('The download has stopped. Please try again, and keep this page open until it is done.', e); continue; }
      problem(`This browser cannot keep the magic (${Math.round(DOWNLOAD / 1e6)} MB): there is too little free storage, or this is a private window. Change that and load the page again. Or play anyway: then it is loaded once more, only for now.`, e);
      await new Promise<void>((r) => offer('Play anyway', r)); start.disabled = true; load.classList.remove('bad'); loading = true; void stayAwake(); kept = false; break;
    }
  }
  const does = kept ? 'Waking up the magic …' : 'Loading the magic …'; if (kept) offer(OPEN, begin); load.textContent = does; const t = performance.now(); await phone.start((share) => { load.textContent = share < 1 ? `${does} ${Math.round(share * 100)} %` : ''; }); load.textContent = ''; if (!kept) offer(OPEN, begin); tell('start', { ms: Math.round(performance.now() - t), agent: navigator.userAgent });
}
const problem = (text: string, why?: unknown) => { load.classList.add('bad'); load.textContent = text; if (why) console.warn(why); tell('problem', { message: `open: ${text} ${(why as Error)?.message ?? why ?? ''}` }); };
const wake = () => { start.disabled = true; load.classList.remove('bad'); open().catch((e) => { problem(`The magic did not wake up${e?.message ? ` (${String(e.message).replace(/https?:\S+/g, '…').slice(0, 90)})` : ''}. Please try again, or load the page again.`, e); if (!$('intro').hidden) offer('Try again', wake); /* later every order tries it again by itself */ }).finally(() => { loading = false; void lock?.release(); }); };
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1; // an iPad calls itself a Mac
const WHY = { 'no-webgpu': apple ? 'The game needs WebGPU, which iPhones and iPads have from iOS 26 on. If another app has opened this page, please open it in Safari. Otherwise update your device, or play on a computer.' : 'The game needs WebGPU, and this browser does not have it. Please try a recent version of Chrome, Edge or Safari.', 'insecure-context': 'The game only works at an address that begins with https.', 'no-adapter': 'This browser finds no graphics card for the game. Please turn on hardware acceleration in its settings, or try another browser.', imitated: 'This browser only imitates a graphics card, and that is much too slow for the game. Please turn on hardware acceleration in its settings, or try another browser.', 'too-small': 'The language model of the game does not fit into the graphics memory of this device. Please try another one.' };
void (async () => { const why = phone && !options.has('anyway') ? await unable() : ''; if (why) { start.hidden = true; $('restart').hidden = true; problem(WHY[why]); } else wake(); })(); // ?anyway: for tests on an imitated graphics card
if (saved?.ended) { const s = saved.state, e = saved.ended; story = new Story({ ...fresh(), ...s }, model, things, lines); game.classList.remove('intro'); $('intro').hidden = true; stage.show(s.place, []); if (e.id === 'win_boom') stage.falls(); else if (e.won && s.place === 'belfry') stage.mood('likes'); panel(e); } // iOS has thrown the page out of the memory at the end: the end is still there
addEventListener('error', (e) => tell('problem', { message: `page: ${e.message} ${e.filename}:${e.lineno}` })); addEventListener('unhandledrejection', (e) => tell('problem', { message: `promise: ${e.reason?.message ?? e.reason}` }));
fit(); ready();
