// Captchas with no provider of their own (0.4.0): a picture to click in order, a slider piece, a clip of spoken
// digits, a question in words, a picture of text. Nothing names them, so nothing here looks for them by itself: they
// run only when the person right-clicks the captcha and chooses "solve this captcha". What was right-clicked, and
// the page around it, say which kind it is (classify). The answer is put in like a hand would (clicks, one drag, keys);
// the site's own submit button is never pressed.
//   gclick     the picture and the page's own instruction to ClickOrderTask; the points clicked in order
//   gslider    the background and the piece to SliderGapTask (no model); the knob dragged by the gap's distance
//   gaudio     the clip to AudioTask; spoken digits typed as digits, anything else as heard
//   gquestion  the field's own question to TextCaptchaTask; the answer typed
//   text       a picture with an answer field: marked for the site (as the two-step right-click does) and solved by
//              the image-text solver
import type { Ctx } from './main';
import type { Kind } from '../lib/config';
import { canvasData, capture, solveTask } from '../lib/msg';
import { allowCapture, boxOf, clickBox, idle, sleep, slide, typeInto, visible } from '../lib/input';
import { imageSize } from '../lib/imgsize';
import { notify } from './notice';

export type Generic = 'gclick' | 'gslider' | 'gaudio' | 'gquestion' | 'text';
export interface Parts { kind: Generic; img?: HTMLImageElement; piece?: HTMLImageElement; knob?: HTMLElement;
  audio?: HTMLMediaElement; field?: HTMLInputElement | HTMLTextAreaElement; instruction?: string; question?: string }

const UP = 5;                                         // how far up from the right-clicked element its widget may reach
const ACTION = /\b(click|tap|select|press|choose)\b/i;
const KNOB = /handle|knob|thumb|slider|drag/i;
const MAX_AUDIO = 3 << 20;                            // the API's own limit

const hint = (el: Element) => ['id', 'class', 'aria-label', 'role'].map((a) => el.getAttribute(a) || '').join(' ');
const isField = (el: Element): el is HTMLInputElement | HTMLTextAreaElement =>
  el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && ['text', 'search', 'tel', 'number', ''].includes((el.getAttribute('type') || 'text').toLowerCase()));

function ancestors(el: Element, n = UP): Element[] {
  const out: Element[] = [];
  for (let p = el.parentElement; p && out.length < n; p = p.parentElement) out.push(p);
  return out;
}

/** The first ancestor (nearest first) holding an element that matches, and that element. */
function near<T extends Element>(el: Element, find: (scope: Element) => T | null | undefined, up = UP): T | null {
  for (const a of ancestors(el, up)) { const f = find(a); if (f) return f; }
  return null;
}

function knobIn(scope: Element): HTMLElement | null {
  for (const e of Array.from(scope.querySelectorAll<HTMLElement>('*'))) {
    if (/^(IMG|INPUT|TEXTAREA|BUTTON|A|SCRIPT|STYLE)$/.test(e.tagName)) continue;
    const cur = getComputedStyle(e).cursor;
    if (e.getAttribute('role') === 'slider' || KNOB.test(hint(e)) || /^(grab|move|ew-resize|col-resize)$/.test(cur)) return e;
  }
  return null;
}

/** The page's own words about what to click: its longest text near the picture that names the action. */
export function instructionNear(el: Element): string {
  for (const a of ancestors(el, 4)) {
    const w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT);
    let best = '';
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (/^(SCRIPT|STYLE)$/.test(n.parentElement?.tagName || '')) continue;
      const s = (n.nodeValue || '').replace(/\s+/g, ' ').trim();
      if (s.length > 12 && ACTION.test(s) && s.length > best.length) best = s;
    }
    if (best) return best.slice(0, 300);
  }
  return '';
}

/** How many things the instruction asks to click: "Click the red circle, then the blue square" is 2.
 * shortcut: "A, B and C" counts 2 ("and" also joins words inside one item's name); upgrade when a page needs it. */
export function itemCount(instruction: string): number {
  const body = instruction.replace(/^.*?\b(click|tap|select|press|choose)\b(\s+on)?/i, '');
  const n = body.split(/\s*(?:,|;|\bthen\b)\s*/i).filter((x) => x.trim() && !/^(and|then)$/i.test(x.trim())).length;
  return Math.min(6, Math.max(1, n));
}

