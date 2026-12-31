// What the player orders: finds the thing in the list, with number, adjectives and typos. The list (data/) was written by hand; it knows how everybody reacts.
import { CALLED, CLAUSE, handed, isSentence, NO_THING, OFFER, speaks } from './speech';
export type Sort = 'animal' | 'person' | 'monster' | 'food' | 'drink' | 'plant' | 'vehicle' | 'tool' | 'weapon' | 'boom' | 'instrument' | 'toy' | 'clothing' | 'furniture' | 'building' | 'nature' | 'light' | 'paper' | 'treasure' | 'machine' | 'feeling' | 'other';
export type Moves = 'walks' | 'hops' | 'flies' | 'floats' | 'crawls' | 'rolls' | 'swims' | 'stays';
export type Reaction = 'l' | 'f' | '-';
/** `does`, `many`: what it does on its own, for one and for several. `kind`: what kind of present it is. */
export type Thing = { emoji: string; badge: string; names: string[]; sort: Sort; size: number; moves: Moves; out: 'over' | 'under' | 'air' | 'door' | '-'; in: 'up' | 'through' | '-'; bell: 'y' | '-'; wolf: Reaction; ghost: Reaction; wind: Reaction; year: Reaction; does: string; many: string; kind: string };
/** How it looks and what that changes. */
export type Trait = 'big' | 'small' | 'many' | 'flying' | 'hot' | 'cold' | 'gold' | 'ghostly' | 'angry' | 'loud' | 'sleepy' | 'happy' | 'sad' | 'magic' | 'electric' | 'old' | 'dancing' | 'rainbow' | 'pink' | 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'black' | 'white' | 'brown' | 'grey';
/** `also`: another thing that belongs to it ("a cat with a hat"). `reason`: what the player wrote besides ("so he can sleep"). */
export type Found = { thing: Thing; emoji: string; label: string; name: string; count: number; plural: boolean; traits: Trait[]; badge: string; reason: string; also: string; alsoLabel: string };

export const plain = (emoji: string) => emoji.replace(/[\uFE0F\u{1F3FB}-\u{1F3FF}]/gu, '');
const F = ['emoji', 'names', 'sort', 'size', 'moves', 'out', 'in', 'bell', 'wolf', 'ghost', 'wind', 'year', 'does', 'many', 'kind'] as const;
export const parse = (text: string): Thing[] => text.split('\n').filter((l) => l.trim()).map((l) => { const p = l.split('|'), r = Object.fromEntries(F.map((k, i) => [k, p[i]])) as Record<string, string>, [emoji, badge = ''] = r.emoji!.split('+'); return { ...r, emoji, badge, names: r.names!.split(','), size: Number(r.size) } as unknown as Thing; }); // "🎈+🧺" is a balloon with a basket: a hot air balloon has no emoji of its own

