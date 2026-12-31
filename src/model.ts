// Bonsai on the phone. It plays several roles (judge, referee, storyteller, Mira). Each role has a fixed prompt that is read once at the start;
// its memory is kept and put back before every request, so that only the few new words have to be read. No role remembers a conversation:
// in the tests this small model began to repeat itself as soon as it saw its own earlier answers.
import { checkModelFit, checkWebGPU } from 'bitgpu';
import type { ChatSnapshot } from 'bitgpu/chat';
import { openModelCache } from 'bitgpu/cache';
import { chatOptions, engineOptions, preset } from 'bitgpu/models';
import { connectWorker, type RemoteChat, type WorkerClient } from 'bitgpu/worker';

export type Form = Record<string, unknown>;
/** What the story needs from a model. The tests give it another one. */
export interface Model {
  /** Fills in a form about the prompt. */
  fill(role: string, prompt: string, form: Form): Promise<Record<string, string>>;
  /** Writes a few words. They come piece by piece. */
  tell(role: string, prompt: string, onText: (piece: string) => void, max?: number): Promise<string>;
  /** This role will be needed next: gets it ready while the player reads and types. */
  expect?(role: string): void;
}

const FILES = 'phone-test', p = preset('ternary-bonsai-2-2b'); // the folder of the phone test: a phone that has run it needs no download
const urls = [...Object.values(engineOptions(p)), ...Object.values(chatOptions(p))];
export const DOWNLOAD = p.downloadBytes, WINDOW = 2048; // so many tokens are the most that a role ever needs, prompt and answer together
/** Why the model cannot run here, or nothing. Asked before the download: nobody should load 429 MB for nothing. */
export async function unable(): Promise<'no-webgpu' | 'insecure-context' | 'no-adapter' | 'imitated' | 'too-small' | ''> {
  const s = await checkWebGPU(); if (!s.available) return s.reason ?? 'no-adapter'; return checkModelFit(s, p, { maxSeqLen: WINDOW }).fits === 'no' ? 'too-small' : s.isFallback ? 'imitated' : '';
}
export async function stored() { const cache = await openModelCache({ namespace: FILES }); return (await Promise.all(urls.map((u) => cache.has(u)))).every(Boolean); }
const hidden = () => typeof document !== 'undefined' && document.hidden, seen = async () => { while (hidden()) await new Promise((r) => setTimeout(r, 300)); };
/** The browser cannot keep the file: too little storage, or a private window. */
export class NoRoom extends Error {}
let away = false; if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { away ||= hidden(); });
/** iOS breaks a download off when the phone is locked or another app is opened, and the file has to begin again. This may happen as often as it likes: only what breaks off in front of the player's eyes counts. */
export async function download(progress: (share: number) => void) {
  const cache = await openModelCache({ namespace: FILES, persist: true }); let before = 0;
  if (cache.backend === 'none') throw new NoRoom('this browser keeps no files here');
  for (const u of urls) for (let attempt = 1; !(await cache.has(u));) {
    let bytes = 0; await seen(); away = false;
    try {
      const reader = (await cache.fetchStream(u)).getReader();
      try { for (;;) { const { done, value } = await reader.read(); if (done) break; bytes += value.length; progress((before + bytes) / DOWNLOAD); } } finally { await reader.cancel().catch(() => {}); }
      before += bytes; break;
    } catch (e) { if (away) continue; if (attempt >= 5) throw e; await new Promise((r) => setTimeout(r, 2000 * attempt++)); }
  }
}

