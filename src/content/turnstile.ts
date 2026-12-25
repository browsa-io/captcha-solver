// Cloudflare Turnstile and Cloudflare's full-page check ("Verify you are human"): both are the same frame from
// challenges.cloudflare.com. Most visits pass with no click; when the frame shows its checkbox, it is clicked like a
// hand, at most three times per frame. No API call and no credits: the browser itself is what Cloudflare judges.
// The frame keeps its widget in a closed shadow root, which the content script reads (read only).
//
// Which one: the tab's title on a full-page check is Cloudflare's ("Just a moment...") and the real page loads
// after a pass; a Turnstile widget sits in an ordinary page and says "Success!".
// The widget's verdict: its frame posts it to the page ("complete" with the token, or "fail"); the page's frame
// relays that to the widget frame. The frame's own markup no longer says: since 2026 its element ids are random.
import type { Ctx } from './main';
import { boxOf, click, clickBox, idle, setTrusted, shows, sleep, visible } from '../lib/input';
import { deepOne, deepAll } from '../lib/dom';
import { PROVIDER_FRAMES } from '../lib/origin';
import { report } from '../lib/msg';

export const isTurnstileFrame = (u: string) => PROVIDER_FRAMES.turnstile!(u);
const CHECK_TITLE = /just a moment|un instant|einen moment|un momento|um momento|attention required|checking your browser|ちょっと待|請稍候|请稍候/i;

export const checkPageTitle = (t: string) => CHECK_TITLE.test(t || '');
/** After a click on the check page: the next page is not a pass while it is the check again or Cloudflare's block page. */
export const checkNotPassed = (t: string) => checkPageTitle(t) || /access denied/i.test(t || '');

const noHash = (u: string) => String(u || '').split('#')[0];
/** A message the page got from a Turnstile frame: 'success' only for "complete" with a token, from Cloudflare. */
export function relayed(origin: string, d: any): '' | 'success' | 'fail' {
  if (origin !== 'https://challenges.cloudflare.com' || !d || d.source !== 'cloudflare-challenge') return '';
  if (d.event === 'complete') return typeof d.token === 'string' && d.token.length > 10 ? 'success' : '';
  return d.event === 'fail' || d.event === 'tokenExpired' ? 'fail' : '';
}

/** In every page frame: pass a Turnstile frame's verdict on to that frame (one listener, nothing read until then). */
export function watchTurnstileHost(ctx: Ctx) {
  window.addEventListener('message', (e) => {
    const ev = relayed(e.origin, e.data);
    if (!ev) return;
    const f = deepAll<HTMLIFrameElement>('iframe').find((x) => x.contentWindow === e.source);
    if (f) void ctx.bg('anchor', { kind: 'turnstile', state: JSON.stringify({ ev, url: noHash(f.src) }) });
  });
}

let host: '' | 'success' | 'fail' = '';           // the verdict the page got from this frame

function state(): 'checkbox' | 'success' | 'fail' | 'working' | 'none' {
  if (host) return host;
  const ok = deepOne('#success');
  if (ok && visible(ok)) return 'success';
  for (const id of ['#fail', '#expired', '#timeout']) {
    const e = deepOne(id);
    if (e && visible(e)) return 'fail';
  }
  const box = checkbox();
  if (box) return 'checkbox';
  const v = deepOne('#verifying');
  return v && visible(v) ? 'working' : 'none';
}

function checkbox(): HTMLElement | null {
  const inputs = deepAll<HTMLInputElement>('input[type="checkbox"]');
  const i = inputs.find((x) => shows(x) || shows(x.closest('label')));
  if (!i) return null;
  const label = i.closest('label');
  return (shows(i) ? i : label) as HTMLElement | null;
}

export async function runTurnstile(ctx: Ctx) {
  let kind: 'cfchallenge' | 'turnstile' = checkPageTitle(ctx.title) ? 'cfchallenge' : 'turnstile';
  // the tab's title can still be empty when the frame starts: ask again while the checkbox is up
  const refresh = async () => { const w = await ctx.bg<{ title?: string }>('whereAmI'); if (w && w.title) kind = checkPageTitle(w.title) ? 'cfchallenge' : 'turnstile'; };
  ctx.on('anchor', (m) => {
    if (m.kind !== 'turnstile') return;
    try { const s = JSON.parse(m.state); if (s.url === noHash(location.href)) host = s.ev; } catch { /* not ours */ }
  });
  let clicks = 0;
  let busy = false;
  const t0 = performance.now();
  const go = async (why: 'auto' | 'button') => {
    if (busy) return;
    const box = checkbox();
    if (!box) return;
    busy = true;
    try {
      const may = await ctx.start(kind, why, { verified: true });
      if (!may.ok) return;
      clicks++;
      await idle(0.8, 1.8);                          // a person reads the box before clicking it
      // a refused debugger call (frame position not known yet on a busy page) turns Trusted input off for the frame;
      // a script-made click is ignored here, so each click asks for it again
      setTrusted(ctx.cfg.trustedInput);
      const b = boxOf(box);
      // the visible square, not the whole label: the left part of the widget
      if (box.tagName === 'LABEL') await clickBox([b[0], b[1], Math.min(b[2], 28), b[3]]);
      else await click(box);
      if (kind === 'cfchallenge') report(kind, 'round', { n: clicks });   // the next page's verdict names the clicks
      const t1 = performance.now();
      while (performance.now() - t1 < 12_000) {
        await sleep(0.4);
        const s = state();
        if (s === 'success') {
          // the check page passes only when the real page loads (main.ts pagePassed); this frame then goes away
          if (kind === 'cfchallenge') {
            await sleep(15);
            ctx.end(kind, 'failed', { reason: 'timeout', rounds: clicks, seconds: (performance.now() - t0) / 1000 });
            return;
          }
          ctx.end(kind, 'solved', { rounds: clicks, seconds: (performance.now() - t0) / 1000 });
          return;
        }
        if (s === 'fail') break;
        if (s === 'checkbox' && performance.now() - t1 > 6000) break;      // not taken (a busy page can take 4 s to react)
      }
      if (clicks >= 3 || why === 'button') {
        ctx.end(kind, 'failed', { reason: state() === 'fail' ? 'refused_by_site' : 'not_taken', rounds: clicks,
          seconds: (performance.now() - t0) / 1000 });
      }
    } finally {
      busy = false;
    }
  };
  ctx.onManual('turnstile', () => !!checkbox(), async () => { await refresh(); return go('button'); });
  for (;;) {
    await sleep(1.0);
    if (busy || clicks >= 3 || !ctx.cfg.auto || !ctx.cfg.autoTypes[kind]) continue;
    if (checkbox()) await refresh();
    if (ctx.skipAuto(kind)) continue;
    if (performance.now() - t0 < 2500) continue;     // Cloudflare decides most visits by itself first
    if (checkbox()) await go('auto');
  }
}
