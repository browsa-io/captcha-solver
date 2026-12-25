// Yandex SmartCaptcha, in its own frames from Yandex's hosts (the background checks the asking frame's address).
//   checkbox frame  (checkbox.<lang>.<hash>.html) ticked like a hand; its checked state is the pass, shared through
//                   the background. Yandex often passes the tick alone: that solve made no API call (not paid).
//   advanced frame  (advanced.<lang>.<hash>.html) the task Yandex shows when it wants more. Only the text task
//                   ("Enter the code from the image") is answered: its picture goes to ImageToTextTask, the words are
//                   typed key by key, then Yandex's own Submit. A wrong answer brings a new picture (the next round).
//                   The silhouette (click in order) and kaleidoscope (slider) tasks are reported as unsupported.
// Limit (in-session measurements, Dec 2026): Yandex refuses some addresses (US, data centre) even with a right answer.
import type { Ctx } from './main';
import { canvasData, capture, report, solveTask } from '../lib/msg';
import { type Box, boxOf, click, idle, sleep, typeInto, visible } from '../lib/input';
import { PROVIDER_FRAMES } from '../lib/origin';

export const isYandexFrame = (u: string) => PROVIDER_FRAMES.yandex!(u) && /\/(checkbox|advanced)(\.[a-z]{2})?\.[0-9a-f]{8,}\.html/.test(u);
const isCheckbox = (u: string) => /\/checkbox(\.[a-z]{2})?\.[0-9a-f]{8,}\.html/.test(u);

const BUDGET_S = 120;
const MAX_ROUNDS = 5;

const q = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);

// ---------------------------------------------------------------- checkbox frame

/** 'checked' | 'unchecked' | 'none' (yandex.checkbox_passed: a CheckboxCaptcha class ending _checked / _passed / _success). */
export function checkboxState(doc: Document = document): string {
  const box = q('[role="checkbox"], input[type="checkbox"]', doc);
  if (!box) return 'none';
  const done = Array.from(doc.querySelectorAll('[class*="Checkbox"]')).some((e) =>
    Array.from(e.classList).some((c) => /^(CheckboxCaptcha|Checkbox)/.test(c) && /_(checked|passed|success)$/.test(c)));
  return done || box.getAttribute('aria-checked') === 'true' ? 'checked' : 'unchecked';
}

async function runCheckbox(ctx: Ctx) {
  for (let i = 0; i < 40 && checkboxState() === 'none'; i++) await sleep(0.25);
  if (checkboxState() === 'none') return;
  let sent = '';
  let clickedAt = 0;
  const send = () => {
    const s = checkboxState();
    if (s === sent) return;
    sent = s;
    void ctx.bg('anchor', { kind: 'yandex', state: s });
    if (s === 'checked' && clickedAt) ctx.end('yandex', 'solved', { seconds: (performance.now() - clickedAt) / 1000 });
  };
  new MutationObserver(send).observe(document.body, { attributes: true, subtree: true, childList: true });
  setInterval(send, 1000);
  send();
  let ticks = 0;
  const box = () => q('[role="checkbox"], input[type="checkbox"]');
  const tick = async (why: 'auto' | 'button') => {
    if (checkboxState() !== 'unchecked') return;
    if (why === 'auto' && ticks >= 2) return;
    const may = await ctx.start('yandex', why, { verified: true });
    if (!may.ok) return;
    ticks++;
    if (!clickedAt) clickedAt = performance.now();
    await idle(0.6, 1.5);
    await click(box()!);
  };
  ctx.onManual('yandex', () => checkboxState() === 'unchecked' && visible(box()), () => tick('button'));
  for (;;) {
    await sleep(0.6);
    // a tick that brought no task and no pass: Yandex keeps the box unticked; tried again after 20 s, twice at most.
    // Never while the task frame shows a task: a tick then reloads the task under the answer being typed (24 Dec runs)
    if (!ctx.cfg.auto || ctx.skipAuto('yandex') || (clickedAt && performance.now() - clickedAt < 20_000 * ticks)) continue;
    if (checkboxState() !== 'unchecked' || !visible(box())) continue;
    if (ticks && (await ctx.bg<{ state?: string }>('anchorState', { kind: 'yandex_task' }))?.state === 'open') continue;
    await tick('auto');
  }
}

// ---------------------------------------------------------------- advanced frame (the task)

/** The modal's task: text | silhouette | kaleidoscope | other | '' (no task shown). yandex.task_of */
export function taskOf(doc: Document = document): string {
  const n = q('[class*="AdvancedCaptcha"]', doc);
  if (!n) return '';
  const cs = Array.from(n.classList);
  if (cs.includes('AdvancedCaptcha_image')) return 'text';
  if (cs.includes('AdvancedCaptcha_silhouette')) return 'silhouette';
  if (cs.includes('AdvancedCaptcha_kaleidoscope')) return 'kaleidoscope';
  return 'other';
}

export function parts(doc: Document = document) {
  const view = q('.AdvancedCaptcha-View', doc);
  return {
    img: (view && q<HTMLImageElement>('img', view)) || q<HTMLImageElement>('img[alt^="Image" i]', doc),
    input: q<HTMLInputElement>('input.Textinput-Control, input[name="rep"]', doc),
    submit: q<HTMLElement>('button[type="submit"]', doc),
  };
}

