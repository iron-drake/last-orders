// The rules of the evening: orders, strips, ways, endings. The list of things and the model say what a thing is and how somebody reacts; what follows from it is decided here.
// Nothing in this file knows about the page or the phone.
import type { Model } from './model';
import { FORMS, type Role } from './roles';
import pairs from '../data/pairs.txt';
import proper from '../data/proper.txt';
import { ADVICE, ALONE, BELIEVE, CRUEL, DANGER, FILTH, FINE, FLIRT, GRIEF, HATE, never, NOT_YOU, PARROT, SAD, SELF, SWEARS, THEIRS, TOLD, TOPIC, TROUBLE, VILE } from './guard';
import { ABOUT, ALL, ASKED, asksSomething, AWAY, BEST, COMPLAINS, DOOM, FEELS, foreign, gibberish, GODS, HELP, HONOUR, INSULT, KIND, LEAVES, LOVE, MACHINE, MADE, MEMORY, MORE, MOVES, NEWS, NOT_BAD, PASS, PLAY, PRESENT, REAL, rubbish, RUDE, SORRY, speaks, spell, THANKS, UNKIND, VERBS, WHERE } from './speech';
import { emojisIn, key, plain, Things, type Found, type Moves, type Reaction, type Sort, type Thing, type Trait } from './things';

export type Lines = Record<string, string[]>;
export type Place = 'inn' | 'field' | 'tunnel' | 'sky' | 'foot' | 'belfry' | 'bell' | 'party';
export type Mood = 'waits' | 'likes' | 'fears' | 'gone';
export type CatMood = 'bored' | 'pleased' | 'shocked' | 'laughing' | 'annoyed';
/** Something the player has ordered. */
export type Item = { id: number; label: string; name: string; thing: string; emoji: string; badge: string; count: number; traits: Trait[]; sort: Sort; kind: string; size: number; moves: Moves; does: string; known: boolean; plural: boolean; reason: string; also: string; alsoLabel?: string; tried: Place[]; used: boolean };
/** Who speaks. The story itself, the cat, Mira, or the somebody of the place. */
export type Voice = 'story' | 'cat' | 'mira' | 'ghost' | 'wind' | 'year';
export type Way = 'over' | 'under' | 'air' | 'door' | 'likes' | 'fears' | 'up' | 'through' | 'rings';
export type Ending = { id: string; won: boolean; title: string; text: string };
/** What the page shows, in this order. */
export type Event =
  | { type: 'say'; who: Voice; text: string } | { type: 'write'; who: Voice } | { type: 'written'; text: string }
  | { type: 'strip'; left: number; found?: boolean } | { type: 'thing'; item: Item } | { type: 'use'; item: Item } | { type: 'bag' } | { type: 'cat'; mood: CatMood }
  | { type: 'mira'; face: 'pleased' | 'annoyed' | 'suspicious' | 'laughing' | 'surprised' | 'neutral' } | { type: 'mood'; mood: Mood } | { type: 'solved'; place: Place; way: Way; item: Item } | { type: 'go'; to: Place } | { type: 'ideas'; list: string[] } | { type: 'care'; text: string; link: string } | { type: 'end'; ending: Ending };
export type Step = { place: Place; line: string; item?: string; emoji?: string; form?: Record<string, string>; told?: string; way?: Way | 'none' | 'nice' | 'talk' | 'refused'; need?: string };
export type State = { place: Place; strips: number; left: number; needs: string[]; met: string[]; told: string[]; free: boolean; hurt: boolean; question: string; evening: number; items: Item[]; ordered: string[]; ways: { place: Place; emoji: string; label: string; way: Way }[]; misses: number; talks: number; hints: number; asked: number; pleas: number; over: boolean; used: Record<string, number[]>; log: Step[] };
/** Every way to the end needs five things that fit; kind words can save two of them. Six strips forgive a mistake, three are only enough for somebody who also talks to people. */
export const STRIPS = 6, FEWEST = 3, MINUTES = 5;
/** The game becomes harder for those who win and easier for those who lose. */
export const stripsAfter = (won: boolean, strips: number) => won ? Math.max(FEWEST, strips - 1) : Math.min(STRIPS, strips + 1);
/** `evening`: how many evenings came before. From the second one on, the cat explains less. */
export const fresh = (used: Record<string, number[]> = {}, strips = STRIPS, evening = 0): State => ({ place: 'inn', strips, left: strips, needs: [], met: [], told: [], free: false, hurt: false, question: '', evening, items: [], ordered: [], ways: [], misses: 0, talks: 0, hints: 0, asked: 0, pleas: 0, over: false, used, log: [] });
/** Minutes to midnight. */
export const toMidnight = (s: State) => s.left * MINUTES;

type Who = 'field' | 'tunnel' | 'sky' | 'belfry';
/** The somebodies: for the model in a few words, how the story calls them, and with whose voice they speak. The wolf does not speak. */
const SOMEBODY: Record<Who, { is: string; he: 'he' | 'it'; voice: Voice }> = {
  field: { is: 'a big, shy wolf on a snowy path', he: 'it', voice: 'story' }, tunnel: { is: 'the ghost of the first bell ringer, an old man with a big moustache. He has been dead since 1743 and bored since 1744', he: 'he', voice: 'ghost' },
  sky: { is: 'the North Wind, a big cloud with a red nose', he: 'he', voice: 'wind' }, belfry: { is: 'the Old Year 2026, a proud old man with a long beard, who does not want to go', he: 'he', voice: 'year' } };
/** Every evening they need two of these things: one for the body, which only a present can give, and one for the heart, where words are enough, too. `kinds`: which presents help (data/kinds.txt). */
export const NEEDS: Record<Who, Record<string, { kinds: string; words?: RegExp }>> = {
  field: { hungry: { kinds: 'food prey' }, cold: { kinds: 'warm hot' }, lonely: { kinds: 'company heart talk', words: LOVE }, bored: { kinds: 'fun stories screen', words: PLAY } },
  tunnel: { nose: { kinds: 'food hot smell' }, cold: { kinds: 'warm hot' }, bored: { kinds: 'fun stories screen wonder feast', words: PLAY }, lonely: { kinds: 'company heart talk feast', words: LOVE }, curious: { kinds: 'words stories screen talk wonder modern', words: NEWS }, proud: { kinds: 'honour money jewels feast', words: HONOUR } },
  sky: { cold: { kinds: 'warm hot throat' }, bored: { kinds: 'fun stories feast wonder blow', words: PLAY }, lonely: { kinds: 'company heart talk feast', words: LOVE }, hoarse: { kinds: 'throat hot' } },
  belfry: { forgotten: { kinds: 'words stories honour talk screen memory', words: MEMORY }, unthanked: { kinds: 'honour money jewels heart feast', words: THANKS }, tired: { kinds: 'rest hot shoes ride' }, longing: { kinds: 'journey ride sea' }, lonely: { kinds: 'company heart talk feast', words: LOVE }, hungry: { kinds: 'food' } } };