// ---------------------------------------------------------------- words
const ODD: Record<string, string> = Object.assign(Object.create(null), { mice: 'mouse', geese: 'goose', feet: 'foot', teeth: 'tooth', children: 'child', people: 'person', men: 'man', women: 'woman', wolves: 'wolf', knives: 'knife', leaves: 'leaf', loaves: 'loaf', thieves: 'thief', elves: 'elf', dwarves: 'dwarf', oxen: 'ox', dice: 'die', pence: 'penny', cacti: 'cactus', octopi: 'octopus', shelves: 'shelf', scarves: 'scarf', wives: 'wife', lives: 'life', halves: 'half' });
/** The word itself and its possible singular forms. */
const singular = (w: string): string[] => { const out = [w]; if (ODD[w]) out.push(ODD[w]!); if (/[^o]men$/.test(w) && w !== 'specimen') out.push(w.replace(/men$/, 'man')); if (/children$/.test(w)) out.push(w.replace(/ren$/, '')); if (/ies$/.test(w)) out.push(`${w.slice(0, -3)}y`); if (/(s|x|z|ch|sh|o)es$/.test(w)) out.push(w.slice(0, -2)); if (/[^s]s$/.test(w)) out.push(w.slice(0, -1)); return out; };
/** Always several, even without a singular in the list. */
const PAIRS = /^(scissors|shears|glasses|sunglasses|goggles|binoculars|trousers|jeans|pants|shorts|sweatpants|leggings|underpants|briefs|panties|pyjamas|pajamas|headphones|earphones|earbuds|airpods|stairs|stilts|tongs|pliers|drumsticks|fries|cornflakes|chips|crisps|nachos|doritos|pringles|clothes|leftovers|avengers|simpsons|police|cattle|people|dentures|cymbals|maracas|castanets|bongos|bagpipes|skis|rollerblades|crocs|wellies|heels|muscles|parents|grandparents|relatives|twins|triplets|hooligans|carolers|snowshoes|crampons|ear plugs|earplugs|handcuffs|shackles|stocks|pots and pans|long johns|pallbearers|christmas elves|santas elves|moomins|tentacles|raisins|noodles|lentils|peas|baked beans)$/;
const SAME = /^(sheep|fish|deer|moose|bison|salmon|tuna|trout|squid|shrimp|cattle|police|reindeer|swine|series|spacecraft|aircraft)$/;
const NUMBERS: Record<string, number> = Object.assign(Object.create(null), { one: 1, two: 2, both: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, dozen: 12, twenty: 20, thirty: 30, fifty: 50, hundred: 100, hundreds: 200, thousand: 1000, thousands: 2000, million: 1e6, millions: 1e6, billion: 1e9, several: 4, many: 20, loads: 20, lots: 20, army: 50, herd: 12, flock: 12, swarm: 40, pack: 6, bunch: 6, pile: 10, mountain: 40, truckload: 40, group: 6, pair: 2, couple: 2, few: 3 });
const UNITS = /^(m|meters?|metres?|foot|feet|ft|inch|inches|years?|yrs?|months?|days?|hours?|minutes?|seconds?|pieces?|stars?|courses?|euros?|dollars?|bucks|kg|kilos?|pounds?|lbs?|cm|mm|km|miles?|tons?|tonnes?|percent|watts?|volts?|hp|megapixels?|players?|stor(y|ey|ies|eys)|seaters?|legged|headed|eyed|liters?|litres?|gallons?|degrees?|inches|level|levels|th|st|nd|rd|x)$/;
const TRAITS: [RegExp, Trait][] = [[/^(giant|huge|big|bigger|biggest|large|larger|largest|enormous|gigantic|massive|colossal|mega|x+l|humongous|oversized|monster|fat|heavy|strong|super|ultra|legendary)$/, 'big'], [/^(tiny|small|smaller|smallest|little|mini|miniature|micro|wee|cute|baby)$/, 'small'], [/^(flying|winged|jet|airborne|floating)$/, 'flying'], [/^(burning|flaming|fiery|hot|boiling|steaming|molten|glowing|blazing|heated|warm|spicy|fire|lava)$/, 'hot'], [/^(frozen|icy|cold|ice|snowy|freezing)$/, 'cold'], [/^(golden|gold|gilded)$/, 'gold'], [/^(ghostly|invisible|transparent|see-through|haunted|ghost)$/, 'ghostly'], [/^(angry|evil|mad|furious|dangerous|scary|killer|aggressive|rabid|creepy)$/, 'angry'], [/^(loud|noisy|screaming|singing|musical|shouting)$/, 'loud'], [/^(sleepy|sleeping|tired|lazy|drunk)$/, 'sleepy'], [/^(happy|friendly|nice|kind|funny|smiling|laughing|sweet|polite)$/, 'happy'], [/^(sad|crying|lonely|depressed|broken)$/, 'sad'], [/^(magic|magical|enchanted|cursed)$/, 'magic'], [/^(electric|electrical|robot|robotic|cyber|digital)$/, 'electric'], [/^(old|ancient|rusty|dusty|antique|vintage)$/, 'old'], [/^(dancing|jumping|bouncing)$/, 'dancing'], [/^(rainbow|colou?rful|multicolou?red)$/, 'rainbow'],
  [/^(pink)$/, 'pink'], [/^(red)$/, 'red'], [/^(orange)$/, 'orange'], [/^(yellow)$/, 'yellow'], [/^(green)$/, 'green'], [/^(blue)$/, 'blue'], [/^(purple|violet)$/, 'purple'], [/^(black|dark)$/, 'black'], [/^(white)$/, 'white'], [/^(brown)$/, 'brown'], [/^(gr[ea]y|silver)$/, 'grey']];
