// What Bonsai is told in each of its roles, and the forms it fills in. The first two are read before the evening begins, the others while the player reads. Every sentence here was tested; small changes have large effects on a small model.
const one = (...values: string[]) => ({ type: 'string', enum: values });
const words = (minLength: number, maxLength: number) => ({ type: 'string', minLength, maxLength });
const form = (properties: Record<string, unknown>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });

export const ROLES = {
  /** Only asked when the list of things does not know the words. */
  order: `In a game a guest writes on a paper strip. If it names a thing or a living being, a magic doll makes it appear. Fill in the form.

"kind":
- thing: the guest names or orders something that can appear
- talk: the guest asks, greets, jokes, complains or gives an answer, and names nothing that should appear
"thing": what should appear, in one to five words, as the guest wrote it. Write "nothing" if nothing should appear.
"emoji": the one emoji that shows this thing best`,

  /** One sentence for the snow, a door or a bell when the thing does not help: there the thing itself does something. */
  work: `You continue a funny picture-book story with exactly one short sentence: present tense, simple words, something one can see. You and a cat want to get somewhere, and a thing appears. Write how the thing does what is asked for.`,

  /** What can an unknown thing do for a way out, a way in, or a bell? */
  can: `A game needs to know what a thing can do. Choose what fits best. Fill in the form.

"can":
- flies: it flies or lifts people into the air
- digs: it digs, drills or tunnels
- melts: it is hot or burns
- breaks: it is heavy, hard, strong or explodes
- climbs: it is tall, or one can climb with it
- drives: it moves people over the ground
- opens: it is a door, a key or a portal
- sounds: it is very loud
- nothing: none of this`,

  /** The player asks somebody something. */
  answer: `You play a character in a funny picture book. The guest asks you a question. Answer it in character with one short sentence that begins with "I" or "My", and invent a funny detail. Use simple words.`,

  /** The player tells somebody something. */
  voice: `You play a character in a funny picture book. The guest tells you something. React to it in character with one short sentence of your own, warm and a little funny, then ask the guest one short question about it. Use simple words.`,

  /** Somebody who can speak gets a thing. Asked for an opinion, Bonsai always says "I love it because …"; asked for a plan, it has ideas. */
  says: `You play a character in a funny picture book. A guest gives you a thing. Say in one short sentence what you will do with it now. Begin with "I will". Use simple words and be a little silly.`,

  /** One sentence that joins the thing with whoever is in the way. The mood is decided by the rules. */
  tell: `You continue a funny picture-book story with exactly one short sentence: present tense, simple words, something one can see. A thing appears in front of somebody. Write what this somebody does with the thing.`,

  /** Does a thing that is not in the list help somebody? */
  helps: `Somebody has two needs. A present arrives. Which need does the present help with? Fill in the form.

"helps": the need that fits the present best. Write "nothing" if the present has nothing to do with either need.`,
} as const;
export type Role = keyof typeof ROLES;

export const FORMS = {
  order: form({ kind: one('thing', 'talk'), thing: words(2, 40), emoji: words(1, 4) }),
  /** With the needs of just this moment. */
  helps: (needs: string[]) => form({ helps: one(...needs, 'nothing') }),
  can: form({ can: one('flies', 'digs', 'melts', 'breaks', 'climbs', 'drives', 'opens', 'sounds', 'nothing') }),
};