const WORDS: Record<string, string> = { zero: '0', oh: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6',
  seven: '7', eight: '8', nine: '9' };
/** What a clip's transcript is typed as: spoken digits ("four seven one" or "4 7 1") as "471", other words as heard. */
export function audioAnswer(text: string): string {
  const toks = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (toks.length && toks.every((x) => /^\d+$/.test(x) || WORDS[x])) return toks.map((x) => WORDS[x] || x).join('');
  return toks.join(' ');
}

/** The question a field asks, in the page's own words: its label, else a question in its own hint, else the text
 * just before it. '' when there is none. */
export function questionFor(field: HTMLInputElement | HTMLTextAreaElement): string {
  const clean = (s: string | null | undefined) => (s || '').replace(/\s+/g, ' ').trim();
  const label = clean(field.labels && field.labels[0] ? field.labels[0].textContent : '');
  if (label) return label.slice(0, 600);
  const own = clean(field.getAttribute('aria-label') || field.getAttribute('placeholder'));
  if (own.includes('?')) return own.slice(0, 600);
  for (let p: Element | null = field.previousElementSibling; p; p = p.previousElementSibling) {
    const s = clean(p.textContent);
    if (s) return s.slice(0, 600);
  }
  return '';
}

/** Which generic captcha the right-clicked element belongs to, with its parts; null when it is none of them. */
export function classify(target: Element | null): Parts | null {
  if (!target) return null;
  const audioOf = (s: Element) => s.querySelector<HTMLMediaElement>('audio');
  const fieldOf = (s: Element) => Array.from(s.querySelectorAll('input, textarea')).find(isField) || null;
  const media = target.closest('audio') as HTMLMediaElement | null;
  if (media) {
    const field = near(media, fieldOf);
    return field ? { kind: 'gaudio', audio: media, field } : null;
  }
  if (target.tagName === 'IMG') {
    const img = target as HTMLImageElement;
    const knob = near(img, knobIn, 3);              // a slider's knob sits right by its picture
    const scope = knob && ancestors(img).find((a) => a.contains(knob));
    const piece = scope && Array.from(scope.querySelectorAll('img')).find((i) => i !== img);
    if (knob && piece) return { kind: 'gslider', img, piece, knob };
    const instruction = instructionNear(img);
    if (instruction) return { kind: 'gclick', img, instruction };
    const field = near(img, fieldOf);
    return field ? { kind: 'text', img, field } : null;
  }
  if (isField(target)) {
    const audio = near(target, audioOf);
    if (audio) return { kind: 'gaudio', audio, field: target };
    const img = near(target, (s) => s.querySelector('img'));
    if (img) return { kind: 'text', img, field: target };
    // a field's bare name ("Email", "City") is not a question
    const question = questionFor(target);
    return question.includes('?') || question.length >= 12 ? { kind: 'gquestion', field: target, question } : null;
  }
  return null;
}

/** A picture as base64: from a canvas when the page lets it be read, else a crop of the visible tab. */
async function picture(img: HTMLImageElement): Promise<string | null> {
  const viaCanvas = await canvasData(img, 'image/png');
  if (viaCanvas) return viaCanvas;
  img.scrollIntoView({ block: 'center' });
  await sleep(0.4);
  const shot = await capture([boxOf(img)]);
  return shot ? shot[0] : null;
}

/** The clip as base64: an inline clip, or one from the page's own address (a content script cannot read others'). */
async function clip(audio: HTMLMediaElement): Promise<string | null> {
  const src = audio.currentSrc || audio.src || audio.querySelector('source')?.src || '';
  try {
    if (src.startsWith('data:')) return src.split(',', 2)[1] || null;
    const u = new URL(src, location.href);
    if (u.protocol !== 'blob:' && u.origin !== location.origin) return null;
    const buf = await (await fetch(u.href)).arrayBuffer();
    if (!buf.byteLength || buf.byteLength > MAX_AUDIO) return null;
    const b = new Uint8Array(buf);
    let s = '';
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
    return btoa(s);
  } catch {
    return null;
  }
}

async function typeAnswer(field: HTMLInputElement | HTMLTextAreaElement, answer: string) {
  if (field.value) {
    const proto = field.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(field, '');
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }
  await typeInto(field as HTMLInputElement, answer);
}

