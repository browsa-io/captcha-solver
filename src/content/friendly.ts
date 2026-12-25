// Friendly Captcha: a proof-of-work widget. Version 1 (friendly-challenge) is drawn in the page: div.frc-captcha with
// a start button (.frc-button) and the hidden frc-captcha-solution field, whose value is a state (".UNSTARTED",
// ".UNFINISHED", ".ERROR", ".EXPIRED", ".HEADLESS_ERROR") until it holds the solution. Version 2 (@friendlycaptcha/sdk)
// is a frame from frcapi.com with a checkbox; the frame's main element carries state-<name>. The widget computes its
// own proof after the click; the extension clicks like a hand and waits for the widget's own done state (on a busy
// machine the proof and the widget's own error states take minutes). An error or expired state is
// restarted once through the widget's own control, then reported. No API call and no credits.
import type { Ctx } from './main';
import { click, idle, shows, sleep } from '../lib/input';

// per try: the proof runs in the person's browser; an error state can take 130 s to show, and on a loaded machine the
// proof itself took 255 s (Firefox, 24 Dec), so a widget still at work is left to finish
const WAIT_S = 300;

export const isFrcFrame = (u: string) => /^https:\/\/([a-z0-9-]+\.)*(frcapi\.com|friendlycaptcha\.(com|eu))\/api\/v2\/captcha\/widget/i.test(u);

/** A solution, not one of the widget's own ".STATE" placeholders. */
export const tokenOk = (v: string) => { v = (v || '').trim(); return v.length > 20 && !v.startsWith('.'); };

export type State = 'start' | 'running' | 'done' | 'error' | 'expired' | 'refused';

/** Version 1 widgets in this page (version 2's outer div holds only its frame and is left to the frame). */
export function v1Widgets(root: ParentNode = document): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>('.frc-captcha')).filter((w) => w.querySelector('.frc-container'));
}

export function v1Parts(w: HTMLElement) {
  const field = w.querySelector<HTMLInputElement>('input.frc-captcha-solution, input[name="frc-captcha-solution"]')
    || w.querySelector<HTMLInputElement>('input[type="hidden"]');
  const box = w.querySelector('.frc-container');
  const button = w.querySelector<HTMLElement>('button.frc-button');
  const v = (field?.value || '').trim().toUpperCase();
  let state: State = 'running';
  if (tokenOk(field?.value || '') && box?.classList.contains('frc-success')) state = 'done';
  else if (v.startsWith('.HEADLESS')) state = 'refused';           // its verdict on this browser: a restart will not change it
  else if (v.startsWith('.EXPIRED')) state = 'expired';
  else if (v.startsWith('.ERROR') || box?.classList.contains('frc-error')) state = 'error';
  else if (v === '.UNSTARTED' || v === '') state = button ? 'start' : 'running';
  return { state, button };
}

/** Version 2, inside its frame: the state named on the main element, and the checkbox. */
export function v2Parts(doc: Document = document) {
  const main = doc.querySelector<HTMLElement>('.main[class*="state-"]');
  const name = main ? (Array.from(main.classList).find((c) => c.startsWith('state-')) || '').slice(6) : '';
  const box = doc.querySelector<HTMLElement>('[role="checkbox"]');
  const checked = box?.getAttribute('aria-checked') === 'true';
  const state: State = name === 'completed' && checked ? 'done'
    : name === 'expired' ? 'expired'
      : name === 'error' ? 'error'
        : name === 'unactivated' ? 'start' : 'running';
  return { state, button: box, name };
}

interface Widget { parts: () => { state: State; button: HTMLElement | null }; el: HTMLElement }

async function solve(ctx: Ctx, w: Widget, why: 'auto' | 'button') {
  const t0 = performance.now();
  const secs = () => (performance.now() - t0) / 1000;
  const r = w.el.getBoundingClientRect();
  const may = await ctx.start('friendly', why, { anchor: [r.left, r.top, r.width, r.height] });
  if (!may.ok) return;
  await idle(0.6, 1.4);
  let p = w.parts();
  if (p.state === 'done') { ctx.end('friendly', 'solved', { rounds: 0, seconds: secs() }); return; }
  if (p.state === 'start' && p.button) await click(p.button);
  let rounds = 1, since = performance.now(), ticks = 0;
  for (;;) {
    await sleep(0.5);
    ticks++;
    p = w.parts();
    if (p.state === 'done') { ctx.end('friendly', 'solved', { rounds, seconds: secs() }); return; }
    if (p.state === 'refused') { ctx.end('friendly', 'failed', { reason: 'refused', rounds, seconds: secs() }); return; }
    if (p.state === 'error' || p.state === 'expired') {
      if (rounds < 2 && p.button && shows(p.button)) {               // one restart through the widget's own control
        await idle(0.8, 1.6);
        await click(p.button);
        rounds++;
        since = performance.now();
        ticks = 0;
        continue;
      }
      ctx.end('friendly', 'failed', { reason: p.state === 'expired' ? 'expired' : 'refused_by_site', rounds, seconds: secs() });
      return;
    }
    if (ticks === 12 && p.state === 'start' && p.button) await click(p.button);   // the first click was not taken
    if ((performance.now() - since) / 1000 > WAIT_S) { ctx.end('friendly', 'failed', { reason: 'timeout', rounds, seconds: secs() }); return; }
  }
}

export async function runFriendly(ctx: Ctx) {
  const inFrame = isFrcFrame(location.href);
  const done = new WeakSet<HTMLElement>();
  let busy = false;
  const pending = (): Widget | undefined => {
    if (inFrame) {
      const p = v2Parts();
      const el = p.button;
      return el && !done.has(el) && p.state === 'start' && shows(el) ? { el, parts: () => v2Parts() } : undefined;
    }
    const el = v1Widgets().find((x) => !done.has(x) && v1Parts(x).state === 'start' && shows(x));
    return el ? { el, parts: () => v1Parts(el) } : undefined;
  };
  const go = async (why: 'auto' | 'button') => {
    if (busy) return;
    const w = pending();
    if (!w) return;
    busy = true;
    done.add(w.el);
    try { await solve(ctx, w, why); } finally { busy = false; }
  };
  ctx.onManual('friendly', () => !!pending(), () => go('button'));
  for (;;) {
    await sleep(1.0);
    if (busy || !ctx.cfg.auto || ctx.skipAuto('friendly')) continue;
    // a widget that starts by itself (auto mode) leaves "start" at once: only one still waiting for a click is taken
    if (pending()) { await sleep(1.5); if (pending()) await go('auto'); }
  }
}