export const traitOf = (w: string) => TRAITS.find(([r]) => r.test(w))?.[1];
const ARTICLES = /^(a|an|the|some|any|this|that|these|those|him|her|them|me|us|it|of|to|another|other|more|for)$/;
const SMALL = /^(a|an|the|my|your|our|his|her|their|some|any|this|that|these|those|of|really|very|super|extremely|quite|so|with|and|or|more|other|another|new|good|best|real|actual|whole|entire|own|perfect|proper|normal|simple|single|lovely|beautiful|delicious|fresh|tasty|big|nice|just|only|right|also|even|too|please|now|maybe|again|here|there|him|me|us|them|it|to|ever|possible|alive|available|tonight|today|else|instead|already|still|yet|mate|pal|bro|dude|buddy)$/;
const CONTAINERS = /^(cup|mug|glass|bottle|box|bag|bowl|plate|bucket|piece|slice|pair|pile|lot|lots|can|tin|jar|barrel|pack|packet|bunch|kilo|ton|tons|load|loads|army|herd|flock|swarm|group|bit|bar|loaf|pot|basket|sack|crate|truckload|mountain|couple|dozen|hundreds|thousands|millions|kind|sort|type|gallon|liter|litre|spoonful|tray|stack|heap|set|collection|series|pan|wreath|crown|chain)$/;
/** After these words the thing itself is over. */
const ENDS = /^(with|on|in|wearing|riding|holding|carrying|from|and|under|inside|without|named|called|like|plus|or|about|for|to|next|made|when|behind|above|over|at|by|out|around|between|near|against|that|which|who|while|as|so|because|but|until|if|where|whose|born|is|are|was|has|he|she|it|they|we|i|you)$/;
const CARRIES = /^(with|on|in|wearing|riding|holding|carrying|under|inside|and|plus)$/;

