// A pretended model for testing the page without the real one: /?pretend
import type { Model } from './model';
const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** What the pretended roles say. An unknown thing helps against a need if its name contains the need. */
const SAYS: Record<string, string> = { voice: 'I have heard worse, and I have only been awake since noon. And you?', answer: 'I have been asked that before, but never by somebody with a doll.', says: 'I will put it on my head and wear it until midnight.', tell: 'It turns the thing around twice, sniffs at it and nods very slowly.', work: 'It hops up and down twice and looks very busy.' };
export function pretend(): Model {
  const slow = Number(new URLSearchParams(location.search).get('slow') ?? 1);
  return {
    async fill(role, prompt): Promise<Record<string, string>> {
      await pause(500 * slow); const says = /(?:writes|thing): "?([^"\n]*)"?/.exec(prompt)?.[1] ?? '';
      if (role === 'order') return /talk|\?/.test(says) ? { kind: 'talk', thing: 'nothing', emoji: '❓' } : { kind: 'thing', thing: says, emoji: /cluster|computer/.test(says) ? '💻' : '🎁' };
      if (role === 'helps') { const present = /present: (.*)/.exec(prompt)?.[1] ?? '', needs = /needs: (.*)/.exec(prompt)?.[1]?.split(' and ') ?? []; return { helps: needs.find((n) => present.includes(n)) ?? 'nothing' }; }
      return { can: /fly/.test(says) ? 'flies' : 'nothing' };
    },
    async tell(role, _prompt, onText) { await pause(350 * slow); const text = SAYS[role] ?? SAYS.tell!; for (const word of text.split(/(?<= )/)) { await pause(22 * slow); onText(word); } return text; },
  };
}
