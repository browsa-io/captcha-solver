// Prosopo Procaptcha, ported from Browsa's in-session solver. Since
// 22 Dec 2026 the widget is drawn in the page: an "I am human" checkbox in a shadow root under <prosopo-procaptcha>,
// and the challenge, when one is served, in a dialog in the same shadow tree. A trusted visitor passes on the tick
// (proof of work in the page). Otherwise: picture rounds ("Select all containing: horse", photos, Next), sent to
// ProsopoImageTask, and a slider puzzle (the piece fits one of several dark notches, at any height), sent to
// ProsopoSlideTask. Another challenge kind is reported, never guessed. "Not quite" (a failed challenge) means tick
// again at once. "Forbidden ... PROV-nn" with a disabled checkbox is Prosopo refusing this browser or address.
// Verdict, and the only pass signal: the widget's procaptcha-response field holds a token (about 1100 characters).
// Prosopo also draws the checkbox in its own frame (js.prosopo.io checkbox-frame.html; before 22 Dec 2026, and again
// on 24 Dec over an in-page placeholder): the page asks that frame to tick through the background's `anchor` relay,
// the frame answers "refused" when Prosopo disabled the box. The dialog and the token stay in the page.
import type { Ctx } from './main';
import { capture, report, solveTask } from '../lib/msg';
import { type Box, boxOf, click, clickBox, drag, idle, shows, sleep, visible } from '../lib/input';
import { deepAll, shadowOf } from '../lib/dom';
import { providerScripts } from '../lib/origin';

const BUDGET_S = 150;          // three picture rounds and a slide take 60 s and more (in-session, 20-23 Dec 2026)
const MAX_TICKS = 6;
const MAX_ROUNDS = 8;
const TOKEN_MIN = 40;
const DRAWN_WAIT_S = 6;        // photos load into an open grid for up to 6 s; a read of the placeholders fails the round
const INSTRUCTION = /select all (?:images )?(?:containing|with|of)(?: the following)?:?\s*(.+)/i;
const REFUSAL = /forbidden[\w :()]*?PROV-\d+|PROV-\d+|forbidden/i;
const NEXT = new Set(['next', 'submit', 'verify', 'done']);

export const isProsopoFrame = (u: string) => /^https:\/\/js\.prosopo\.io\/js\/checkbox-frame\.html/.test(u);
export const hosts = (doc: ParentNode = document) => deepAll<HTMLElement>('prosopo-procaptcha', doc);
const inside = (host: HTMLElement) => shadowOf(host) || host;
/** The words shown under `root` (the status line "Not quite", the instruction), through shadow roots, no style sheets. */
const words = (root: ParentNode) => [root, ...deepAll('*', root)].filter((e) => !/^(STYLE|SCRIPT)$/.test((e as Element).tagName || ''))
  .flatMap((e) => Array.from(e.childNodes).filter((n) => n.nodeType === 3).map((n) => (n.nodeValue || '').trim())).filter(Boolean).join(' ');
const text = (el: Element) => words(el).replace(/\s+/g, ' ');
const shown = (host: HTMLElement) => words(inside(host));

export function token(host: HTMLElement): number {
  const f = (host.closest('form') || document).querySelector<HTMLInputElement>('[name="procaptcha-response"]')
    || deepAll<HTMLInputElement>('[name="procaptcha-response"]', inside(host))[0];
  return String(f?.value || '').trim().length;
}

/** The widget's own accepted state: its response field holds a token. Nothing else counts. */
export const passed = (host: HTMLElement) => token(host) >= TOKEN_MIN;

export const checkbox = (host: HTMLElement) => deepAll<HTMLInputElement>('input[type="checkbox"]', inside(host))[0] || null;

/** Prosopo's own refusal ("Forbidden (FORBIDDEN:PROV-84)") on a disabled checkbox, else ''. */
export function refusal(host: HTMLElement): string {
  return refusedIn(inside(host));
}
const refusedIn = (root: ParentNode) => {
  const cb = deepAll<HTMLInputElement>('input[type="checkbox"]', root)[0];
  const m = cb && cb.disabled ? words(root).match(REFUSAL) : null;
  return m ? m[0] : '';
};
const frameIn = (host: HTMLElement) => deepAll<HTMLIFrameElement>('iframe', inside(host)).find((f) => isProsopoFrame(f.src)) || null;