// ---------------------------------------------------------------- what people write around an order
const CALLS = /^\W*(?:(?:hey|hello|hi|hiya|dear|oh|ok(?:ay)?|please|yo)\s+)?(?:cat|kitty|doll|mira|dolly)\s*[,:!.]\s*|^\W*(?:hey|hello|hi|hiya|dear|yo)(?:\s+(?:cat|kitty|doll|mira|dolly|there|you))?\b[\s,:!.]*/i;
const FILL = /^\W*(?:ok(?:ay)?|so|then|well|hm+|um+|uh+|yes|yeah|yep|sure|now|and|but|oh|ah|please|pls|plz|maybe|perhaps|just|alright|right|actually|finally|again|next|i think|i guess|fine|good)\b[\s,:.!…-]*/i;
const ASK = /^\W*(?:can|could|may|might|would|will)\s+(?:i|we|you|he|she|it|they)\s+(?:please\s+|maybe\s+)?(?:please\s+)?(?:have|get|order|make|give|bring|use|take|try|borrow|send|call|build|show|find|buy|conjure|summon|deliver|ask for)\b(?:\s+(?:me|us|him|her|it|them))?(?:\s+please)?\s*/i;
const WANT = /^\W*(?:(?:i|we)(?:'d|’d|d|\s+would)\s+(?:really\s+|just\s+)*(?:love|like)|(?:i|we)\s+(?:would|really|will|do|just|now)*\s*(?:want|need|wish for|wish|take|choose|say|use|order|get|call|summon|conjure|write|send|bring|give|try|pick|buy|would have|will have)(?!\s+(?:not|you)\b)|(?:i|we)(?:'ll|’ll|ll)\s+(?:take|have|try|use|order|get|send|give|go with))\b(?:\s+to\s+(?:order|have|get|use|give|see|buy|take|try|bring|summon|conjure|make|build|call|show|send|play|offer)\b)?(?:\s+(?:me|us|him|her|it|them)\b)?\s*/i;
/** "The wolf needs a blanket" orders a blanket. */
const NEEDS_IT = /^\W*(?:(?:i think|i guess|maybe|perhaps)\s+)?(?:he|she|it|they|you|the (?:wolf|ghost|wind|north wind|old year|old man|year))\s+(?:really\s+|just\s+|probably\s+|surely\s+)*(?:needs?|wants?|could use|deserves?|should (?:have|get)|would (?:like|love)|might (?:like|want|need))\s+(?=(?:a|an|some|the|my|new|\d+)\s)/i;
const GIVE = /^\W*(?:give|get|bring|make|summon|conjure|order|send|show|use|try|take|throw|put|build|call|buy|find|deliver|offer|feed|tell|read|play|sing|serve|cook|bake|pour|hand|pass|lend|draw|knit|light|add|drop|wrap|cover)\s+(?:(?:me|us|him|her|it|them|the (?:wolf|ghost|wind|north wind|old year|old man|cat|doll|year))\s+)?(?:with\s+)?/i;
const HOW = /^\W*(?:how about|what about|let[’']?s\s+(?:have|try|get|use|order|take|make|build|go with|call|play|give (?:him|it|her))|let there be|there (?:is|should be)|here(?: is|[’']s)|something like|what if (?:i|we) (?:order|use|had|have|take|try|give (?:him|it|her))|my (?:next )?order(?: is)?|one order of|it[’']s)\s*:?\s*/i;
/** "I am Hans, a retired train driver." */
const ABOUT_ME = /\b(?:i am|i['’]m|my name is)\s+(?!(?:cold|hungry|tired|sad|sure|here|ready|late|afraid|so|very|not|too|bored)\b)[\p{L}' -]{2,24},\s+(?:a|an|the)\s[^,;.!?]*/giu;
const END = /(?:[\s,]+(?:please|pls|plz|thx|thanks|thank you|lol|haha|for me|then|instead|right now)|,\s*(?:cat|kitty|doll|mira))+$/i;
const REASON = /\s*(?:,\s*|\s)(so (?:that )?(?:he|she|it|they|we|i|you|the|hes|shes|its|theyre|im|youre|nobody|everybody)\b.*|(?:that|which|who) \w+\b.*|(?:he|she|it|they|we|i|you) (?:can|could|will|would|must|should|may|has|have|likes?|needs?|wants?|loves?)\b.*|(?:to|in order to) (?:eat|melt|dig|fly|scare|feed|calm|warm|open|break|climb|hit|ring|make|get|cut|burn|play|distract|carry|bring|give|help|blow|push|pull|kill|fight|cheer|entertain|clear|shovel|smash|wake|sleep|throw|use|keep|show|remember|take|let|reach|impress|bribe|shoot|tickle|cuddle|hug|drink|sing|dance|build|remove|hide|sneak)\b.*|because\b.*|for (?:the|him|her|it|them|me|us|you|a|my|his)\b.*|(?:against|at) the\b.*)$/i;

const near = (a: string, b: string, most: number) => { // Damerau-Levenshtein, stops early
  if (Math.abs(a.length - b.length) > most) return false; let p2: number[] = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; let low = i; for (let j = 1; j <= b.length; j++) { const same = a[i - 1] === b[j - 1] ? 0 : 1; let v = Math.min(p[j]! + 1, c[j - 1]! + 1, p[j - 1]! + same); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2]! + 1); c.push(v); low = Math.min(low, v); } if (low > most) return false; p2 = p; p = c; }
  return p[b.length]! <= most;
};
export const key = (t: string) => t.toLowerCase().replace(/[’`]/g, "'").replace(/'s\b/g, 's').replace(/[^a-z0-9äöüßéèêçñåæø' -]+/g, ' ').replace(/'/g, '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
/** The words of a line as they are looked up, and where each of them stands. */
const spread = (line: string) => { const words: string[] = [], at: [number, number][] = []; for (const m of line.matchAll(/[\p{L}\p{N}](?:[\p{L}\p{N}'’`.]*[\p{L}\p{N}])?(?:['’`]s\b)?/gu)) for (const w of key(m[0]).split(' ')) if (w) { words.push(w); at.push([m.index, m.index + m[0].length]); } return { words, at }; };
const EMOJI = /\p{Extended_Pictographic}[\uFE0F\u{1F3FB}-\u{1F3FF}]*(\u200D\p{Extended_Pictographic}[\uFE0F\u{1F3FB}-\u{1F3FF}]*)*/gu;
export const emojisIn = (t: string) => [...t.matchAll(EMOJI)].map((m) => m[0]);

type Hit = { thing: Thing; name: string; from: number; to: number };
export class Things {
  private readonly names = new Map<string, Thing>(); private readonly emojis = new Map<string, Thing>(); private readonly vocabulary = new Set<string>(); private readonly english: Set<string>; private longest = 1;
  /** `alias`: emojis without a line of their own ("🐶=dog"). `english`: words that are no typos. */
  constructor(readonly all: Thing[], alias = '', english = '') {
    for (const t of all) { if (!t.badge) this.emojis.set(plain(t.emoji), t); for (const n of t.names) { const k = key(n); if (!this.names.has(k)) this.names.set(k, t); this.longest = Math.max(this.longest, k.split(' ').length); } }
    for (const l of alias.split('\n')) { const [e, n] = l.split('='), t = n && this.names.get(key(n)); if (e && t && !this.emojis.has(plain(e))) this.emojis.set(plain(e), t); }
    for (const n of this.names.keys()) for (const w of n.split(' ')) this.vocabulary.add(w); this.english = new Set(english.split(/\s+/));
  }
  /** Does anybody know this word? */
  knows(word: string) { return SMALL.test(word) || !!NUMBERS[word] || !!traitOf(word) || singular(word).some((w) => this.vocabulary.has(w) || this.english.has(w)) || ['ing', 'ed', 'er', 'est', 'ly', 'es', 's'].some((e) => word.endsWith(e) && this.english.has(word.slice(0, -e.length))); }
  byEmoji(emoji: string) { return this.emojis.get(plain(emoji)); }
  byName(name: string) { return this.names.get(key(name)); }
  /** Is the whole line one name of the list? */
  exact(line: string) { return this.named(line)?.thing; }
  /** The same with the place where the name begins: an article does not belong to it. */
  private named(line: string) { const w = key(line).split(' '); if (!w[0]) return undefined; const all = this.look(w); if (all) return { thing: all, from: 0 }; const less = w.length > 1 && /^(a|an|the|some|any|my|our|your)$/.test(w[0]) ? this.look(w.slice(1)) : undefined; return less && { thing: less, from: 1 }; }
  /** A name of one or more words, also in the plural, also written apart or together ("fire crackers"). */
  private look(words: string[]): Thing | undefined { const last = words.at(-1)!, front = words.slice(0, -1), join = words.length > 1 && !words.some((w) => SMALL.test(w)); for (const s of singular(last)) { const t = this.names.get([...front, s].join(' ')) ?? (join ? this.names.get([...front, s].join('')) : undefined); if (t) return t; } return undefined; }
  /** The word that was probably meant: "ballon" is a balloon, "retreiver" a retriever. Words that exist are never changed. */
  private meant(word: string): string { if (word.length < 5 || /\d/.test(word) || SMALL.test(word) || NUMBERS[word] || traitOf(word) || singular(word).some((w) => this.vocabulary.has(w) || this.english.has(w)) || ['ing', 'ed', 'er', 'est', 'ly', 'es', 's'].some((e) => word.endsWith(e) && this.english.has(word.slice(0, -e.length)))) return word; let second = ''; for (const n of this.vocabulary) { if (n[0] !== word[0] || n.length < 4) continue; if (near(word, n, 1) && (word.length > 5 || word.length !== n.length || [...word].sort().join('') === [...n].sort().join(''))) return n; if (!second && word.length >= 7 && n[1] === word[1] && near(word, n, 2)) second = n; } return second || word; }
  private severalOf(name: string, thing: Thing): boolean { const w = name.split(' '), last = w.at(-1)!, front = w.slice(0, -1); if (PAIRS.test(last) || PAIRS.test(name)) return true; if (/[^o]men$/.test(last) && !/^(ramen|specimen|omen)$/.test(last)) return true; if (/^men\b/.test(name)) return true; const i = w.findIndex((x) => /^(of|with|in|and|for)$/.test(x)); if (i > 0) return this.severalOf(w.slice(0, i).join(' '), thing) && w[i - 1] !== 'glasses'; return singular(last).slice(1).some((s) => thing.names.some((n) => key(n) === [...front, s].join(' ')) || ODD[last] === s); }

  /** Is it only a thing, perhaps with an adjective? "baby dragon" */
  private whole(t: string): boolean { if (this.exact(t)) return true; const n = t.split(' ').length, f = n > 1 && n < 5 ? this.find(t, false) : undefined; return !!f && key(t).endsWith(key(f.name)) && key(t).slice(0, -key(f.name).length).split(' ').every((w) => !w || !!traitOf(w) || !!NUMBERS[w] || /^\d+$/.test(w)); }
  /** The order without the words around it: "can I please have a trebuchet" becomes "a trebuchet". */
  strip(line: string): { core: string; asked: boolean } {
    let t = line.replace(/\s+/g, ' ').trim(), asked = false; for (let i = 0; i < 8 && !this.exact(t); i++) { const before = t; for (const r of [CALLS, HOW, ASK, WANT, NEEDS_IT, GIVE, FILL]) { const m = r.exec(t); if (!m || !m[0]) continue; const rest = t.slice(m[0].length).replace(/^[\s,.!:;]+/, ''); if (!rest) continue; t = rest; if (r !== CALLS && r !== FILL) asked = true; break; } if (t === before) break; }
    const end = t.replace(/[\s.!…]+$/, '').replace(END, ''); return { core: (this.exact(t) ? t : end || t).trim(), asked };
  }
  /** What is ordered in a line that may also talk: "OK, a shovel", "the wolf is hungry, a steak please", "budge up, I've got us a bench". `sure`: clearly an order, even if the list does not know the thing. `not`: names that mean somebody who is there already. */
  orders(line: string, not: (name: string) => boolean = () => false): { found?: Found; text: string; sure: boolean } | undefined {
    const given = handed(line); if (given) { const f = this.find(given); if (!f || !not(f.name)) return { found: f, text: this.strip(given).core, sure: true }; }
    const offer = OFFER.exec(line)?.[1]; if (offer) { const f = this.find(offer); if (f && !not(f.name) && f.thing.sort !== 'feeling') return { found: f, text: this.strip(offer).core, sure: true }; }
    if (/\b(so|very|really|i['’]m) sorry\b|^\W*(now|today|nowadays|these days|tonight)[, ]+(we|people|there|everybody|you)\b/i.test(line)) return undefined;
    const bits = line.replace(ABOUT_ME, ' ').split(/[,;.!?]+\s+/), talks = speaks(line), alone = bits.length > 1 && (CALLED.test(bits[0]!) || /^[^,;.!?]*\?+\s+\S/.test(line)); // "poor old man, give him a chicken", "the king? sit down"
    const question = /\?\W*$/.test(line) && bits.length > 1 && /^\W*(how|what|who|where|when|why|which|are|is|do|does|did|have|has|was|were|can|could)\b/i.test(bits.at(-1)!); // whoever asks at the end has not ordered in passing
    for (const [i, p] of [...(alone ? [] : [line.replace(ABOUT_ME, ' ')]), ...bits.slice(1).reverse()].entries()) {
      const later = alone || i > 0; if (CALLED.test(p) || later && /^\W*there\b/i.test(p)) continue;
      const bare = p.replace(/\?+\s*$/, ''), strip = this.strip(bare), { core } = strip, named = this.exact(core), head = core.replace(/^all you can \w+/i, 'x').split(/[,;]|\s(?=(?:that|which|who|so|because|for|with|where)\b)/)[0]!;
      // "t-shirt I love 2026" and "clock that is fast" begin with the thing, "the sea is big" and "we have trains" are sentences, "it's really high" orders nothing
      const count = /^(a|an|some|one|two|three|four|five|six|seven|eight|nine|ten|all you can \w+|(?!(?:19|20)\d\d\b)\d+)\s(?!(?:bit|lot)\b(?! of)|little\b(?=\s*[,.;!?]|\W*$| (?:longer|more|later|earlier|too|cold|sad|tired)\b))/i.test(core), article = count || !later && /^(the|my)\s/i.test(core), asked = strip.asked && (count || !/^\W*(\w+\s+)?it['’]s\b/i.test(bare)), lead = core.split(/[,;]|\s(?=(?:i|you|we|they|he|she|it|that|which|who|so|because|for|with|to|where)\b)/i)[0]!, first = !CALLED.test(lead) && !/^(happy new year|merry christmas)/i.test(lead) && this.whole(lead) && !(bits.length > 1 && /\?\W*$/.test(line) && lead !== core);
      if (!named && (isSentence(head) || !asked && !article && !first && CLAUSE.test(head)) || later && talks && !asked && /^the\s/i.test(core)) continue;
      const kept = bare.split(/[,;]\s+/).filter((x, k) => !k || !CLAUSE.test(x) || this.strip(x).asked).join(', '), f = this.find(kept), sure = !NO_THING.test(core) && (count && !(talks && /^\d/.test(core)) || asked) && !/^(no|nothing|nobody|well|better|soon|to|not|you|your|him|her|it|be|about|up|out|down|off|away|with|in|on|at|for|me|us|them|that|this|there|if|when|how|what|why)\b/i.test(core); if (f && !count && not(f.name)) continue;
      // "the wolf is hungry, steak": a thing at the end, without an article
      const loose = !asked && !named && !first && !article; if (question && later && !asked) continue; if (loose && !(f && later && talks && !speaks(bare) && core.split(' ').length < 9 && !/^(smell|look|see|hear|think|feel|touch|taste|watch|wait|and|but|no|not)\b/i.test(bare))) continue;
      if (f) { if (!sure && later && talks && (/^(feeling|person|other|nature|paper)$/.test(f.thing.sort) || /times?|years?/.test(f.name))) continue; const whole = kept !== bare ? this.find(bare) : f; return { found: whole?.thing === f.thing ? whole : f, text: core, sure: sure || article || first && lead !== core && f.thing.sort !== 'feeling' }; }
      if (sure) return { text: core, sure };
    }
    return undefined;
  }

  /** The thing in a line, or nothing if the list does not know it. */
  find(line: string, loose = true): Found | undefined {
    const typed = emojisIn(line), text = line.replace(EMOJI, ' ').replace(/[\uFE0F\u200D]/g, '').trim();
    if (!/[a-z]/i.test(text)) { const thing = typed[0] ? this.byEmoji(typed[0]) : undefined, n = Math.min(typed.filter((e) => plain(e) === plain(typed[0]!)).length, 7), other = typed.find((e) => plain(e) !== plain(typed[0]!)), also = other ? this.byEmoji(other) : undefined; return thing && { thing, emoji: typed[0]!, label: n > 1 ? `${n} ${this.manyName(thing.names[0]!)}` : thing.names[0]!, name: thing.names[0]!, count: n, plural: n > 1, traits: [], badge: thing.badge || (other ?? ''), reason: '', also: also && also !== thing ? also.names[0]! : '', alsoLabel: '' }; }
    const { core } = this.strip(text), whole = this.named(core); if (whole) { const t = spread(core); return this.pack({ thing: whole.thing, name: t.words.slice(whole.from).join(' '), from: whole.from, to: t.words.length }, t.words, core, t.at, t.words.length, undefined, '', ''); }
    if (/^(can|may|will|might)\s+(i|we|you|he|she|it|they)\b/i.test(core)) return undefined; // "can we fly" is no tin can
    const reason = REASON.exec(core)?.[1] ?? '', phrase = (reason ? core.slice(0, core.length - reason.length) : core).replace(/[\s,;.!?…]+$/, '').trim();
    const parts = phrase.split(/[,;:.!?]\s+|\s[-–(]\s?/).filter((p) => p.trim()); if (parts.length > 1) for (const [i, p] of parts.entries()) { if (key(p).split(' ').every((w) => SMALL.test(w) || traitOf(w))) continue; const f = this.find(p, loose); if (!f) continue; const rest = parts.slice(i + 1).join(', '), g = !f.also && rest && !CLAUSE.test(rest) ? this.find(rest, false) : undefined; return g && g.thing !== f.thing ? { ...f, reason: f.reason || reason, also: g.thing.names[0]!, alsoLabel: rest } : { ...f, reason: f.reason || reason || rest }; }
    // the words as they are looked up, and as they were typed
    const { words, at } = spread(phrase); if (!words.length) return undefined;
    // "a truck full of meat" is meat, "a cup of tea" is tea, "a statue of me" is a statue
    const full = words.findIndex((w, i) => w === 'of' && words[i - 1] === 'full'), listed = (i: number) => { for (let a = Math.max(0, i - 3); a <= i; a++) for (let b = i + 1; b <= Math.min(words.length, i + 4); b++) if (this.look(words.slice(a, b)) && (a < i || b > i + 1)) return true; return false; };
    let start = 0, cut = words.findIndex((w, i) => i > 0 && ENDS.test(w) && !listed(i)); if (cut < 0) cut = words.length; const of = full > 0 ? full : words.findIndex((w, i) => w === 'of' && i > 0 && i < cut && !listed(i)); let holder: Thing | undefined, end = cut;
    if (of > 0 && of < cut) { const c = words[full > 0 ? of - 2 : of - 1] ?? ''; if (full > 0 || singular(c).some((x) => CONTAINERS.test(x))) { start = of + 1; holder = this.last(words.slice(0, full > 0 ? of - 1 : of))?.thing; } else end = of; }
    let head = words.slice(start, end), hit = this.last(head);
    // the last word says what it is: if it is unknown, it may be a typo ("hot air ballon"). Otherwise the model has to look at it: an "ikea catalogue" is no shop
    const open = (h: Hit | undefined) => head.slice(h?.to ?? 0).filter((w) => w.length > 2 && !/(ing|ly|ed)$/.test(w) && !SMALL.test(w) && !NUMBERS[w] && !traitOf(w) && !/^\d+$/.test(w)); let rest = open(hit);
    if (loose && rest.length) { const meant = head.map((w) => rest.includes(w) ? this.meant(w) : w); if (meant.some((w, i) => w !== head[i])) { head = meant; hit = this.last(head); rest = open(hit); } if (hit && rest.length) return undefined; }
    if (!hit) return undefined;
    const carried = cut < words.length && CARRIES.test(words[cut]!) ? this.last(words.slice(cut + 1)) : undefined, before = hit.from > 0 ? this.last(head.slice(0, hit.from).filter((w) => !NUMBERS[w] && !CONTAINERS.test(w))) : undefined;
    // "a blanket and a pot of soup": two things on one strip, only the first one is on the paper tag
    const both = !!carried && carried.thing !== hit.thing && /^(and|plus)$/.test(words[cut]!) && hit.to + start === cut, extra = carried && carried.thing !== hit.thing ? phrase.slice(at[cut + 1]?.[0] ?? phrase.length).trim() : '';
    const told = !both && cut < words.length && /^(with|from|made|without|named|called|about|in|on|wearing|riding|holding|carrying|under|inside|and|like)$/.test(words[cut]!) ? words.length : cut; return this.pack({ ...hit, from: hit.from + start, to: hit.to + start }, [...words.slice(0, start), ...head, ...words.slice(end)], phrase, at, told, carried?.thing ?? holder ?? (before && !traitOf(before.name) ? before.thing : undefined), reason, extra);
  }
  /** The last name in these words: in "robot dinosaur" the dinosaur. */
  private last(words: string[]): Hit | undefined {
    for (let end = words.length; end > 0; end--) for (let n = Math.min(this.longest, end); n > 0; n--) { const part = words.slice(end - n, end); if (n === 1 && (SMALL.test(part[0]!) || NUMBERS[part[0]!] && !this.names.has(part[0]!) || traitOf(part[0]!) && end < words.length)) continue; const thing = this.look(part); if (thing) return { thing, name: part.join(' '), from: end - n, to: end }; }
    return undefined;
  }
  private manyName(n: string) { return /(s|x|z|ch|sh)$/.test(n) ? `${n}es` : /[^aeiou]y$/.test(n) ? `${n.slice(0, -1)}ies` : SAME.test(n) ? n : Object.entries(ODD).find(([, one]) => one === n)?.[0] ?? `${n}s`; }
  /** `words`: all words of the phrase, `at`: where they stand in it, `end`: where the name on the paper tag ends. */
  private pack(hit: Hit, words: string[], phrase: string, at: [number, number][], end: number, other: Thing | undefined, reason: string, extra: string): Found {
    const { thing } = hit, inName = hit.name.split(' '); let from = hit.from; while (from > 0 && !ARTICLES.test(words[from - 1]!) || from > 1 && words[from - 1] === 'of') from--; // everything after the last article belongs to it: "a cup of", "big polite", "my old"
    const looks = [...words.slice(from, hit.from), ...inName.filter((_, i) => { const others = inName.filter((_, j) => j !== i).filter((w) => w !== 'of'); return others.length && this.look(others) === thing; })], traits = [...new Set(looks.map(traitOf).filter((x): x is Trait => !!x))], several = this.severalOf(hit.name, thing);
    let count = 1; looks.forEach((w, i) => { const n = /^\d+$/.test(w) ? Number(w) : NUMBERS[w]; const right = i === hit.from - from - 1 && !!n && n > 1 && w !== 'army'; /* "500 gyoza" */ if (!n || !several && !right && !SAME.test(inName.at(-1)!) && !/s$/.test(looks[i + 1] ?? '') || /^\d+$/.test(w) && (n >= 1900 && n <= 2100 || UNITS.test(looks[i + 1] ?? inName[0] ?? ''))) return; count = count > 1 && n >= 100 ? count * n : Math.max(count, n); }); if (count >= 10) traits.push('many');
    const cutOut = (to: number) => phrase.slice(at[from]?.[0] ?? 0, at[Math.min(to, at.length) - 1]?.[1]); let label = cutOut(Math.max(end, hit.to)); if (label.length > 40) { const c = words.findIndex((w, i) => i >= hit.to && ENDS.test(w)); label = cutOut(c > 0 ? c : hit.to); } if (label.length > 40) label = label.slice(0, 41).replace(/\s+\S*$/, ''); label = label.replace(/(\s+(and|with|of|a|an|on|in|the|my|for|to|very|wearing|holding|from))+$/i, '').replace(/^(a|an|the|some|any)\s+/i, '');
    const badge = thing.badge || (other && other !== thing ? (/[🔫🟥🎡]/u.test(other.emoji) && other.badge) || other.emoji : ''); return { thing, emoji: thing.emoji, label: label || hit.name, name: hit.name, count, plural: count > 1 || several, traits, badge: plain(badge) === plain(thing.emoji) ? '' : badge, reason, also: other && other !== thing ? other.names[0]! : '', alsoLabel: extra && !key(label).includes(key(extra)) ? extra : '' };
  }
}