type Done = { ok: true; answer: string } | { ok: false; reason: string };
const apiFail = (r: { errorCode?: string }): Done => ({ ok: false, reason: (r.errorCode || 'unreadable').toLowerCase() });

async function solveParts(p: Parts): Promise<Done> {
  const kind = p.kind as Kind;
  if (p.kind === 'gclick') {
    const img = p.img!;
    const body = await picture(img);
    const size = body && imageSize(body);
    if (!body || !size) return { ok: false, reason: 'no_picture' };
    const r = await solveTask(kind, { type: 'ClickOrderTask', image: body, order: p.instruction, count: itemCount(p.instruction!) });
    const pts: Array<[number, number]> = r.solution?.points || [];
    if (r.errorId || !pts.length) return apiFail(r);
    await idle(0.5, 1.0);                                // a person looks at the picture first
    for (const [x, y] of pts) {
      const b = boxOf(img);
      const cx = b[0] + x * b[2] / size[0], cy = b[1] + y * b[3] / size[1];
      await clickBox([cx - 3, cy - 3, 6, 6]);
      await idle(0.35, 0.8);
    }
    return { ok: true, answer: pts.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`).join(' ') };
  }
  if (p.kind === 'gslider') {
    // the larger picture is the background (the person may have right-clicked either)
    const area = (i: Element) => { const b = boxOf(i); return b[2] * b[3]; };
    const [bgImg, pieceImg] = area(p.img!) >= area(p.piece!) ? [p.img!, p.piece!] : [p.piece!, p.img!];
    const [bg, piece] = await Promise.all([picture(bgImg), canvasData(pieceImg, 'image/png')]);
    if (!bg || !piece) return { ok: false, reason: 'no_picture' };
    const b = boxOf(bgImg), pb = boxOf(pieceImg);
    const r = await solveTask(kind, { type: 'SliderGapTask', imageBackground: bg, imageSlice: piece, top: Math.max(0, pb[1] - b[1]),
      bgCssWidth: b[2], sliceCssWidth: pb[2], candidates: 1 });
    const dist = Number(r.solution?.distance);
    if (r.errorId || !Number.isFinite(dist)) return apiFail(r);
    await idle(0.3, 0.7);
    // shortcut: the knob is taken to move the piece 1:1 (true of the widgets seen); a scaled track would need its ratio
    allowCapture();
    await slide(p.knob!, Math.max(1, dist - (pb[0] - b[0])));
    return { ok: true, answer: String(Math.round(dist)) };
  }
  if (p.kind === 'gaudio') {
    const body = await clip(p.audio!);
    if (!body) return { ok: false, reason: 'no_picture' };
    const r = await solveTask(kind, { type: 'AudioTask', body, lang: 'en' });
    const answer = audioAnswer(String(r.solution?.text || ''));
    if (r.errorId || !answer) return apiFail(r);
    await typeAnswer(p.field!, answer);
    return { ok: true, answer };
  }
  if (p.kind === 'gquestion') {
    const r = await solveTask(kind, { type: 'TextCaptchaTask', comment: p.question });
    const answer = String(r.solution?.text || '').trim();
    if (r.errorId || !answer) return apiFail(r);
    await typeAnswer(p.field!, answer);
    return { ok: true, answer };
  }
  return { ok: false, reason: 'unsupported' };
}

/** The person chose "solve this captcha" on `target`. A picture with an answer field goes to `markText` (the
 * image-text solver, as if both had been marked by right-click). */
export async function solveThis(ctx: Ctx, target: Element | null,
  markText: (img: HTMLImageElement, field: HTMLInputElement | HTMLTextAreaElement) => Promise<void>) {
  const p = classify(target);
  if (!p || (p.img && !visible(p.img))) { notify({ reason: 'unsupported', manual: true }); return; }
  if (p.kind === 'text') { await markText(p.img!, p.field!); return; }
  const anchor = boxOf(p.img || p.field || p.audio!);
  const t0 = performance.now();
  const may = await ctx.start(p.kind, 'button', { anchor });
  if (!may.ok) return;
  const d = await solveParts(p).catch((): Done => ({ ok: false, reason: 'failed' }));
  const seconds = (performance.now() - t0) / 1000;
  if (d.ok) ctx.end(p.kind, 'typed', { rounds: 1, seconds, answer: d.answer, anchor });
  else ctx.end(p.kind, 'failed', { reason: d.reason, seconds, anchor });
}
