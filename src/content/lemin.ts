// Lemin Cropped Captcha ("Fit the piece to get verified"), ported from Browsa's in-session solver. The widget is drawn
// in the page: a box .lemin-captcha-input-box with a tick, hidden fields lemin_challenge_id / lemin_answer, and after
// the tick a pop-up with a square picture (its element id ends in image-area) in which a patch does not fit, and a tray
// holding one loose piece. The picture and the piece, as the person sees them (a crop of the tab), go to LeminTask,
// which answers where the hole's centre is in the picture's pixels; the piece is dragged there. Element ids carry a
// random 8-character prefix, so everything is matched by class or id suffix.
// Verdict, and the only pass signal: the box has class `checked` AND lemin_answer holds more than 60 characters.
// A wrong drop reloads the pop-up with a new picture.
import type { Ctx } from './main';
import { report, solveTask, capture } from '../lib/msg';
import { boxOf, click, drag, idle, sleep, visible, type Box } from '../lib/input';
import { providerScripts } from '../lib/origin';

const BUDGET_S = 75;
const DROPS = 3;
const SETTLE_S = 3.5;
const ANSWER_MIN = 60;

type Vis = (el: Element | null | undefined) => boolean;

/** The widget's box, when it is on screen. */
export const box = (doc: ParentNode = document, vis: Vis = visible): HTMLElement | null => {
  const b = doc.querySelector<HTMLElement>('.lemin-captcha-input-box');
  return b && vis(b) ? b : null;
};

/** The widget took the answer: box class `checked` AND a long lemin_answer. Nothing else counts. */
export function passed(doc: ParentNode = document): boolean {
  const b = doc.querySelector('.lemin-captcha-input-box');
  const a = doc.querySelector<HTMLInputElement>('input[name=lemin_answer]');
  return !!b && b.classList.contains('checked') && (a?.value || '').length > ANSWER_MIN;
}

/** The pop-up's picture window and loose piece, while the pop-up is open. */
export function parts(doc: ParentNode = document, vis: Vis = visible) {
  const pop = doc.querySelector('.lemin-captcha-popup');
  const win = pop?.querySelector<HTMLElement>('[id$=image-area]') || null;
  const piece = pop?.querySelector<HTMLElement>('[id$=pieces] > div') || null;
  const img = win?.querySelector('img') || null;
  return vis(win) && vis(piece) ? { win: win!, piece: piece!, key: (img?.getAttribute('src') || '').split('?')[0].slice(-40) } : null;
}

const sizeOf = async (b64: string): Promise<[number, number] | null> => {
  try {
    const bin = atob(b64);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const bmp = await createImageBitmap(new Blob([u], { type: 'image/jpeg' }));
    return [bmp.width, bmp.height];
  } catch { return null; }
};

async function solve(ctx: Ctx): Promise<{ solved: boolean; reason: string; rounds: number }> {
  const t0 = performance.now();
  const elapsed = () => (performance.now() - t0) / 1000;
  let rounds = 0, lastKey = '', opened = 0, shut = 0;
  while (elapsed() < BUDGET_S) {
    if (passed()) return { solved: true, reason: rounds ? 'solved' : 'no_puzzle', rounds };
    const b = box();
    if (!b) {
      if (elapsed() > 20) return { solved: false, reason: 'no_widget', rounds };
      await sleep(1.0);
      continue;
    }
    const p = parts();
    if (!p) {                                          // the pop-up is shut or still loading
      const tick = b.querySelector<HTMLElement>('.lemin-captcha-checkbox');
      if (tick && (!shut || performance.now() - shut > 8000)) { await idle(0.4, 0.9); await click(tick); shut = performance.now(); }
      await sleep(0.8);
      continue;
    }
    if (p.key === lastKey && rounds && performance.now() - opened < 6000) { await sleep(0.6); continue; }   // a wrong drop: the new picture is coming
    if (rounds >= DROPS) return { solved: false, reason: 'rejected', rounds };
    p.win.scrollIntoView({ block: 'center' });
    await sleep(0.4);
    const wb = boxOf(p.win), pb = boxOf(p.piece);
    const shots = await capture([wb, pb].map((x) => x as Box));
    // the screenshot is at the screen's own scale; the size sent back is the picture's, whatever that is
    const size = shots && shots[0] ? await sizeOf(shots[0]) : null;
    if (!shots || !shots[1] || !size) return { solved: false, reason: 'picture_fetch', rounds };
    rounds++;
    lastKey = p.key;
    opened = performance.now();
    const r = await solveTask('lemin', { type: 'LeminTask', image: shots[0], piece: shots[1] });
    report('lemin', 'round', { n: rounds, error: r.errorCode || '' });
    if (r.errorId) {
      if (r.errorCode !== 'ERROR_CAPTCHA_UNSOLVABLE') return { solved: false, reason: (r.errorCode || 'api').toLowerCase(), rounds };
      continue;
    }
    const x = Number(r.solution?.x), y = Number(r.solution?.y);
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x > size[0] || y > size[1]) return { solved: false, reason: 'bad_answer', rounds };
    // the pop-up may have moved while the service looked: aim from where the window is now
    const now = boxOf(p.win), pn = boxOf(p.piece);
    await idle(0.4, 0.9);
    await drag([pn[0] + pn[2] / 2 + (Math.random() - 0.5) * 6, pn[1] + pn[3] / 2 + (Math.random() - 0.5) * 6],
      [now[0] + x * now[2] / size[0] + (Math.random() - 0.5) * 3, now[1] + y * now[3] / size[1] + (Math.random() - 0.5) * 3]);
    for (let i = 0; i < SETTLE_S / 0.5 && !passed(); i++) await sleep(0.5);
    if (passed()) return { solved: true, reason: 'solved', rounds };
  }
  return { solved: passed(), reason: passed() ? 'solved' : (rounds ? 'timeout' : 'no_puzzle'), rounds };
}

export async function runLemin(ctx: Ctx) {
  let busy = false;
  let done = false;                          // one automatic attempt per page; the Solve button retries
  const open = () => { const b = box(); return !!b && !passed(); };
  const go = async (why: 'auto' | 'button') => {
    const b = box();
    if (busy || !b || passed()) return;
    busy = true;
    const t0 = performance.now();
    const anchor = boxOf(b);
    try {
      const may = await ctx.start('lemin', why, { verified: providerScripts('lemin'), anchor });
      if (!may.ok) return;
      const r = await solve(ctx);
      ctx.end('lemin', r.solved ? 'solved' : 'failed', { reason: r.reason, rounds: r.rounds, seconds: (performance.now() - t0) / 1000, anchor });
    } finally {
      busy = false;
      done = true;
    }
  };
  ctx.onManual('lemin', open, () => go('button'), () => { const b = box(); return b ? boxOf(b) : null; });
  for (;;) {
    await sleep(0.8);
    if (busy || done || !ctx.cfg.auto || ctx.skipAuto('lemin') || !open()) continue;
    await go('auto');
  }
}