export class Phone implements Model {
  private client: WorkerClient | null = null; private chat!: RemoteChat; private queue: Promise<unknown> = Promise.resolve();
  private readonly memories = new Map<string, ChatSnapshot>(); private ready = ''; // the role whose memory is in place, untouched
  private starting: Promise<void> | null = null; private healthy = false; private spoiled = false; private jobs = 0;
  /** How long the last steps took, in ms, for the log. */
  times: { what: string; swap: number; first: number; all: number; read: number; written: number }[] = [];
  /** `quick`: skips the measuring of the GPU at the very first start, for tests on a slow imitation. */
  constructor(private readonly roles: Record<string, string>, private readonly quick = false) {
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.jobs) this.spoiled = true; } else if (!this.healthy && this.client) void this.start(() => {}).catch(() => {}); });
  }

  /** Loads the model. Requests that come meanwhile wait for it. */
  start(progress: (share: number) => void): Promise<void> {
    if (this.starting) return this.starting;
    const work = (async () => { for (let i = 1; ; i++) { await seen(); try { await this.boot(progress); return; } catch (e) { if (!this.spoiled || i > 4) throw e; } } })();
    const all = work.finally(() => { this.starting = null; }); this.starting = all; this.queue = all.catch(() => {}); return all;
  }
  /** After an error: waits for a start that is already running, or starts again if that is needed. */
  recover(): Promise<void> { return this.starting ?? (this.healthy ? Promise.resolve() : this.start(() => {})); }
  private async boot(progress: (share: number) => void) {
    this.client?.dispose(); this.memories.clear(); this.ready = ''; this.spoiled = false; this.healthy = false;
    const client = connectWorker(new Worker(new URL('./worker.js', import.meta.url), { type: 'module', name: 'bonsai' })); this.client = client;
    this.chat = await this.gpu(() => client.load({ engine: { ...engineOptions(p), maxSeqLen: WINDOW, ...(this.quick && { tune: false }) }, chat: chatOptions(p), cache: { namespace: FILES }, onProgress: (x) => progress(x.total ? 0.6 * (x.loaded ?? 0) / x.total : 0) }));
    void client.lost.then(() => { if (this.client === client) this.healthy = false; });
    const names = Object.keys(this.roles), first = names.slice(0, 2); // the evening can begin with two roles, the others are read while the player reads and types
    for (const [i, role] of first.entries()) { await this.learn(role); progress(0.6 + 0.4 * (i + 1) / first.length); }
    this.healthy = true; for (const role of names.slice(2)) void this.inTurn(async () => { if (!this.memories.has(role)) await this.learn(role); }).catch(() => {});
  }
  end() { this.client?.dispose(); this.client = null; }

  /** iOS lets no page use the GPU in the background, but reports the work as done. So whatever ran while the page was hidden is thrown away. */
  private async gpu<T>(work: () => Promise<T>): Promise<T> { if (hidden()) this.spoiled = true; this.jobs++; try { const r = await work(); if (this.spoiled) throw new Error('the page was in the background'); return r; } catch (e) { this.healthy = false; throw e; } finally { this.jobs--; } }
  /** Reads the fixed prompt of a role and keeps the memory of it. */
  private learn(role: string) { return this.gpu(async () => { this.ready = ''; await this.chat.prewarm([{ role: 'system', content: this.roles[role]! }]); const memory = await this.chat.save(); if (this.spoiled) throw new Error('the page was in the background'); this.memories.set(role, memory!); this.ready = role; }); }

  /** One thing after the other. */
  private inTurn<T>(work: () => Promise<T>): Promise<T> { const next = this.queue.then(work, work); this.queue = next.catch(() => {}); return next; }
  private async take(role: string) { if (this.ready === role) return 0; const t = performance.now(), memory = this.memories.get(role); this.ready = ''; if (memory) await this.chat.restore(structuredClone(memory)); else await this.learn(role); this.ready = role; return performance.now() - t; }
  expect(role: string) { if (this.healthy) void this.inTurn(() => this.gpu(() => this.take(role))).catch(() => {}); }

  private ask(role: string, prompt: string, o: { form?: Form; max: number; onText?: (piece: string) => void }) {
    if (!this.healthy && !this.starting) void this.start(() => {}).catch(() => {});
    return this.inTurn(() => this.gpu(async () => {
      const t = performance.now(), swap = await this.take(role); this.ready = ''; let first = 0;
      const r = await this.chat.send([{ role: 'system', content: this.roles[role]! }, { role: 'user', content: prompt }], { temperature: 0, maxTokens: o.max, onText: (piece) => { first ||= performance.now() - t; o.onText?.(piece); }, ...(o.form && { format: { json: { schema: o.form as never } } }) });
      this.times.push({ what: role, swap: Math.round(swap), first: Math.round(first), all: Math.round(performance.now() - t), read: r.inputTokenIds.length, written: r.tokens.length });
      return r.text;
    }));
  }
  async fill(role: string, prompt: string, form: Form) { return JSON.parse(await this.ask(role, prompt, { form, max: 64 })) as Record<string, string>; }
  tell(role: string, prompt: string, onText: (piece: string) => void, max = 60) { return this.ask(role, prompt, { max, onText }); }
}