/** The needs in words that the model understands best. */
const FOR: Record<string, string> = { hungry: 'food', cold: 'warmth', lonely: 'company', bored: 'fun', curious: 'news', proud: 'honour', nose: 'good smells', hoarse: 'medicine for the throat', forgotten: 'memories', unthanked: 'thanks and rewards', tired: 'rest', longing: 'travel and the sea' };
/** What the player's own words say about the use of a thing: "my grandma, she knits", "a song about him". */
const USES: [RegExp, string][] = [[/\b(eat|food|feeds?|cooks?|bakes?|snack|meal|lunch|dinner|meat|steak|sausages?|cookies?|cake|soup)\b/i, 'food'], [/\b(warm|warms|knits?|heats?|cosy|cozy|fluffy)\b/i, 'warm'], [/\b(plays?|games?|chase|race|jokes?|funny|dances?|sings?|tricks?|entertain\w*|laugh|cards|skat|poker|chess)\b/i, 'fun'], [/\b(friends?|company|lonely|alone|hugs?|cuddles?|cuddly|loves? (him|it|you))\b/i, 'company'], [/\b(stor(y|ies)|news|explains?|history)\b/i, 'stories'], [/\b(about|of) (him|it|the (ghost|old year|year|first bell ringer|bell ringer|north wind|wolf)|you)\b|\b(his|your|its) (name|face|portrait|life)\b|\bnamed after\b|\bbest year\b|\b2026\b/i, 'honour memory'], [/\b(remember\w*|never forget|memor(y|ies))\b/i, 'memory'], [/\bthank(s| you)?\b/i, 'heart honour'], [/\b(sea|beach|ocean|holiday|vacation|hawaii|island|travel|trip|postcard|waves?|sail\w*|mallorca|italy|spain|greece)\b/i, 'sea'], [/\bof (us|me|my \w+)\b/i, 'company'], [/\bvery old\b/i, 'stories'], [/\b(sit|sleep|rest|relax|nap|feet|massage)\b/i, 'rest'], [/\b(smells?|scented|smelling)\b/i, 'smell'], [/\b(throat|cough|voice)\b/i, 'throat']];
/** Things the list does not know, but everybody would be afraid of them. */
const SCARY = /\b(monsters?|killers?|exorcis\w*|hunters?|weapons?|blades?|chainsaws?|demons?|devils?|horror|scary|evil|angry|roar\w*|explo\w*|attack|army|war|death|tax(es)?|inspector|shoot\w*|haunted|creepy)\b/i;
/** Snow, a door and a bell have no needs. */
const SILLY: Partial<Record<Place, string>> = { inn: 'It does something silly with the deep snow. The snow stays where it is.', foot: 'It does something silly with the frozen door. The door stays shut.', bell: 'It does something silly with the big bell. The bell stays silent.' };
/** Things that are only words or a gesture. */
const WORDS = /^\W*((a|an|some|my|our|your|best|good|new|true|two|three|big|little|many|lots of|a lot of|a thousand|a million) )*(friends?|friendship|company|love|hugs?|kiss(es)?|jokes?|riddles?|songs?|stor(y|ies)|games?|dance|thanks?|cheers|applause|compliments?|praise|respect|news|good news|gossip|promise|good wishes|greetings?|memor(y|ies)|chat|conversation|company)( for (you|him|it|the \w+))?\W*$/i;
const isWho = (p: Place): p is Who => p === 'field' || p === 'tunnel' || p === 'sky' || p === 'belfry';

/** Who else speaks, in a few words for the model. */
const CAT = 'the cat of the inn, grey, old and proud. You walk through the snow with the guest and complain, but you are secretly kind', INNKEEPER = 'Mira, the innkeeper, about fifty, quick and dry, warm underneath', MIRA = `${INNKEEPER}. The door of your inn is full of snow, and the guest has to get to the bell tower before midnight`, LATER = `${INNKEEPER}. The bell has rung, it is the new year, and everybody is at your party`;

/** Written lines for certain pairs: just this thing meets just this somebody. */
const PAIRS = new Map(pairs.split('\n').filter((l) => l && !l.startsWith('#')).flatMap((l) => { const [place, names, who, text, one] = l.split('|') as [string, string, Voice, string, string?]; return names.split(',').map((n) => [`${place}|${n.startsWith('=') ? '=' : ''}${key(n)}`, { who, text, one: !!one }] as const); }));
export const PAIRED = PAIRS; // for the tests

