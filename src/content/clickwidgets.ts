// Private Captcha, TrustCaptcha and captcha.eu (widget mode): a checkbox that runs the provider's own proof of work in
// the page. The extension ticks the box like a hand and waits for the widget's own accepted state (its state word AND
// its response field filled). No API call and no credits. A widget that asks for more than a click is reported.
import type { Ctx } from './main';
import type { Kind } from '../lib/config';
import { boxOf, clickBox, idle, shows, sleep, type Box } from '../lib/input';
import { deepAll, shadowOf } from '../lib/dom';

/** One widget on the page: what to click, its state word, whether its response field holds a value. */
export interface Widget { el: HTMLElement; box: HTMLElement | null; state: string; token: boolean }
interface Spec { kind: Kind; find(doc?: Document): Widget[]; clickStates: string[]; puzzleStates?: string[] }

const filled = (f: Element | null | undefined) => !!f && ((f as HTMLInputElement).value || '').length > 0;
export const accepted = (w: Pick<Widget, 'state' | 'token'>) => w.state === 'verified' && w.token;
const field = (root: ParentNode, name: string) => root.querySelector<HTMLInputElement>(`[name="${name}"], #${name}`);

// ---- Private Captcha: <private-captcha data-state=...>, its checkbox in the shadow root, field private-captcha-solution
export function privateCaptcha(doc: Document = document): Widget[] {
  return deepAll<HTMLElement>('private-captcha', doc).map((el) => {
    const root: ParentNode = shadowOf(el) || el;
    const cb = deepAll<HTMLInputElement>('input[type="checkbox"]', root)[0] || null;
    const box = cb && shows(cb) ? cb : (root.querySelector<HTMLElement>('label') || cb);
    const f = field((el.closest('form') || doc) as ParentNode, 'private-captcha-solution');
    return { el, box, state: el.getAttribute('data-state') || 'empty', token: filled(f) };
  });
}

// ---- TrustCaptcha: <trustcaptcha-component>, .tc-checkbox-control[role=checkbox] in its shadow root, field tc-verification-token
export function trustCaptcha(doc: Document = document): Widget[] {
  return deepAll<HTMLElement>('trustcaptcha-component', doc).map((el) => {
    const c = deepAll<HTMLElement>('.tc-checkbox-control', shadowOf(el) || el)[0] || null;
    const state = !c ? '' : c.getAttribute('aria-checked') === 'true' ? 'verified' : c.getAttribute('aria-busy') === 'true' ? 'verifying' : 'unchecked';
    const f = field((el.closest('form') || el.parentElement || doc) as ParentNode, 'tc-verification-token');
    return { el, box: c, state, token: filled(f) };
  }).filter((w) => w.box);
}

// ---- captcha.eu: button#waca-button[role=checkbox] in its srcdoc frame (same origin, so read from the page), field captcha_at_solution
export function captchaEu(doc: Document = document): Widget[] {
  const out: Widget[] = [];
  for (const fr of Array.from(doc.querySelectorAll<HTMLIFrameElement>('iframe'))) {
    let d: Document | null = null;
    try { d = fr.contentDocument; } catch { d = null; }
    const b = d?.querySelector<HTMLElement>('#waca-button');
    if (!d || !b) continue;
    const f = field(doc, 'captcha_at_solution') || field(d, 'captcha_at_solution');
    out.push({ el: fr, box: b, state: b.getAttribute('aria-checked') === 'true' ? 'verified' : 'unchecked', token: filled(f) });
  }
  return out;
}

const SPECS: Spec[] = [
  { kind: 'privatecaptcha', find: privateCaptcha, clickStates: ['empty', 'ready', 'error', 'invalid'], puzzleStates: [] },
  { kind: 'trustcaptcha', find: trustCaptcha, clickStates: ['unchecked'], puzzleStates: [] },
  { kind: 'captchaeu', find: captchaEu, clickStates: ['unchecked'], puzzleStates: [] },
];

/** Where the box is in the page: a box inside a frame (captcha.eu) is measured from the frame's own corner. */
export function pageBox(w: Pick<Widget, 'el' | 'box'>): Box {
  const b = boxOf(w.box!);
  if (w.el.tagName === 'IFRAME') { const r = w.el.getBoundingClientRect(); b[0] += r.left + w.el.clientLeft; b[1] += r.top + w.el.clientTop; }
  return b;
}

/** The waiting widget that shows now (the first on screen that has not passed). */
export const pending = (s: Spec, done: WeakSet<HTMLElement>) => s.find().find((w) => !done.has(w.el) && !accepted(w) && shows(w.el));

async function runOne(ctx: Ctx, s: Spec) {
  const done = new WeakSet<HTMLElement>();
  let busy = false;
  const go = async (why: 'auto' | 'button') => {
    if (busy) return;
    const w = pending(s, done);
    if (!w || !w.box) return;
    busy = true;
    done.add(w.el);
    const t0 = performance.now();
    const secs = () => (performance.now() - t0) / 1000;
    const read = () => s.find().find((x) => x.el === w.el);
    try {
      const r = w.el.getBoundingClientRect();
      const may = await ctx.start(s.kind, why, { anchor: [r.left, r.top, r.width, r.height] });
      if (!may.ok) return;
      await idle(0.6, 1.4);
      await clickBox(pageBox(w));
      let clicks = 1;
      for (let i = 0; i < 120; i++) {                       // the proof of work: usually 1-10 s
        await sleep(0.5);
        const p = read();
        if (!p) { ctx.end(s.kind, 'failed', { reason: 'gone', seconds: secs() }); return; }
        if (accepted(p)) { ctx.end(s.kind, 'solved', { rounds: clicks, seconds: secs() }); return; }
        if (s.puzzleStates?.includes(p.state)) { ctx.end(s.kind, 'failed', { reason: 'other_puzzle', seconds: secs() }); return; }
        if (clicks < 3 && i % 16 === 15 && p.box && s.clickStates.includes(p.state)) { clicks++; await clickBox(pageBox(p)); }   // the click was not taken
      }
      ctx.end(s.kind, 'failed', { reason: 'timeout', seconds: secs() });
    } finally {
      busy = false;
    }
  };
  ctx.onManual(s.kind, () => !!pending(s, done), () => go('button'));
  for (;;) {
    await sleep(1.0);
    if (busy || !ctx.cfg.auto || ctx.skipAuto(s.kind)) continue;
    if (pending(s, done)) await go('auto');
  }
}

export function runClickWidgets(ctx: Ctx) {
  for (const s of SPECS) void runOne(ctx, s);
}