/** The challenge dialog when it is open and on screen (an empty or closed one stays in the shadow tree). */
export function dialog(host: HTMLElement): HTMLElement | null {
  const open = (d: HTMLElement) => /challenge/i.test(d.getAttribute('aria-label') || '')
    && deepAll('img, canvas, button, .prosopo-puzzle-piece', d).some((x) => visible(x));
  // the pop-up placement puts the dialog in the page itself, outside the widget's shadow tree (prosopo.io demo, 25 Dec 2026)
  return deepAll<HTMLElement>('[role="dialog"]', inside(host)).find(open) || deepAll<HTMLElement>('[role="dialog"]').find(open) || null;
}

export function dialogKind(d: HTMLElement): 'image' | 'slide' | 'other' {
  const label = (d.getAttribute('aria-label') || '').toLowerCase();
  if (/image/.test(label) || INSTRUCTION.test(text(d))) return 'image';
  if (/puzzle|slide/.test(label) || /drag/i.test(text(d))) return 'slide';
  return 'other';
}

export function imageParts(d: HTMLElement) {
  let target = '';
  for (const n of deepAll('p, div, span, h1, h2', d)) {
    const m = text(n).match(INSTRUCTION);
    if (m) {
      target = m[1].split('If there are none')[0].trim().replace(/^[ .:]+|[ .:]+$/g, '');
      if (text(n).length < 120) break;
    }
  }
  const tiles = deepAll<HTMLElement>('[aria-pressed]', d).filter((t) => t.querySelector('img'));
  // Prosopo draws its controls as <button> or <div role="button"> at random: go by role and name
  const next = deepAll<HTMLElement>('button, [role="button"]', d)
    .filter((b) => NEXT.has((b.getAttribute('aria-label') || text(b)).trim().toLowerCase())).pop() || null;
  return { target, tiles, next };
}

export function slideParts(d: HTMLElement) {
  const piece = deepAll<HTMLElement>('.prosopo-puzzle-piece', d).find((n) => n.getAttribute('role') === 'application'
    || /draggable/i.test(n.getAttribute('aria-roledescription') || '')) || null;
  const png = (piece?.getAttribute('style') || '').match(/base64,([A-Za-z0-9+/=]+)/);
  return { piece, board: piece?.parentElement || null, png: png ? png[1] : '' };
}

const img = (t: HTMLElement) => t.querySelector('img');
const tileBox = (t: HTMLElement): Box => { const b = boxOf(t); return b[2] > 2 ? b : boxOf(img(t) || t); };
const drawn = (t: HTMLElement) => { const i = img(t); return !!i && i.complete && i.naturalWidth > 0; };

type Result = { solved: boolean; reason: string; rounds: number };