/** A task is on screen now (the modal shown, its task class set). */
export function taskShown(doc: Document = document): boolean {
  const m = q('[class*="Modal"]', doc);
  const open = !m || Array.from(doc.querySelectorAll('[class*="Modal"]')).some((e) => e.classList.contains('Modal_visible'));
  return open && taskOf(doc) !== '' && visible(q('[class*="AdvancedCaptcha"]', doc));
}

const key = () => (parts().img?.src || '').slice(-60);

async function pictureOf(img: HTMLImageElement): Promise<string | null> {
  const viaCanvas = await canvasData(img, 'image/png');      // same-origin picture: the file itself
  if (viaCanvas) return viaCanvas;
  const shot = await capture([boxOf(img)]);                   // else as drawn (a crop of the visible tab)
  return shot ? shot[0] : null;
}

async function runChallenge(ctx: Ctx) {
  let anchor = 'unknown';
  ctx.on('anchor', (m) => { if (m.kind === 'yandex') anchor = String(m.state); });
  let busy = false;
  const present = () => taskShown();

  const solve = async (why: 'auto' | 'button') => {
    if (busy || !present()) return;
    busy = true;
    const t0 = performance.now();
    let rounds = 0;
    const elapsed = () => (performance.now() - t0) / 1000;
    const done = (verdict: 'failed' | 'unsupported', reason: string) => ctx.end('yandex', verdict, { reason, rounds, seconds: elapsed() });
    try {
      const may = await ctx.start('yandex', why, { verified: true });
      if (!may.ok) return;
      let last = '', reason = 'timeout';
      while (elapsed() < BUDGET_S) {
        if (anchor === 'checked') return;                   // the checkbox frame reports the pass
        if (!present()) {
          await sleep(1.0);
          if (present()) continue;
          const r = await ctx.bg<{ state?: string }>('anchorState', { kind: 'yandex' });
          if (r?.state === 'checked' || anchor === 'checked') return;
          await sleep(3.0);                                 // the box can take a moment to turn
          const r2 = await ctx.bg<{ state?: string }>('anchorState', { kind: 'yandex' });
          if (r2?.state === 'checked' || anchor === 'checked') return;
          if (rounds) done('failed', 'closed');
          return;
        }
        const task = taskOf();
        if (task !== 'text') { done('unsupported', task || 'other'); return; }
        const { img, input, submit } = parts();
        const k = key();
        if (!img || !input || !submit || !k || !img.complete || !img.naturalWidth) { await sleep(0.5); continue; }
        if (k === last) { await sleep(0.6); continue; }
        if (rounds >= MAX_ROUNDS) { done('failed', 'rejected'); return; }
        await idle(0.6, 1.2);
        const pic = await pictureOf(img);
        if (!pic) { done('failed', 'no_picture'); return; }
        last = k;
        rounds++;
        report('yandex', 'round', { n: rounds });
        const r = await solveTask('yandex', { type: 'ImageToTextTask', body: pic });
        if (r.errorId) {
          if (r.errorCode !== 'ERROR_CAPTCHA_UNSOLVABLE') { done('failed', String(r.errorCode || 'api_error').toLowerCase()); return; }
          reason = 'unreadable';
          await refresh();
          continue;
        }
        const answer = String(r.solution?.text || '').trim();
        if (!answer || answer.length > 40) { reason = 'unreadable'; await refresh(); continue; }
        if (key() !== k) continue;                          // the picture changed under the look
        if (input.value) { input.select(); document.execCommand('delete'); }
        await typeInto(input, answer);
        await idle(0.4, 0.9);
        if (key() !== k) continue;                          // a new picture came while typing: not sent for it
        if (visible(submit)) await click(submit);
        reason = 'rejected';
        // the verdict: the box turns checked (the checkbox frame ends the solve), or a new picture (refused)
        for (let i = 0; i < 16 && anchor !== 'checked' && present() && key() === k; i++) await sleep(0.5);
      }
      done('failed', reason);
    } finally {
      busy = false;
    }
  };
  // a picture the server could not read: Yandex's own "new picture" button, when it has one
  const refresh = async () => {
    const b = q('.AdvancedCaptcha-Refresh, button[aria-label*="refresh" i], button[aria-label*="обнов" i]');
    if (b && visible(b)) { await idle(0.4, 0.9); await click(b); }
    await sleep(1.5);
  };
  ctx.onManual('yandex', present, () => solve('button'), () => { const i = parts().img; return i ? boxOf(i) as Box : null; });
  let shown = '';
  for (;;) {
    await sleep(0.6);
    const now = present() ? 'open' : 'closed';       // for the checkbox frame: no second tick while a task is open
    if (now !== shown) { shown = now; void ctx.bg('anchor', { kind: 'yandex_task', state: now }); }
    if (busy || !ctx.cfg.auto || ctx.skipAuto('yandex')) continue;
    if (present()) await solve('auto');
  }
}

export async function runYandex(ctx: Ctx) {
  if (isCheckbox(location.href)) return runCheckbox(ctx);
  return runChallenge(ctx);
}