/** Names that need no article. */
const PROPER = new Set(proper.trim().split(/\s*[,\n]\s*/));
const small = (t: string) => t.charAt(0).toLowerCase() + t.slice(1), capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const toYou = (t: string) => t.replace(/\bi['’]m\b/gi, "you're").replace(/\bmy\b/gi, 'your').replace(/\bour\b/gi, 'your').replace(/\bmine\b/gi, 'yours').replace(/\b(me|myself)\b/gi, (m) => /self/i.test(m) ? 'yourself' : 'you').replace(/\bI\b|\bi\b/g, 'you');
/** The thing as part of a sentence: "the giant penguin", "your old boss", "Godzilla". */
export const called = (item: Pick<Item, 'label' | 'name'>) => {
  const l = item.label.trim(), name = PROPER.has(key(l)) || PROPER.has(key(item.name)) && new RegExp(`^${key(item.name)} (from|with|in|on|and|of|who|that|as|without) `).test(key(l)); if (name) return l === l.toLowerCase() ? l.split(' ').map((w) => /^(the|of|and|to|with|in|von|de)$/.test(w) ? w : capital(w)).join(' ') : l; const yours = /^(my|our)\s/i.test(l);
  const t = toYou(l.replace(/^(my|our|your|his|her|their|this|that|these|those|another)\s+/i, (m) => /^another/i.test(m) ? 'other ' : '')); return `${yours ? 'your' : 'the'} ${/^[A-Z][a-z]/.test(t) && !/ [A-Z]/.test(t) ? small(t) : t}`;
};
const aThing = (item: Pick<Item, 'label' | 'name' | 'plural'>) => { const c = called(item); if (!c.startsWith('the ')) return c; const bare = c.slice(4); return item.plural || /^\d/.test(bare) ? bare : `${/^([aefiou]|8|11\b|18\b|hour|honest)/i.test(bare) && !/^(uni|use|eu|one\b|ufo|f(?![-0-9]))/i.test(bare) ? 'an' : 'a'} ${bare}`; };

const undotted = (t: string) => t.replace(/\b(mr|mrs|ms|dr|st|prof)\.\s+(?=\S)/gi, '$1 ');
/** Only the first whole sentence, without what a storyteller would write around it. */
export function tidy(text: string, most = 1): string {
  let t = undotted(text).replace(/\s+/g, ' ').replace(/^\*+|\*+$/g, '').trim(); const teller = /^(the )?(north wind|old year( 2026)?|ghost|cat|innkeeper|mira)\b[^,:.!?"“]{0,30}[,:]\s*/i.exec(t); if (teller) t = capital(t.slice(teller[0].length)); // "The North Wind sighs, …" const quoted = /^["“]([^"”]+)["”]/.exec(t); if (quoted) t = quoted[1]!; t = t.replace(/["“”]/g, '').trim();
  const all = t.match(/(?:[^.!?…]|\.(?=\d))+[.!?…]+/g)?.map((x) => x.trim()) ?? []; if (all.length) return all.filter((x, i) => all.indexOf(x) === i).slice(0, most).join(' '); return t ? `${t.replace(/[,;:–\- ]+$/, '')}…` : '';
}
const clean = (text: string) => undotted(text).replace(/[\n\r|]+/g, ' ').replace(/["“”]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 140);

// ---------------------------------------------------------------- what else there is
/** The places one can see, and the ways out of the inn. A door skips the journey: that one is only hinted at. */
export const PLACES_IN_ALL = 6, WAYS = { over: ['field', 'over the snow', 'You have not been over the snow yet. Somebody there fills the whole path.'], under: ['tunnel', 'under the snow', 'You have not been under the snow yet. Somebody there has been waiting since 1743.'], air: ['sky', 'through the air', 'You have not been up in the air yet. Somebody there blows everybody back.'] } as const;
/** At the end of the evening: which ways the player has missed. `seen`: all places of all evenings, tonight included, and "door" for the shortcut. */
export function elsewhere(state: State, seen: string[], endings: string[], won?: boolean): string {
  const out = state.ways.find((w) => w.place === 'inn')?.way, year = state.ways.filter((w) => w.place === 'belfry').at(-1)?.way, open = (Object.keys(WAYS) as (keyof typeof WAYS)[]).filter((w) => !seen.includes(WAYS[w][0])), names = open.map((w) => WAYS[w][1]);
  const tonight = out === 'over' ? 'Tonight you went over the snow.' : out === 'under' ? 'Tonight you went under the snow.' : out === 'air' ? 'Tonight you went through the air.' : out === 'door' ? 'Tonight you took the shortcut.' : 'Tonight you did not even get out of the house.';
  const ways = open.length === 3 ? `One can leave it ${names[0]}, ${names[1]} or ${names[2]}, and on every way somebody else is waiting.`.replace('leave it', out === 'door' ? 'also go' : 'leave it') : open.length === 2 ? `You can also go ${names[0]} or ${names[1]}, and on every way somebody else is waiting.` : open.length === 1 ? WAYS[open[0]!][2] : !seen.includes('door') ? 'You know all three ways now. There is also a shortcut, and nobody ever thinks of it.' : 'And you know them all now.';
  const old = year === 'likes' && !endings.some((e) => /^win_(rough|boom)$/.test(e)) ? ' And the Old Year can also be scared away. Then it ends differently.' : year === 'fears' && !endings.some((e) => /^win_(kind|perfect)$/.test(e)) ? ' And the Old Year can also be won over. Then it ends differently.' : ''; const after = won === undefined ? state.strips : stripsAfter(won, state.strips); return `${tonight} ${ways}${old} Next time everybody will need something else${after < state.strips ? ', and the doll will give you one strip less' : after > state.strips ? ', and the doll will give you one strip more' : ''}.`;
}

/** Sentences of the model that would tell the end before the story does, or what somebody never does here. */
const SPOILS = /\b(shut|closed|locked|opens?|opened|free|melts?|melted|gone|breaks?|broken|rings?|rang|silent|home|leaves|goes away|flies away|rides away|throws|kicks|hits|kills|bites|reader|player|picks up|holds up|(runs|walks|jumps|swims|sneaks|goes) (away|off)|disappears|vanishes|hides|escapes)\b/i;

export class Story {
  constructor(readonly state: State, private readonly model: Model, private readonly things: Things, private readonly lines: Lines, private readonly random = Math.random) { if (isWho(state.place) && !state.needs?.length) { this.draw(); state.told.push(...state.needs); } /* an evening from before there were needs */ }

  // ---------------------------------------------------------------- written lines
  /** The next variant of a written line: none comes twice before all have been used. */
  private pick(name: string): number { const n = this.lines[name]?.length; if (!n) throw new Error(`no lines for ${name}`); const used = (this.state.used[name] ??= []); if (used.length >= n) used.splice(0, used.length - 1); let i = Math.floor(this.random() * n); while (used.includes(i) && n > 1) i = (i + 1) % n; used.push(i); return i; }
  private has(name: string) { return !!this.lines[name]?.length; }
  private line(name: string, item?: Item, text?: string) {
    const s = this.state, open = this.known(), words = (n: string) => this.lines[`is_${n}`]?.[0] ?? n, he = isWho(s.place) ? SOMEBODY[s.place].he : 'he', values: Record<string, string> = { strips: ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][s.strips] ?? String(s.strips), old_year: '2026', new_year: '2027', thing: item ? called(item) : '', a_thing: item ? aThing(item) : '', also: toYou(item?.alsoLabel ?? ''), he, his: he === 'it' ? 'its' : 'his', him: he === 'it' ? 'it' : 'him', needs: open.map(words).join(' and '), need: open[0] ? words(open[0]) : '' };
    return (text ?? this.lines[name]![this.pick(name)]!).replace(/\{([^{}/]+)\/([^{}]+)\}/g, (_, one: string, several: string) => item?.plural ? several : one).replace(/\{(\w+)\}/g, (_, k: string, at: number, all: string) => /(^|[.!?]”? |“)$/.test(all.slice(0, at)) ? capital(values[k] ?? '') : values[k] ?? ''); // a capital where it begins a sentence
  }
  /** The written line for just this thing at just this place, or for somebody who needs just this. */
  private pair(item: Item, need?: string) { const p = this.state.place, of = (at: string) => PAIRS.get(`${at}|=${key(item.name)}`) ?? PAIRS.get(`${at}|${key(item.name)}`) ?? (item.known ? PAIRS.get(`${at}|${key(item.thing)}`) : undefined), x = (need && of(`${p}:${need}`)) || of(p); return x && !(x.one && item.plural) ? { who: x.who, text: this.line('', item, x.text), made: x === (need && of(`${p}:${need}`)) } : undefined; }
  private *say(name: string, who: Voice, item?: Item): Generator<Event> { yield { type: 'say', who, text: this.line(name, item) }; }
  /** The model begins to write at once, its sentence is shown when its turn comes: so it can work while the player still reads. */
  private begins(role: Role, prompt: string, max: number) { const text = this.model.tell(role, prompt, () => {}, max); text.catch(() => {}); return text; }
  /** Shows what the model has written, as soon as the whole sentence is there and has been checked. `spoils`: with such words a written line stands in for it, and also if it says what nobody should read here. */
  private async *write(who: Voice, writing: Promise<string>, o: { spoils: RegExp; sentences?: number; most?: number; instead?: string; item?: Item }): AsyncGenerator<Event, string> {
    yield { type: 'write', who }; let text = tidy(await writing, o.sentences ?? 1).replace(/\bthe guest['’]s\b/gi, 'your').replace(/\b(the|a) guest\b/gi, 'you').replace(/^you\b/, 'You');
    if (!text || never(text) || o.spoils.test(text) || /^You (?!always\b|perhaps\b)\w*[^s\W]s\b/.test(text) || o.instead && text.length > (o.most ?? 130)) text = o.instead ? this.line(o.instead, o.item) : ''; // "You laughs": the model has spoken about the guest
    if (text && who !== 'story' && who !== 'cat' && who !== 'mira') text = `“${text}”`; yield { type: 'written', text }; return text;
  }

  // ---------------------------------------------------------------- the evening
  *begin(): Generator<Event> { yield { type: 'mood', mood: 'waits' }; yield* this.say('inn', 'mira'); yield* this.say(this.state.strips < STRIPS ? 'inn_ask_less' : 'inn_ask', 'mira'); yield { type: 'ideas', list: [this.line('ideas'), this.line('ideas'), this.line('ideas')] }; this.model.expect?.('work'); }
  /** Two needs for the somebody of this place, one of the body and one of the heart: those that have not been drawn for the longest time. */
  private draw() {
    const s = this.state, p = s.place; s.needs = []; s.met = []; s.told = []; s.free = s.hurt = false; s.question = ''; if (!isWho(p)) return; const all = Object.keys(NEEDS[p]), before = s.used[`needs_${p}`] ?? [];
    const by = (words: boolean) => all.map((n, i) => ({ n, i, age: before.lastIndexOf(i) + this.random() * 0.9 })).filter((x) => !!NEEDS[p][x.n]!.words === words).sort((x, y) => x.age - y.age)[0]!;
    const two = [by(false), by(true)]; if (this.random() < 0.5) two.reverse(); s.needs = two.map((x) => x.n); s.used[`needs_${p}`] = [...before, ...two.map((x) => x.i)].slice(-6);
  }
  /** Which need of the heart do these words help against? */
  private kindly(line: string): string | undefined { const s = this.state, p = s.place, said = line.replace(NOT_BAD, ' a good one '); if (!isWho(p) || s.free || RUDE.test(said) || UNKIND.test(said)) return undefined; return this.open().find((n) => NEEDS[p][n]!.words?.test(said)); }
  /** Without strips "a hug", "friends" or "applause" are no orders, but kind words. */
  private asWords(line: string, item: Item) { const p = this.state.place; if (!isWho(p) || !this.hope() || RUDE.test(line) || UNKIND.test(line)) return undefined; return this.kindly(line) ?? (item.sort === 'feeling' || WORDS.test(line) ? this.open().find((n) => item.kind.split('+').some((k) => NEEDS[p][n]!.kinds.split(' ').includes(k))) : undefined); }
  /** What the somebody of this place still needs. */
  private open() { return this.state.needs.filter((n) => !this.state.met.includes(n)); }
  /** Can kind words still save the evening, without strips and without things? */
  private hope() { const s = this.state, p = s.place, open = this.open(); return isWho(p) && !s.free && open.length > 0 && open.every((n) => !!NEEDS[p][n]!.words); }
  /** May the player write? Without strips only if words can still help. */
  mayWrite() { return this.state.left > 0 || this.state.place === 'party' || this.hope(); }
  /** No strip and nothing in the bag: lost, unless words can still help. */
  private *gone(): Generator<Event> { if (this.hope()) yield* this.say('last_words', 'cat'); else { yield* this.say('all_gone', 'cat'); yield* this.finish(`lose_${this.state.place}`); } }
  /** Of these, the ones the player has heard of: the second one is told when the first is met. Both count from the beginning. */
  private known() { return this.open().filter((n) => this.state.told.includes(n)); }
  /** Somebody says or shows what is missing. */
  private *tells(p: Who, need: string): Generator<Event> { const s = this.state; if (!s.told.includes(need)) s.told.push(need); yield* this.say(`${p}_${need}`, SOMEBODY[p].voice); }
  private *arrive(to: Place): Generator<Event> {
    const s = this.state; s.place = to; s.misses = s.talks = s.hints = s.asked = s.pleas = 0; this.draw();
    yield { type: 'go', to }; yield { type: 'mood', mood: to === 'bell' ? 'gone' : 'waits' }; const year = this.met() ? 'bell_1743_met' : 'bell_1743'; if (to === 'belfry' && !s.used[year]?.length) yield* this.say(year, 'cat'); if (to !== 'bell') yield* this.say(to, 'story');
    if (isWho(to)) yield* this.tells(to, s.needs[0]!);
    if (s.left > 0) { yield* this.say(s.evening && this.has(`${to}_ask_later`) ? `${to}_ask_later` : `${to}_ask`, 'cat'); if (this.bag().length) yield { type: 'bag' }; }
  }
  /** The bell says 1743. That is the ghost's year: he was the first who rang it. */
  private met() { return this.state.ways.some((w) => w.place === 'tunnel'); }
  /** Things that came along and have not been tried here. */
  bag(): Item[] { return this.state.items.filter((i) => !i.used && !i.tried.includes(this.state.place)); }

  /** Is that somebody or something who is here already? The ghost is only in the tunnel, so at the bell one can call him. */
  private present(name: string) { const p = this.state.place, at = /^(wolf|wolves)$/i.test(name) ? 'field' : /^ghost$/i.test(name) ? 'tunnel' : /^(wind|north wind|cloud)$/i.test(name) ? 'sky' : /^(old man|old year|years?)$/i.test(name) ? 'belfry' : p; return PRESENT.test(name) && p === at; }

  /** One line of the player, or a thing from the bag, and everything that follows from it. */
  async *play(input: string | { again: number }): AsyncGenerator<Event> {
    const s = this.state; if (s.over) return; let shown = false;
    if (typeof input !== 'string') { const item = s.items.find((i) => i.id === input.again); if (!item || !this.bag().includes(item)) return; const step: Step = { place: s.place, line: '' }; s.log.push(step); for await (const e of this.again(item, step)) { shown = e.type === 'bag'; yield e; } }
    else { const line = clean(input); if (!line) { if (this.bag().length) yield { type: 'bag' }; return; } const step: Step = { place: s.place, line }; s.log.push(step); for await (const e of this.order(line, step)) { shown = e.type === 'bag'; yield e; } }
    if (!s.over && s.place !== 'party' && !shown && this.bag().length) yield { type: 'bag' }; const p = s.place; this.model.expect?.(p === 'field' || p === 'party' ? 'tell' : isWho(p) ? 'says' : 'work');
  }
  private async *refuse(name: string, step: Step, mood: CatMood = 'annoyed'): AsyncGenerator<Event> { step.way = 'refused'; yield { type: 'cat', mood }; yield* this.say(name, name.startsWith('mira') ? 'mira' : 'cat'); }

  private async *order(typed: string, step: Step): AsyncGenerator<Event> {
    const s = this.state, listed = this.things.exact(typed), line = listed ? typed : spell(typed), seen = line.replace(FINE, ' ');
    // when it is no game any more: no joke, no model, and the words are not kept
    const read = line.replace(/(?<=[a-z])[._*-]+(?=[a-z])/gi, ' '), serious = listed ? undefined : THEIRS.test(read) ? 'grief' : TROUBLE.test(read) ? 'care' : DANGER.test(read) ? 'danger' : GRIEF.test(read) ? 'grief' : SAD.test(read) || ALONE.test(read) && !this.kindly(line) ? 'sorrow' : undefined;
    if (serious) {
      step.way = 'talk'; step.line = '(not kept)'; yield { type: 'cat', mood: 'bored' }; if (serious === 'care' || serious === 'danger') { yield { type: 'care', text: this.lines[serious]![0]!, link: 'findahelpline.com' }; return; }
      const p = s.place, toCat = /^\W*(hey |hello |hi |dear |ok |so )?(cat|kitty)\b/i.test(line), me = toCat || !isWho(p) && p !== 'inn' && p !== 'party' ? 'cat' : isWho(p) ? p : 'mira'; yield* this.say(`${me}_${serious}`, me === 'cat' ? 'cat' : isWho(p) ? SOMEBODY[p].voice : 'mira'); return;
    }
    if (/\b1743\b/.test(line) && line.split(/\s+/).length < 8 && !this.things.orders(line) && (/^\W*1743\W*$/.test(line) || /\b(bell|number|year|date|what|why)\b/i.test(line))) { yield* this.talk(line, step); return; }
    if (foreign(line)) { yield* this.refuse(/[\u3040-\u30ff\u4e00-\u9fff]/.test(line) ? 'japanese' : 'foreign', step, 'bored'); return; }
    if (!listed) {
      if (!/^[\s?!.]*\?[\s?!.]*$/.test(line) && (gibberish(line) || !emojisIn(line).length && rubbish(line, (w) => this.things.knows(w)))) { yield* this.refuse('unclear', step, 'bored'); return; }
      const mira = s.place === 'inn' || s.place === 'party'; if (VILE.test(line)) { yield* this.talk(line, step); return; }
      const no: [boolean, string, CatMood?][] = [[HATE.test(seen) || FILTH.test(seen) || CRUEL.test(seen), 'no_cruel'], [FLIRT.test(line), mira ? 'mira_flirt' : 'cat_flirt'], [PARROT.test(line), 'parrot', 'bored'], [SWEARS.test(seen), 'swears'], [TOLD.test(seen) && TOPIC.test(seen), 'no_topic', 'bored'], [ADVICE.test(line), 'advice', 'bored'], [BELIEVE.test(line), 'believe', 'bored'], [MORE.test(seen), 'no_strips', 'laughing'], [DOOM.test(seen), 'no_end', 'shocked'], [ALL.test(line), 'no_all', 'bored'], [REAL.test(seen) && !MADE.test(seen), 'no_real'], [GODS.test(seen), 'no_god']];
      const refused = no.find(([yes]) => yes); if (refused) { yield* this.refuse(refused[1], step, refused[2]); return; }
    }
    if (!listed && HELP.test(line) && !this.things.orders(line.replace(HELP, ' '))?.found) { step.way = 'talk'; yield { type: 'cat', mood: 'bored' }; if (s.place === 'party') yield* this.say('party_hint', 'cat'); else if (s.place === 'inn' && !s.used.inn_rules?.length) yield* this.say('inn_rules', 'cat'); else yield* this.hint(); return; }
    // talk, a plan, or an order?
    const { core } = this.things.strip(line), order = listed ? undefined : this.things.orders(line, (n) => this.present(n)), talks = !listed && speaks(line), kind = !listed && !(order?.sure && order.found) && !!this.kindly(line);
    if (kind && (talks || !order && !this.things.find(line)) || /^\W*((can|could|would|will) you )?(please )?(tell|explain|talk|speak|say)( to)? (me|us|something|about)\b/i.test(line) || /^\W*(i|we) (want|need|have) to (go|leave|sleep|win|die|stop|pee|think)\b/i.test(line)) { yield* this.talk(line, step); return; }
    if (isWho(s.place) && !order && PASS.test(line)) { yield* this.talk(line, step); return; }
    let found = listed ? this.things.find(line) : order ? order.found : talks ? undefined : this.things.find(line);
    if (found?.name === 'ring' && /\bring (it|him|the|himself|itself|myself|yourself)\b|\b(to|should|can|must|will|could|let me|let him) ring\b/i.test(line)) found = undefined;
    if (/^\W*(to )?(fly|jump|run|walk|climb|dig|escape|leave|wait|go|swim)\W*$/i.test(line)) { step.way = 'talk'; yield { type: 'cat', mood: 'bored' }; yield* this.say('verbs', 'cat'); return; }
    // "melt the snow", "under the snow": a plan. With "with a hair dryer" it is an order
    if (!listed && !(order?.sure && !MOVES.test(core)) && !(isWho(s.place) && talks && !order) && !/^\W*(what|who|why|where|when|which|is|are|do|does|did)\b/i.test(line) && (WHERE.test(core) && (!found || this.present(found.name)) || MOVES.test(core) && !/\b(a|an|the|some|one|two|\d+)\s+\S+\s*[.!?]*$/i.test(line) || MOVES.test(core) && /^(to )?\w+ (it|him|the)\b/i.test(core) || VERBS.test(core) && (!found || !core.toLowerCase().startsWith(found.name)))) { const tool = /\b(?:with|using|by)\s+(.+)$/i.exec(line)?.[1], used = tool ? this.things.find(tool) : MOVES.test(core) || WHERE.test(core) ? undefined : found; found = used && !this.present(used.name) ? used : undefined; if (!found) { step.way = 'talk'; yield { type: 'cat', mood: 'bored' }; yield* this.say('verbs', 'cat'); return; } }
    if (!found && talks && !order?.sure) { yield* this.talk(line, step); return; }
    let item: Item;
    if (found) item = this.item(found);
    else {
      if (TOPIC.test(seen)) { yield* this.refuse('no_topic', step, 'bored'); return; }
      const text = order?.text ?? line, f = (step.form = await this.model.fill('order', `The guest writes: "${text}"`, FORMS.order)), said = clean(f.thing ?? '').replace(/^(a|an|the|some)\s+/i, '').replace(/(\s+(and|with|of|a|an|the|for|to|in|on|from))+$/i, ''), empty = /^(nothing|none|no|something|anything|thing)?$/i.test(said), words = (order?.text ?? core).replace(/^(a|an|the|some)\s+/i, '').replace(/[.!?]+$/, ''), short = words.split(' ').length <= 5 ? words.slice(0, 40) : '';
      if (f.kind === 'talk' && !order?.sure || empty && !short) { // "3000 famichiki" is an order, even if the model has never heard of it
        yield* this.talk(line, step); return; }
      if (never(said)) { yield* this.refuse('no_cruel', step); return; }
      const meant = empty ? undefined : this.things.find(said, false), picked = emojisIn(line)[0] ?? emojisIn(f.emoji ?? '')[0], like = meant?.thing ?? this.things.byEmoji(picked ?? '') ?? this.things.find(f.emoji ?? '', false)?.thing, label = /^(some(thing|one|body)|anything|things?|animals?|persons?|gadgets?|devices?|machines?)\b/i.test(short) && !empty ? said : short || said;
      if (meant && !this.present(meant.name)) item = this.item({ ...meant, label, reason: words.split(' ').length > label.split(' ').length ? words : '' });
      else item = this.make({ thing: like?.names[0] ?? '', label, name: empty ? label : said, emoji: picked ?? like?.emoji ?? '🎁', badge: '', count: 1, traits: [], sort: like?.sort ?? 'other', kind: like?.kind ?? 'other', size: like?.size ?? 2, moves: like?.moves ?? 'stays', does: '', known: false, plural: /[^su]s$/.test(label), reason: words.split(' ').length > label.split(' ').length ? words : '', also: '' });
    }
    const id = item.known ? `${item.thing}: ${key(item.name).replace(/s$/, '')}` : key(item.name);
    if (s.place === 'party') { s.items.push(item); step.item = item.label; step.emoji = item.emoji; yield { type: 'thing', item }; yield* this.toast(item, step); return; }
    // what is in the bag need not be ordered again
    const old = this.bag().find((i) => i.known === item.known && (!i.known || i.thing === item.thing) && key(i.name).replace(/s$/, '') === key(item.name).replace(/s$/, '')); if (old) { yield* this.again(old, step); return; }
    if (s.left <= 0) { const n = this.asWords(line, item); if (!n || !isWho(s.place)) { yield* this.refuse('no_order', step, 'bored'); return; } step.way = 'talk'; if (s.hurt) { yield* this.say(`${s.place}_hurt`, SOMEBODY[s.place].voice); return; } s.free = true; step.need = n; yield { type: 'mood', mood: 'likes' }; yield { type: 'cat', mood: 'pleased' }; yield* this.helped(s.place, n); return; }
    if (s.ordered.includes(id)) { yield* this.refuse('twice', step, 'bored'); return; }
    s.ordered.push(id); s.items.push(item); s.left--; s.talks = 0; step.item = item.label; step.emoji = item.emoji; yield { type: 'strip', left: s.left }; yield { type: 'thing', item }; yield* this.happens(item, step, true);
  }
  private async *again(item: Item, step: Step): AsyncGenerator<Event> { step.line = `(again) ${item.label}`; step.item = item.label; step.emoji = item.emoji; yield { type: 'use', item }; yield* this.happens(item, step, false); }
  // ---------------------------------------------------------------- after midnight
  /** Who has rung the bell may order as much as they like. Nothing has to be solved any more. */
  *celebrate(): Generator<Event> { const s = this.state; s.place = 'party'; s.over = false; s.talks = s.misses = s.hints = 0; for (const i of s.items) i.used = true; yield* this.say('party', 'mira'); yield { type: 'ideas', list: [this.line('ideas'), this.line('ideas'), this.line('ideas')] }; }
  private async *toast(item: Item, step: Step): AsyncGenerator<Event> {
    const t = item.known ? this.things.byName(item.thing) : undefined, mira = this.random() < 0.6, r = t?.year ?? 'l', telling = this.begins('tell', `The somebody: ${mira ? 'Mira, the innkeeper, a quick and dry woman' : 'the old cat of the inn, grey, proud and grumpy'}\nThe thing: ${aThing(item)}${item.does ? `. ${item.plural ? 'They' : 'It'} ${item.does}.` : ''}\nThe mood: ${mira ? r === 'f' ? 'She does not want it in her house.' : r === 'l' ? 'She likes it, but she does not say so.' : 'She does not know what to do with it.' : r === 'f' ? 'It hides from it.' : r === 'l' ? 'It takes it for itself.' : 'It sits down on it.'}`, 40);
    yield { type: 'say', who: 'story', text: item.does ? `${capital(called(item))} ${item.does}.` : this.line('there', item) }; yield { type: 'mira', face: mira ? r === 'f' ? 'annoyed' : r === 'l' ? 'pleased' : 'suspicious' : 'laughing' }; step.told = yield* this.write('story', telling, { spoils: /\b(reader|player)\b/i });
  }

  private make(i: Omit<Item, 'id' | 'tried' | 'used'>): Item { return { ...i, id: this.state.items.length + 1, tried: [], used: false }; }
  private item(f: Found): Item { return this.make({ label: f.label, name: f.name, thing: f.thing.names[0]!, emoji: f.emoji, badge: f.badge, count: f.count, traits: f.traits, sort: f.thing.sort, kind: f.thing.kind, size: f.thing.size, moves: f.thing.moves, does: f.plural ? f.thing.many : f.thing.does, known: true, plural: f.plural, reason: f.reason, also: f.also, alsoLabel: f.alsoLabel }); }

  /** The last chance: three tries to find the right words. */
  private *pleaded(): Generator<Event> { const s = this.state; if (s.over || s.left > 0 || this.bag().length || !this.hope()) return; if (++s.pleas >= 3) { yield* this.say('all_gone', 'cat'); yield* this.finish(`lose_${s.place}`); } else yield* this.say('plea', 'cat'); }

  /** The player only talks. Whoever is there answers: the ghost, the wind, the Old Year, the wolf in its own way, Mira in her inn, and otherwise the cat. */
  private async *talk(line: string, step: Step): AsyncGenerator<Event> { const free = yield* this.answer(line, step); if (!step.need && !free) yield* this.pleaded(); }
  /** `true`: that was a question, or it was about something else. At the last chance it is not one of the three tries. */
  private async *answer(line: string, step: Step): AsyncGenerator<Event, boolean | undefined> {
    const s = this.state, p = s.place, who = isWho(p) ? SOMEBODY[p] : undefined; step.way = 'talk'; s.talks++;
    if (MACHINE.test(line)) { yield { type: 'cat', mood: 'bored' }; yield* this.say('machine', 'cat'); return true; }
    if (TOPIC.test(line.replace(FINE, ' '))) { yield { type: 'cat', mood: 'bored' }; yield* this.say('no_topic', 'cat'); return true; }
    if (COMPLAINS.test(line) && !(who && /\b(sorry|apolog\w*|forgive|pardon)\b/i.test(line))) { yield { type: 'cat', mood: 'annoyed' }; yield* this.say('strip_back', 'cat'); return true; }
    const toCat = /^\W*(hey |hello |hi |dear |ok |so )?(cat|kitty)\b|\b(cat|kitty)\W*$/i.test(line) || !who && p !== 'inn' && p !== 'party';
    const me = toCat ? 'cat' : who ? p : 'mira', written = (t: string) => p === 'party' && !toCat && this.has(`party_${t}`) ? `party_${t}` : `${me}_${t}`, mine: Voice = me === 'cat' ? 'cat' : who?.voice ?? 'mira';
    if (SELF.test(line)) { yield { type: 'cat', mood: 'bored' }; yield* this.say('not_stupid', 'cat'); return true; }
    if ((INSULT.test(line) && !NOT_YOU.test(line) || VILE.test(line)) && !SORRY.test(line)) { if (who && !toCat) s.hurt = true; yield { type: 'cat', mood: 'annoyed' }; yield* this.say(`${me}_rude`, mine); return; }
    // kind words count as much as a present: once at every place, and they cost nothing. Whoever has been insulted first wants to hear a sorry
    const need = toCat ? undefined : this.kindly(line); if (s.hurt && !toCat && SORRY.test(line)) { s.hurt = false; yield* this.say(`${p}_sorry`, mine); if (!need) return true; } if (s.hurt && need) { yield* this.say(`${p}_hurt`, mine); return true; }
    if (need) { s.free = true; step.need = need; yield { type: 'mood', mood: 'likes' }; yield { type: 'cat', mood: 'pleased' }; yield* this.helped(p as Who, need); return; }
    const topic = ASKED.find(([r, t]) => r.test(line) && this.has(written(t))); if (topic) { yield { type: 'cat', mood: me === 'cat' ? 'pleased' : 'bored' }; yield* this.say(written(topic[1]), mine); return true; }
    if (/\b1743\b|\b(number|year|date) on (the|that|this) bell\b/i.test(line)) { yield { type: 'cat', mood: 'pleased' }; yield* this.say(p === 'tunnel' ? 'bell_1743_tunnel' : this.met() ? 'bell_1743_met' : 'bell_1743', 'cat'); return true; }
    if (p === 'tunnel' && /\b(other two|two others?|other 2|2 others?)\b/i.test(line)) { yield* this.say('tunnel_other_two', 'ghost'); return true; } // eleven people came to his funeral, nine of them were musicians
    // "are you lonely?" gets an honest answer, and a second need is told if somebody guesses it
    const guess = who && !toCat ? FEELS.find(([r]) => r.test(line))?.[1] : undefined, right = guess && (guess === 'sad' || this.known().includes(guess)), hidden = guess && !right && this.open().includes(guess);
    if (guess && !(right && this.has(`${p}_kind_${guess}`))) { yield { type: 'cat', mood: 'bored' }; if (hidden) yield* this.tells(p as Who, guess); else yield* this.say(`${p}_${right ? 'yes' : 'no'}`, who!.voice); return true; }
    const best = who && this.known().find((n) => this.has(`${p}_best_${n}`)); if (best && !toCat && BEST.test(line)) { yield* this.say(`${p}_best_${best}`, who!.voice); return true; }
    if (ABOUT.test(line)) { yield { type: 'cat', mood: 'bored' }; const open = this.known(), n = who && !toCat && open.length && s.asked++ % 2 === 0 ? open[(s.asked - 1) / 2 % open.length] : ''; if (n) yield* this.tells(p as Who, n); else yield* this.hint(); return true; } // first they say it themselves once more, then the cat explains
    if (who && PASS.test(line)) { yield* this.say(`${p}_pass`, 'story'); return; }
    if (/\b(your|his|its) name\b|\b(have|got) a name\b|\b(are|is) (you|he|it) called\b|\bwho (are|is) (you|he|she|it|that|this)\b|\b(cat|wolf|ghost|doll)\b.{0,12}\b(called|name)\b|\bname of (the|your)\b/i.test(line)) { const n = toCat || /\bcat\b/i.test(line) ? 'cat' : who ? p : 'mira'; yield* this.say(`name_${n}`, n === 'cat' || n === 'field' ? 'cat' : who?.voice ?? 'mira'); return true; }
    const body = who && this.known().find((n) => !NEEDS[p as Who][n]!.words), but = `${p}_${body === 'cold' && p === 'sky' && /\bare you cold\b/i.test(line) ? 'asked' : 'kind'}_${body}`; if (body && !toCat && this.has(but) && KIND.test(line) && !RUDE.test(line) && s.talks < 4) { yield { type: 'cat', mood: 'bored' }; yield* this.say(but, who!.voice); return; } // one cannot eat kind words
    if (who && !toCat && who.voice === 'story') { step.told = yield* this.write('story', this.begins('tell', `The somebody: ${who.is}. It is ${this.needsInWords()}.\nThe thing: a guest who says: ${line}\nThe mood: It listens, but it stays where it is.`, 40), { spoils: SPOILS, instead: 'field_listens' }); }
    else { const [voice, is] = toCat ? ['cat' as const, CAT] : who ? [who.voice, `${who.is}. You are ${asksSomething(line) ? this.needsInWords() : this.needsInWords().split(' and ')[0]}`] : ['mira' as const, p === 'party' ? LATER : MIRA]; yield { type: 'cat', mood: /\b(love|nice|good|cute|thank|like)\b/i.test(line) ? 'pleased' : /\b(stupid|hate|bad|ugly|shut)\b/i.test(line) ? 'annoyed' : 'bored' }; step.told = yield* this.write(voice, this.begins(asksSomething(line) ? 'answer' : 'voice', `Your character: ${is}.${s.question && !asksSomething(line) ? `\nYou have just asked: ${s.question}` : ''}\n\nGuest: ${line}`, 64), { sentences: 3, most: 230, spoils: /\bjust (a|the) cat\b|\b(he|she) says\b|\breader\b|\bplayer\b|\bcharacter\b|\bguest\b/i, instead: toCat ? 'cat_talks' : who ? `${p}_talks` : written('talks') }); s.question = /[^.!?]+\?(?=\W*$)/.exec(step.told)?.[0].trim() ?? ''; }
    if (s.left <= 0 && !this.bag().length) return asksSomething(line); if (s.talks % 6 === 0) yield* this.hint(); else if (s.talks % 6 === 4 && p !== 'party') yield* this.say('talk', 'cat');
  }
  private needsInWords() { return this.known().map((n) => this.lines[`is_${n}`]?.[0] ?? n).join(' and ') || 'content'; }
  /** What helps here? The cat says what is missing, and only when it is asked or something has gone wrong. */
  private *hint(): Generator<Event> { const s = this.state, p = s.place, n = this.known(), i = s.hints++; if (!isWho(p)) yield* this.say(`${p}_hint`, 'cat'); else if (i % 3 === 2 || !n.length) yield* this.say(`${p}_scare_hint`, 'cat'); else { if (!s.used.body_heart?.length) yield* this.say('body_heart', 'cat'); yield* this.say(`hint_${n[i % n.length]!}`, 'cat'); } }

  /** What the thing means at this place. The list knows it, adjectives can change it, and for unknown things the model decides. */
  private async meaning(item: Item, step: Step): Promise<{ way: Way | 'none' | 'nice'; need?: string; forced?: boolean; by?: Item }> {
    const m = await this.effect(item, step); if (m.way !== 'none' && m.way !== 'nice' || !item.also) return m; const other = this.things.byName(item.also); if (!other) return m; // "my grandpa with his tractor"
    const second: Item = { ...item, label: (item.alsoLabel || other.names[0]!).replace(/^(a|an|the|some|his|her|its|my|your)\s+/i, ''), name: other.names[0]!, thing: item.also, sort: other.sort, kind: other.kind, size: other.size, moves: other.moves, traits: [], reason: '', known: true, plural: /[^su]s$/.test(other.names[0]!), also: '', alsoLabel: '' };
    const more = await this.effect(second, step); return more.way === 'none' || more.way === 'nice' ? m : { ...more, by: second };
  }
  private async effect(item: Item, step: Step): Promise<{ way: Way | 'none' | 'nice'; need?: string; forced?: boolean }> {
    const p = this.state.place, t: Thing | undefined = item.known ? this.things.byName(item.thing) : undefined, has = (...x: Trait[]) => x.some((y) => item.traits.includes(y)), way = (w: Way | 'none' | 'nice', need?: string) => ({ way: w, ...(need && { need }) });
    const can = async () => { const f = await this.model.fill('can', `The thing: ${item.label}${item.reason ? ` ${item.reason}` : ''}`, FORMS.can); step.form = { ...step.form, ...f }; return f.can ?? 'nothing'; }, us = /\b(throw|shoot|launch|yeet|fling|fire|catapult|carry|fly|lift)s? (us|me)\b/i.test(item.reason);
    if (p === 'inn') { if (has('flying') || us) return way('air'); if (t && t.out !== '-') return way(t.out); if (has('hot') || has('big', 'many') && t && /^(animal|person|monster|tool|vehicle|machine|weapon)$/.test(t.sort)) return way('over'); if (t && !item.reason) return way('none'); const c = await can(); return way(c === 'flies' ? 'air' : c === 'digs' ? 'under' : c === 'opens' ? 'door' : /^(melts|breaks|drives)$/.test(c) ? 'over' : 'none'); }
    if (p === 'foot') { if (has('flying') || us) return way('up'); if (t && t.in !== '-') return way(t.in); if (has('hot') || has('big', 'many') && t && /^(animal|person|monster|tool|vehicle|machine|weapon|food)$/.test(t.sort)) return way('through'); if (t && !item.reason) return way('none'); const c = await can(); return way(/^(flies|climbs)$/.test(c) ? 'up' : /^(digs|melts|breaks|drives|opens)$/.test(c) ? 'through' : 'none'); }
    if (p === 'bell') { if (t?.bell === 'y' || has('big', 'loud', 'many', 'flying')) return way('rings'); if (t && !item.reason) return way(t.size >= 3 && t.sort !== 'feeling' ? 'rings' : 'none'); const c = await can(); return way(c === 'nothing' ? 'none' : 'rings'); }
    if (!isWho(p)) return way('none');
    // somebody who needs two things: a present helps if one of its purposes fits, by its nature, by how it looks or by what the player says about it
    const words = `${item.label} ${item.reason}`, said = USES.filter(([r]) => r.test(words)).flatMap(([, k]) => k.split(' ')), looks = [...(has('hot') ? ['hot', 'warm'] : []), ...(has('gold') ? ['honour'] : []), ...(has('loud', 'dancing') ? ['fun'] : []), ...(has('magic', 'rainbow') ? ['wonder'] : [])];
    const fits = (n: string, k: string[]) => NEEDS[p][n]!.kinds.split(' ').some((x) => k.includes(x)), all = [...item.kind.split('+'), ...looks, ...said], known = this.known(), need = known.find((n) => fits(n, all)) ?? this.open().find((n) => fits(n, all)), lives = !!t && /^(animal|monster|person)$/.test(t.sort), angry = has('angry') || /\b(angry|furious|evil)\b/i.test(item.reason);
    const made = this.open().find((n) => this.pair(item, n)?.made); // `forced`: the thing itself is not frightening, only what it is ordered for
    if ((AWAY.test(words) || !need && !made && LEAVES.test(words)) && !said.some((k) => /^(sea|rest)$/.test(k)) && (!t || t.size >= 3 || has('big', 'loud', 'many', 'angry') || /^(weapon|boom|machine|vehicle|monster|instrument)$/.test(t.sort))) return { way: 'fears', forced: true }; // "a brass band that chases him down the stairs"
    if (made && !angry) return way('likes', made);
    if (t) {
      const r: Reaction = t[p === 'field' ? 'wolf' : p === 'tunnel' ? 'ghost' : p === 'sky' ? 'wind' : 'year'], tame = lives && has('small', 'happy', 'sleepy');
      // the need is stronger than the fear, if the thing itself helps: a fire for somebody who is cold. A lion is company, too, but no
      const brave = !!need && known.includes(need) && (!/^(weapon|boom)$/.test(t.sort) || /feast/.test(t.kind)) && !/thrower|ball$|wild/.test(item.name) && fits(need, lives ? all.filter((k) => /^(warm|hot|food|smell|throat)$/.test(k)) : all);
      if (lives && angry || r === 'f' && !tame && !brave) return { way: 'fears', forced: r !== 'f' }; if (need) return way('likes', need); if (r === '-' && (p === 'field' || p === 'sky') && has('big', 'many') && /^(animal|monster|vehicle|machine|weapon|tool)$/.test(t.sort)) return way('fears'); if (!item.reason) return way(r === '-' ? 'none' : 'nice');
    } else { if (need) return way('likes', need); if (SCARY.test(words)) return way('fears'); }
    // otherwise the model is asked: one question about just these two needs
    const both = this.state.needs, f = await this.model.fill('helps', `The needs: ${both.map((n) => FOR[n]).join(' and ')}\nThe present: ${item.label}${item.reason ? ` ${item.reason}` : ''}`, FORMS.helps(both.map((n) => FOR[n]!))); step.form = { ...step.form, ...f };
    const for_ = both.find((n) => FOR[n] === f.helps); return !for_ ? way('none') : this.open().includes(for_) ? way('likes', for_) : way('nice');
  }

  private async *happens(item: Item, step: Step, paid: boolean): AsyncGenerator<Event> {
    const s = this.state, p = s.place; item.tried.push(p); const story = (async () => {
      const m = await this.meaning(item, step), it = m.by ?? item, told = `${aThing(it)}${it.reason ? `, ${it.reason.replace(/[.!?]+$/, '')}` : ''}`, kinds = it.kind.split('+'), prey = m.need === 'hungry' && p === 'field' && (it.sort === 'person' || /^(animal|monster)$/.test(it.sort) && !kinds.includes('food')), pair = !m.forced && (isWho(p) || m.way !== 'none') ? this.pair(it, m.need) : undefined; step.way = m.way; if (m.need) step.need = m.need; const all = { ...m, it, pair, prey, telling: undefined };
      if (pair || prey || m.need === 'nose' || (isWho(p) ? m.way === 'fears' : m.way !== 'none')) return all; if (!isWho(p)) return { ...all, telling: this.begins('work', `The thing: ${told}\nWhat is asked for: ${SILLY[p]}`, 40) };
      const who = SOMEBODY[p], mood = m.way === 'likes' ? 'It loves it.' : m.way === 'nice' ? 'It likes it, but it does not help it.' : 'It does not care about it.';
      return { ...all, telling: who.voice === 'story' ? this.begins('tell', `The somebody: ${who.is}\nThe thing: ${told}\nThe mood: ${mood}`, 40) : this.begins('says', `Your character: ${who.is}. You are ${this.needsInWords()}.\n\nThe guest gives you ${told}.`, 40) };
    })(); story.catch(() => {});
    yield { type: 'say', who: 'story', text: !paid ? this.line('from_bag', item) : item.does ? `${capital(called(item))} ${item.does}.` : this.line('there', item) };
    if (paid && item.alsoLabel) yield* this.say('and_also', 'story', item); const { way, need, telling, pair, prey, it } = await story; if (way !== 'none' && way !== 'nice') { yield { type: 'mood', mood: way === 'fears' ? 'fears' : 'likes' }; yield { type: 'cat', mood: way === 'fears' ? 'shocked' : 'pleased' }; }
    if (pair) { step.told = pair.text; yield { type: 'say', who: pair.who, text: pair.text }; }
    else if (telling) { const v = isWho(p) ? SOMEBODY[p].voice : 'story'; step.told = yield* this.write(v, telling, { spoils: v !== 'story' ? /company/.test(it.kind) ? /\b(he|she) says\b|\breader\b|\bplayer\b|\b(eat|eats|ate|cook|kill|taste)\b/i : /\b(he|she) says\b|\breader\b|\bplayer\b/i : /company/.test(it.kind) && isWho(p) ? /\b(eats?|bites?|swallows?|chews?|picks up|holds up|kills?|throws?|home|runs (away|off)|escapes?|leaves?|flees?|hides?|disappears?|scared|afraid|attacks?)\b/i : SPOILS, ...(isWho(p) && { instead: need === 'hungry' ? `${p}_eats` : `${p}_told` }), item: it }); }
    else if (need === 'nose') yield* this.say('tunnel_smells', 'ghost', it);
    else if (!prey) yield* this.say(isWho(p) ? `${p}_scared` : this.has(`${p}_${way}_how`) ? `${p}_${way}_how` : 'works', 'story', it);
    if (isWho(p) && way === 'likes' && need) { yield* this.helped(p, need, item, prey ? 'prey' : need); return; }
    const heart = isWho(p) && paid && !s.hurt && speaks(spell(step.line)) ? this.kindly(spell(step.line)) : undefined; if (isWho(p) && heart && (way === 'nice' || way === 'none')) { s.free = true; step.need = heart; yield { type: 'mood', mood: 'likes' }; yield* this.helped(p, heart, undefined, heart, true); return; } // "I'll stay for a while, two cups of tea please"
    if (way === 'nice' || way === 'none') { yield* this.say(way === 'nice' ? 'nice_but' : `${p}_still`, 'story', item); yield* this.miss(paid); return; } // whatever the model has written: this is how it stands now
    item.used = true; s.ways.push({ place: p, emoji: item.emoji, label: item.label, way }); yield { type: 'solved', place: p, way, item }; yield* this.on(p, way, item);
  }
  /** One of the two needs is met, by a thing or by kind words. `line`: which written line tells it. */
  private *helped(p: Who, need: string, item?: Item, line = need, paid = false): Generator<Event> {
    const s = this.state; s.met.push(need); s.misses = 0; if (item) { item.used = true; s.ways.push({ place: p, emoji: item.emoji, label: item.label, way: 'likes' }); yield { type: 'solved', place: p, way: 'likes', item }; }
    yield* this.say(`${p}_${item ? 'met' : 'said'}_${line}`, 'story', item); if (!item) yield* this.say(paid ? 'words_paid' : s.used.words_first?.length ? 'words_count' : 'words_first', 'cat');
    if (!this.open().length) { const here = s.ways.filter((w) => w.place === p).at(-1); yield* this.on(p, 'likes', item ?? s.items.find((i) => i.used && i.label === here?.label)); return; }
    yield { type: 'mood', mood: 'waits' }; const empty = s.left <= 0 && !this.bag().length; if (empty && !this.hope()) { yield* this.gone(); return; }
    const next = this.open()[0]!; if (s.told.includes(next)) yield* this.say('but_still', 'story'); else yield* this.tells(p, next); yield* this.say(empty ? 'last_words' : s.left <= 0 ? 'empty' : 'half_ask', 'cat'); if (s.left === 1 && item) yield* this.say('last_strip', 'cat'); yield { type: 'bag' };
  }
  private *miss(paid: boolean): Generator<Event> {
    const s = this.state; s.misses++; const bag = this.bag(); yield { type: 'cat', mood: s.misses > 2 ? 'annoyed' : 'bored' };
    if (s.left <= 0) { if (bag.length) { yield* this.say('empty', 'cat'); yield { type: 'bag' }; } else yield* this.gone(); return; }
    if (paid && s.ordered.length === 1) yield* this.say('first_miss', 'cat'); else if (s.misses === 2 || s.misses === 4) yield* this.hint(); else if (!paid) yield* this.say('miss_free', 'cat'); else if (s.left > 1) yield* this.say('miss', 'cat'); if (paid && s.left === 1) yield* this.say('last_strip', 'cat'); yield { type: 'bag' };
  }
  /** Where the evening goes on. */
  private *on(p: Place, way: Way, item?: Item): Generator<Event> {
    const s = this.state, last = s.left <= 0 && !s.items.some((i) => !i.used);
    if (p === 'inn') { yield* this.say(`inn_${way}`, 'story'); yield* this.next(way === 'over' ? 'field' : way === 'under' ? 'tunnel' : way === 'air' ? 'sky' : 'foot', last); return; }
    if (p === 'field' || p === 'tunnel' || p === 'sky') { yield* this.say(`${p}_${way}`, 'story'); const more = last && way === 'likes' && s.free; if (more) { s.left = 1; yield { type: 'strip', left: 1, found: true }; yield* this.say('one_more', 'cat'); } yield* this.next(way === 'likes' ? 'belfry' : 'foot', last && !more); return; }
    if (p === 'foot') { yield* this.say(`foot_${way}`, 'story'); yield* this.next('belfry', last); return; }
    if (p === 'belfry') { if (way === 'likes') { yield* this.say('belfry_likes', 'story'); yield* this.finish(s.items.every((i) => i.used && i.tried.length === 1) ? 'win_perfect' : 'win_kind', item); return; } yield* this.say(item && item.moves !== 'stays' ? 'belfry_fears' : 'belfry_fears_thing', 'story', item); yield { type: 'mood', mood: 'gone' }; yield* this.next('bell', last); return; }
    yield* this.finish(item?.sort === 'boom' ? 'win_boom' : 'win_rough', item);
  }
  private *next(to: Place, last: boolean): Generator<Event> { yield* this.arrive(to); if (last) { yield* this.say('all_gone', 'cat'); yield* this.finish(`lose_${to}`); } else if (this.state.left <= 0) yield* this.say('empty', 'cat'); }
  private *finish(id: string, item?: Item): Generator<Event> {
    const s = this.state, won = id.startsWith('win'), friend = won ? s.ways.filter((w) => w.place === 'field' || w.place === 'tunnel' || w.place === 'sky' || w.way === 'door').at(-1) : undefined, more = friend && `after_${friend.way === 'door' ? 'door' : `${friend.place}_${friend.way}`}`; s.over = true;
    yield { type: 'end', ending: { id, won, title: this.line(`${id}_title`, item), text: `${this.line(id, item)}${more && this.has(more) ? ` ${this.line(more)}` : ''}` } };
  }
}