async function solve(ctx: Ctx, host: HTMLElement, refused: () => boolean): Promise<Result> {
  const t0 = performance.now();
  const secs = () => (performance.now() - t0) / 1000;
  const out = (solved: boolean, reason: string): Result => ({ solved, reason, rounds });
  let rounds = 0, ticks = 0, last = '', firstSt = '', busyAt = performance.now();
  while (secs() < BUDGET_S) {
    if (passed(host)) return out(true, 'solved');
    const d = dialog(host);
    if (!d) {
      if (refusal(host) || refused()) return out(false, 'refused_by_site');
      const cb = checkbox(host);
      const st = shown(host);
      if (!ticks) firstSt = st;
      // tick again when the widget put up its own notice ("Not quite"), or nothing happened for a while
      const notice = ticks > 0 && !!st && st !== firstSt;
      const due = ticks === 0 || (ticks < MAX_TICKS && (notice || performance.now() - busyAt > 10_000));
      if (!cb && due && frameIn(host)) {               // the checkbox is in Prosopo's frame: that frame ticks it
        void ctx.bg('anchor', { kind: 'prosopo', state: 'tick' });
        ticks++;
        busyAt = performance.now();
      } else if (cb && !cb.checked && due) {
        if (!shows(cb) && !shows(cb.parentElement)) { await sleep(0.6); continue; }
        cb.scrollIntoView({ block: 'center' });
        await idle(0.4, 1.0);
        await click(shows(cb) ? cb : cb.parentElement!);
        ticks++;
        busyAt = performance.now();
      }
      await sleep(0.5);
      continue;
    }
    busyAt = performance.now();
    const kind = dialogKind(d);
    if (kind === 'other') return out(false, 'other_puzzle');
    if (kind === 'slide') {
      const s = slideParts(d);
      const key = 'slide|' + s.png.slice(-40);
      if (!s.piece || !s.board || !s.png || key === last) { await sleep(0.6); continue; }
      if (rounds >= MAX_ROUNDS) return out(false, 'rounds');
      last = key;
      rounds++;
      report('prosopo', 'round', { n: rounds });
      s.board.scrollIntoView({ block: 'center' });
      await sleep(0.3);
      const area = boxOf(s.board), pb = boxOf(s.piece), k = window.devicePixelRatio || 1;
      const shot = await capture([area]);
      if (!shot || !shot[0]) return out(false, 'no_picture');
      const r = await solveTask('prosopo', { type: 'ProsopoSlideTask', image: shot[0], piece: s.png, pieceWidth: pb[2] * k, pieceHeight: pb[3] * k });
      if (r.errorId) return out(false, String(r.errorCode || 'api_error').toLowerCase());
      const x = Number(r.solution?.x), y = Number(r.solution?.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return out(false, 'bad_answer');
      // always drag, never "different puzzle": that brings a whole new challenge, which is all a wrong drag costs too
      const a = boxOf(s.piece), now = boxOf(s.board);
      await idle(0.3, 0.7);
      await drag([a[0] + a[2] / 2, a[1] + a[3] / 2], [now[0] + x / k + pb[2] / 2, now[1] + y / k + pb[3] / 2]);
      await sleep(1.5);
      continue;
    }
    const { target, tiles, next } = imageParts(d);
    const key = tiles.map((t) => (img(t)?.getAttribute('src') || '').slice(-40)).join('|');
    if (tiles.length < 4 || !next || key === last) { await sleep(0.6); continue; }
    if (rounds >= MAX_ROUNDS) return out(false, 'rounds');
    last = key;
    rounds++;
    report('prosopo', 'round', { n: rounds });
    tiles[0].scrollIntoView({ block: 'center' });
    for (let w = 0; w < DRAWN_WAIT_S / 0.3 && !tiles.every(drawn); w++) await sleep(0.3);
    await sleep(0.3);
    const boxes = tiles.map(tileBox);
    const images = await capture(boxes);
    if (!images || images.length !== boxes.length) return out(false, 'no_picture');
    const r = await solveTask('prosopo', { type: 'ProsopoImageTask', question: target || 'the named object', images });
    if (r.errorId) return out(false, String(r.errorCode || 'api_error').toLowerCase());
    const picks: number[] = Array.isArray(r.solution?.objects) ? r.solution.objects : [];
    for (const i of picks) {
      if (Number.isInteger(i) && tiles[i] && tiles[i].getAttribute('aria-pressed') !== 'true') { await clickBox(tileBox(tiles[i])); await idle(0.1, 0.3); }
    }
    await idle(0.2, 0.5);
    next.scrollIntoView({ block: 'nearest' });
    await click(next);
    await sleep(0.7);
  }
  return passed(host) ? out(true, 'solved') : out(false, 'timeout');
}

/** In Prosopo's checkbox frame: tick when the page's solve asks, say when Prosopo refused this browser. */
export function runProsopoFrame(ctx: Ctx) {
  ctx.on('anchor', async (m) => {
    if (m.kind !== 'prosopo' || m.state !== 'tick') return;
    const cb = deepAll<HTMLInputElement>('input[type="checkbox"]')[0];
    if (refusedIn(document)) { void ctx.bg('anchor', { kind: 'prosopo', state: 'refused' }); return; }
    if (!cb || cb.checked) return;
    await idle(0.4, 1.0);
    await click(shows(cb) ? cb : cb.parentElement || cb);
  });
}

export async function runProsopo(ctx: Ctx) {
  let busy = false, refused = false;
  ctx.on('anchor', (m) => { if (m.kind === 'prosopo' && m.state === 'refused') refused = true; });
  const pending = () => hosts().find((h) => !passed(h) && (visible(h) || !!dialog(h)));
  const go = async (why: 'auto' | 'button') => {
    const h = pending();
    if (busy || !h) return;
    busy = true;
    const t0 = performance.now();
    const anchor = boxOf(h);
    try {
      const may = await ctx.start('prosopo', why, { verified: providerScripts('prosopo'), anchor });
      if (!may.ok) return;
      refused = false;
      const r = await solve(ctx, h, () => refused);
      ctx.end('prosopo', r.solved ? 'solved' : 'failed', { reason: r.reason, rounds: r.rounds, seconds: (performance.now() - t0) / 1000, anchor });
    } finally {
      busy = false;
    }
  };
  ctx.onManual('prosopo', () => !!pending(), () => go('button'), () => { const h = pending(); return h ? boxOf(h) : null; });
  for (;;) {
    await sleep(0.8);
    if (busy || !ctx.cfg.auto || ctx.skipAuto('prosopo')) continue;
    if (pending()) await go('auto');
  }
}
