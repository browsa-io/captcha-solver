// Settings, kept in chrome.storage.local. The automation build ships them in automation.json (read once, at
// install or start) so a Puppeteer / Playwright / Selenium run needs no clicks in the popup.

import type { GlyphName } from './glyphs';

export type Kind = 'recaptcha' | 'text' | 'geetest' | 'awswaf' | 'hcaptcha' | 'turnstile' | 'cfchallenge' | 'altcha'
  | 'presshold' | 'datadome'
  // 0.3.0: every family Browsa's engine solves, each with its own switch (listed per browser once measured)
  | 'rcaudio' | 'gt4match' | 'gt4gobang' | 'gt4icon' | 'gt4nine' | 'gt4svg' | 'tcslide' | 'tcclick' | 'ydslide'
  | 'ydinference' | 'ydicon' | 'dxrotate' | 'mtcaptcha' | 'cutcaptcha' | 'cybersiara'
  // 0.4.0: captchas with no provider of their own, solved only when the person right-clicks them ("solve this")
  | 'gclick' | 'gslider' | 'gaudio' | 'gquestion'
  // Shumei slider (added after 0.5.x)
  | 'smslide'
  | 'lemin'
  | 'arcaptcha'
  | 'captchafox'
  // built and measured; the first five are listed in Chrome since 0.6.2, IconCaptcha stays off (Chrome for Testing headless, the live service, the vendors' own demos, 16 of 16 each, 0 wrong verdicts, no form sent, 27-28 Dec 2026): Shumei slide-to-the-end median 7.7 s, captcha.eu 6.0 s, TrustCaptcha 6.4 s, Private Captcha 31.4 s (its proof of work, on a heavily loaded Mac), Dingxiang slide 31.7 s (SliderGapTask, 0.008 credits a solve). IconCaptcha waits for the API's IconCaptchaTask.
  | 'privatecaptcha' | 'trustcaptcha' | 'captchaeu' | 'smauto' | 'dxslide' | 'iconcaptcha'
  | 'friendly'
  | 'prosopo'
  | 'yandex'
  | 'arkose'
  | 'gt4word' | 'gt4phrase';

export interface KindInfo {
  name: string;
  glyph: GlyphName;        // the small neutral picture of what the puzzle looks like (src/lib/glyphs.ts)
  mark?: string;           // file in marks/ (static/marks): the provider's own icon, shown instead of the glyph
  credits: boolean;        // a solve calls Browsa's API (and is billed); false: solved in the page alone, free
  trusted?: boolean;       // needs "Trusted input" (real pointer events through the browser's debugger)
  manual?: boolean;        // never found by itself: only the person's right-click ("solve this captcha") starts it
}

export const KIND_INFO: Record<Kind, KindInfo> = {
  recaptcha: { name: 'reCAPTCHA', glyph: 'box', mark: 'recaptcha.png', credits: true },
  text: { name: 'Image text', glyph: 'text', credits: true },
  geetest: { name: 'GeeTest', glyph: 'slider', mark: 'geetest-mark.png', credits: true },
  awswaf: { name: 'AWS WAF', glyph: 'puzzle', mark: 'aws.png', credits: true },
  hcaptcha: { name: 'hCaptcha', glyph: 'click', mark: 'hcaptcha.png', credits: true },
  // the checkbox ignores script-made clicks (10 Dec: a DOM click never moved the widget, a trusted one did), so it needs Trusted input
  turnstile: { name: 'Turnstile', glyph: 'box', mark: 'cloudflare.svg', credits: false, trusted: true },
  cfchallenge: { name: 'Cloudflare check', glyph: 'box', mark: 'cloudflare.svg', credits: false, trusted: true },
  altcha: { name: 'ALTCHA', glyph: 'box', mark: 'altcha.svg', credits: false },
  // Chrome only: Trusted input is chrome.debugger, which Firefox does not give add-ons. Listed, it solves when Trusted
  // input is on; otherwise the page shows the one-line needs_trusted notice ("needs Trusted input (Options)")
  presshold: { name: 'Press & hold', glyph: 'hold', mark: 'human.svg', credits: false, trusted: true },
  // solved in the page (knob to the end target, no API call); DataDome refuses script-made pointer events
  datadome: { name: 'DataDome slider', glyph: 'slider', mark: 'datadome.png', credits: false, trusted: true },
  rcaudio: { name: 'reCAPTCHA audio', glyph: 'audio', mark: 'recaptcha.png', credits: true },
  gt4match: { name: 'GeeTest IconCrush', glyph: 'puzzle', mark: 'geetest-mark.png', credits: true },
  gt4gobang: { name: 'GeeTest gobang', glyph: 'puzzle', mark: 'geetest-mark.png', credits: true },
  gt4icon: { name: 'GeeTest icons', glyph: 'click', mark: 'geetest-mark.png', credits: true },
  gt4nine: { name: 'GeeTest nine photos', glyph: 'click', mark: 'geetest-mark.png', credits: true },
  gt4svg: { name: 'GeeTest shapes', glyph: 'click', mark: 'geetest-mark.png', credits: true },
  tcslide: { name: 'Tencent slide', glyph: 'slider', mark: 'tencent-cloud.png', credits: true },
  tcclick: { name: 'Tencent click', glyph: 'click', mark: 'tencent-cloud.png', credits: true },
  ydslide: { name: 'NetEase slide', glyph: 'slider', mark: 'netease-yidun.png', credits: true },
  ydinference: { name: 'NetEase tile swap', glyph: 'puzzle', mark: 'netease-yidun.png', credits: true },
  ydicon: { name: 'NetEase icons', glyph: 'click', mark: 'netease-yidun.png', credits: true },
  dxrotate: { name: 'Dingxiang rotate', glyph: 'rotate', mark: 'dingxiang.png', credits: true },
  mtcaptcha: { name: 'MTCaptcha', glyph: 'text', mark: 'mtcaptcha.svg', credits: true },
  cutcaptcha: { name: 'Cutcaptcha', glyph: 'slider', mark: 'cutcaptcha.svg', credits: true, trusted: true },   // its check takes only real input (22 Nov: DOM events never got past the box)
  cybersiara: { name: 'CyberSiARA', glyph: 'slider', mark: 'cybersiara.svg', credits: true },
  gclick: { name: 'Click in order', glyph: 'click', credits: true, manual: true },
  gslider: { name: 'Slider puzzle', glyph: 'slider', credits: true, manual: true },
  gaudio: { name: 'Audio digits', glyph: 'audio', credits: true, manual: true },
  gquestion: { name: 'Question in words', glyph: 'text', credits: true, manual: true },
  smslide: { name: 'Shumei slide', glyph: 'slider', mark: 'shumei.png', credits: true },
  lemin: { name: 'Lemin', glyph: 'slider', mark: 'lemin.png', credits: true },
  arcaptcha: { name: 'ARCaptcha', glyph: 'click', mark: 'arcaptcha.png', credits: true },
  captchafox: { name: 'CaptchaFox', glyph: 'box', mark: 'captchafox.svg', credits: false },
  privatecaptcha: { name: 'Private Captcha', glyph: 'box', credits: false },
  trustcaptcha: { name: 'TrustCaptcha', glyph: 'box', credits: false },
  captchaeu: { name: 'captcha.eu', glyph: 'box', credits: false },
  smauto: { name: 'Shumei slide to the end', glyph: 'slider', mark: 'shumei.png', credits: false },
  dxslide: { name: 'Dingxiang slide', glyph: 'slider', mark: 'dingxiang.png', credits: true },
  iconcaptcha: { name: 'IconCaptcha', glyph: 'click', credits: true },
  friendly: { name: 'Friendly Captcha', glyph: 'box', mark: 'friendly-captcha.png', credits: false },
  prosopo: { name: 'Prosopo Procaptcha', glyph: 'click', mark: 'prosopo.png', credits: true, trusted: true },   // only Trusted input passes (26 Dec: 15 of 16 with it)
  yandex: { name: 'Yandex SmartCaptcha', glyph: 'text', mark: 'yandex-smartcaptcha.png', credits: true },
  arkose: { name: 'Arkose', glyph: 'rotate', mark: 'arkose.png', credits: true },
  gt4word: { name: 'GeeTest words', glyph: 'click', mark: 'geetest-mark.png', credits: true },
  gt4phrase: { name: 'GeeTest phrases', glyph: 'click', mark: 'geetest-mark.png', credits: true },
};
export const KINDS = Object.keys(KIND_INFO) as Kind[];

export interface Config {
  apiKey: string;
  apiBase: string;
  enabled: boolean;
  auto: boolean;                      // solve as soon as a captcha shows; off = the Solve button only
  types: Record<Kind, boolean>;
  skip: string[];                     // hosts never touched (a host also skips its subdomains)
  textSites: string[];                // hosts where picture-text captchas are solved without a click (the person said yes)
  textNo: string[];                   // hosts where the person said no to that question (not asked again)
  trustedInput: boolean;              // Chrome: pointer and keys through chrome.debugger (isTrusted events)
  submitText: boolean;                // image text: press Enter after typing (off: the page's own form flow)
  audioFirst: boolean;                // reCAPTCHA: go to the audio challenge from the first round (measuring only; no control)
  autoTypes: Record<Kind, boolean>;   // per type: solve by itself (when `auto` is on); off = that type waits for Solve
  siteMode: 'all' | 'allow';          // 'allow': only the hosts in `only` are touched
  only: string[];                     // the allow list (a host also allows its subdomains)
  retries: number;                    // extra tries after a solve that failed (0 to 3)
  retryDelay: number;                 // seconds before each extra try (1 to 60)
  button: ButtonPos;                  // where the in-page Solve button shows when a captcha waits for a click
  custom: Record<string, CustomText>; // host -> a picture captcha the person pointed out (right-click)
}

export type ButtonPos = 'beside' | 'top-right' | 'bottom-right' | 'bottom-left' | 'off';
export const BUTTON_POS: ButtonPos[] = ['beside', 'top-right', 'bottom-right', 'bottom-left', 'off'];
/** CSS selectors of a picture captcha and its answer field, as the person marked them on a site. */
export interface CustomText { img: string; input: string }
export const RETRIES_MAX = 3;
export const RETRY_DELAY: [number, number] = [1, 60];

declare const __API_BASE__: string;
declare const __AUTOMATION__: boolean;
declare const __TARGET__: string;

export const IS_AUTOMATION = typeof __AUTOMATION__ === 'boolean' ? __AUTOMATION__ : false;
export const TARGET = typeof __TARGET__ === 'string' ? __TARGET__ : 'chrome';
export const IS_FIREFOX = TARGET === 'firefox';

// Types are on by default only once they reached the bar through the extension itself: at least 15 attempts on
// fresh challenges, at least 90% accepted by the site's or the provider's own server. The rest ship off and
// unlisted; Options ("Not ready yet") can switch them on. Measured rows: README "Measured".
//
// 0.2.0's six types keep their 0.2.0 lists (image text listed again on 22 Nov: Chrome 14 of 15, Firefox 15 of 15).
// 0.3.0 (22 Nov 2026, Chrome headless, the live service): GeeTest v4 IconCrush, gobang, nine photos and matching
// shape; Tencent slide and click; NetEase Yidun slide, swap and icons; Dingxiang rotate; MTCaptcha; Cutcaptcha
// (Trusted input). Off, with their numbers: GeeTest v4 icons (14 of 16), hCaptcha
// (14 of 15 headless, but 4 of 7 in a window, where it serves scenes the service fails on),
// CyberSiARA (14 of 14, but only 14 of 30 visits showed the letters: under 15 attempts), Press & hold (the check
// never appeared to the measuring connection), the reCAPTCHA audio fallback (12 of 12, but Google showed a picture
// challenge in only 12 of 27 visits: under 15 attempts).
//
// The list is per browser, because the measuring is. Firefox lists a type only when a 5-attempt check passed 5 of
// 5 there. Not in Firefox: reCAPTCHA and AWS WAF (0.2.0: under the bar / no puzzle shown), and with them the audio
// fallback; Cutcaptcha (needs Trusted input, which Firefox does not have).
// (Tencent's demo did not open its puzzle in 0.3.0's Firefox check; it does since 0.4.1's, and GeeTest v4's puzzles
// were refused only to the harness's WebDriver flag, see 0.4.2 below.)
//
// 0.4.0 (9 Dec 2026): the right-click kinds (never started by themselves) have their own bar, at least 8 of 10 on
// Browsa's own lab pages (captcha-check.browsa.io/lab, whose server knows the answer). Chrome headless: the slider
// passed 10 of 10 (SliderGapTask, no model), click in order 10 of 10 and audio digits 9 of 10 (the live service).
// (Question in words was measured later, on its own lab page: see MEASURED.)
//
// 0.4.1 (10 Dec 2026, Firefox 162 headless in a Linux container, the live service): the three right-click kinds
// on the same lab pages: slider 14 of 14 (after a fix: a page's setPointerCapture threw on the add-on's
// pointer events), click in order 10 of 10, audio digits 8 of 10. Tencent slide 6 of 6 and click 5 of 5 (the
// demo shows no puzzle on some visits: not attempts). Still off: GeeTest v4 IconCrush, gobang, nine
// photos and matching shape 0 of 3 each (stopped there; GeeTest's demo answers "Captcha Forbidden" to a driven Firefox, also to a right
// answer made with real input, so it cannot be measured this way); reCAPTCHA 0 of 5 (up to 14 rounds each, none accepted);
// its audio fallback and the AWS WAF captcha were not served to this Firefox (refused / no puzzle).
//
// 0.4.2 (10 Dec 2026): the 0.4.1 GeeTest v4 numbers above were the harness's, not the add-on's: geckodriver makes
// navigator.webdriver true and GeeTest's demo then refuses every answer ("Captcha Forbidden"), a stock Firefox too.
// With the harness giving that flag its ordinary answer (false) a stock Firefox is accepted, and the add-on passed:
// IconCrush 15 of 15, gobang 14 of 15 (the miss: the widget never opened), nine photos 15 of 15, matching shape
// 15 of 15. reCAPTCHA is 9 of 11 with the same harness (Google answered some rounds with its noisy pictures and
// kept re-serving them): under the bar, still off in Firefox.
// Looked at again with per-round tracing (043): Firefox 1 of 4, Chrome on the same connection and day 5 of 8; clicks matched
// the answers, Google chained 4x4 rounds to both and drew noisy tiles in both. Still off in Firefox.
// The pointer-capture fix runs only before the right-click slider's drag. With it on every Firefox solve, the kinds
// already listed scored lower in the same driven Firefox in a Linux container on 10 Dec (5 attempts each: GeeTest v3
// 4, v4 5, image text 2, ALTCHA 5, MTCaptcha 5, Yidun slide 3, swap 5, icons 3; the image-text failures were the demo's
// picture not loading or its verdict not read, not the typing; Dingxiang was not served). With it removed from them:
// image text 5, Yidun slide 5, Yidun icons 5; slider 5, Tencent slide 5 and click 5. They stay listed on their
// earlier 5-of-5 Firefox checks; the container's lower runs are recorded here, not hidden.
//
// 0.5.0 (22 Dec 2026, Chrome for Testing headless, the live service, the vendors' demos, counted on the widget's own
// pass state: no demo form was pressed): hCaptcha 18 of 18 (17.4 s), the reCAPTCHA audio fallback 15 of 15 (16.2 s,
// forced to audio first by a harness-only setting), GeeTest v4 icons 15 of 15 (31.6 s). Chrome only: none of the three
// was measured in Firefox, so they wait there (NOT_YET_IN_FIREFOX). Still off, with their numbers: CyberSiARA 14 of 14
// (the vendor's device check showed the letters in 14 of 52 visits: under 15 attempts), reCAPTCHA Enterprise v2 through
// the recaptcha kind 12 of 15 (that kind was already on, from the standard demo), Press & hold (needs Trusted input:
// not run headless). Known risk: hCaptcha was weaker in a window (4 of 5 and 0 of 3 on 22 Nov, before the service
// stopped billing a scene family it cannot answer); not re-measured in a window.
// Shumei slide (24 Dec 2026, Chrome for Testing headless, the live service, the vendor's demo): 16 of 16 accepted by the
// widget's own state and Shumei's server (fverify PASS), median 18 s, no wrong verdicts. Chrome only until measured in Firefox.
// Shumei slide in Firefox 162 (24 Dec 2026, headless, same demo, widget's own state, no form): 15 of 16 accepted, 0 wrong verdicts, median 12.5 s (the miss: the answer was not read).
// Lemin (24 Dec 2026, Chrome for Testing headless, the live service, Lemin's own page, counted on the widget's own
// accepted state, no form used): 16 of 16 accepted, 0 wrong verdicts, solve median 14.9 s. Chrome only (not run in Firefox).
// ARCaptcha (24 Dec 2026, Chrome for Testing headless, the live service, the vendor's own demo, nothing submitted):
// 16 of 16 accepted by the widget's own state (tick, pop-up gone, token), 0 wrong verdicts, median 46.7 s from the
// load (up to 4 rounds; 3 visits needed a second try). Chrome only: not measured in Firefox.
// Yandex SmartCaptcha text task (24 Dec 2026, Chrome for Testing headless, Yandex's own demo, Argentina home address, nothing
// submitted): 16 of 16 accepted by the widget's own token, 0 wrong verdicts, median 29 s; 7 passed on the first picture, the
// rest were misreads of curved words (one visit needed 8 pictures and a second tick). Chrome only.
// Lemin and ARCaptcha in Firefox 162 (24 Dec 2026, headless, the live service, same pages, widget's own state, no form): Lemin 15 of 16
// (the miss: network_error), ARCaptcha 15 of 16 (the miss: rejected twice); 0 wrong verdicts, each accepted attempt has its solve logged.
// Friendly Captcha (24 Dec 2026, Chrome for Testing headless, the vendor's own playground, widget's own done state, no form): 15 of 16 (v1 7 of 8, the miss the harness's browser hanging before the page; v2 8 of 8), 0 wrong verdicts, solve median 3.8 s, no API call.
// hCaptcha in Firefox 162 (25 Dec 2026, headless, the live service, the vendor's demo, widget's own pass state, no form, load under 25):
// 16 of 16 accepted, 0 wrong verdicts, median 16 s. GeeTest v4 icons in the same Firefox: 12 of 16 (4 timeouts after 3-4 wrong rounds), still off.
// Friendly Captcha in Firefox 162 (24 Dec 2026, headless, same playground): 16 of 16 (v1 8, v2 8), 0 wrong verdicts, median about 8 s.
// Press & hold on this Mac (28 Dec 2026, Chrome for Testing headless, the owner's Mac's own address, Walmart's block page after a home visit): every hold refused whatever its shape: the add-on 0 of 2 visits (4 holds), press_hold.py's own shape over raw CDP 0 of 2 (4 holds), a fixed 12-13 s hold 0 of 1 (2 holds); the bar filled every time (2.3-8.2 s), so the refusal is this browser and address, not the hold (harness/presshold-control.mjs).
const MEASURED: Kind[] = ['recaptcha', 'text', 'geetest', 'awswaf', 'altcha',
  'hcaptcha', 'rcaudio', 'gt4icon',
  'gt4match', 'gt4gobang', 'gt4nine', 'gt4svg', 'tcslide', 'tcclick', 'ydslide', 'ydinference', 'ydicon', 'dxrotate',
  'mtcaptcha', 'cutcaptcha', 'gslider', 'gclick', 'gaudio', 'smslide', 'lemin', 'arcaptcha', 'friendly', 'yandex',
  // Turnstile (24 Dec 2026, Chrome for Testing headless with nothing attached, Trusted input, Cloudflare's forced-interactive test key): 15 of 15 clicks accepted by the widget, 0 wrong, median 5.6 s (3 visits passed with no click: not counted)
  'turnstile',
  // CaptchaFox (25 Dec 2026, Chrome for Testing headless, the live service, the vendor's own page, widget's own accepted state, no form, load under 25): 16 of 16, 0 wrong verdicts, median 10.5 s. Chrome only.
  'captchafox',
  // GeeTest v4 phrase (25 Dec 2026, Chrome for Testing headless, the live service, GeeTest's v4 demo, its server's /demo/login verdict, load under 25): 16 of 16, 0 wrong verdicts, solve median 28 s (15 passed on the first picture). Chrome only. The word kind stayed off: 6 of 8, then out of reach.
  'gt4phrase',
  // GeeTest v4 words (28 Dec 2026, Chrome for Testing headless, the live service, GeeTest's v4 demo, widget's own pass state, no form, two batches of 8, 40 s apart): 15 of 16, 0 wrong verdicts (the miss: no pass after 4 rounds), solve median 36.9 s. Chrome only. GeeTest's verify answer was captured for 10 of 16 visits (one showed only a refused round before the pass).
  'gt4word',
  // Arkose (25 Dec 2026, Chrome for Testing headless, the live service, Arkose's own demo with its two non-production keys, the game's own completion screen, no form, load under 25): arrows (rocks) 16 of 16, median 23.3 s; tile (rotated) 16 of 16, median 15.9 s; 0 wrong verdicts (2 loads where Arkose's game frame never appeared not counted). Chrome only.
  'arkose',
  // Prosopo Procaptcha (26 Dec 2026, Chrome, Trusted input only): 15 of 16, 0 wrong verdicts. Chrome only.
  'prosopo',
  // Private Captcha, TrustCaptcha, captcha.eu (widget mode), Shumei slide to the end, Dingxiang slide (27 Dec 2026, Chrome for Testing headless, the live service, the vendors' own pages, widget's own pass state, no form, load under 25): 16 of 16 each, 0 wrong verdicts; medians 31.4 s, 6.4 s, 6.0 s, 7.7 s, 31.7 s. Chrome only (not measured in Firefox).
  'privatecaptcha', 'trustcaptcha', 'captchaeu', 'smauto', 'dxslide',
  // Question in words (28 Dec 2026, headless, the live service, Browsa's own lab page captcha-check.browsa.io/lab/question, its server's verdict after Submit): Chrome for Testing 16 of 16, Firefox 162 16 of 16, 0 wrong verdicts, medians 7.4 s and 8.2 s.
  'gquestion',
  // IconCaptcha (28 Dec 2026, Chrome for Testing headless, the live service, the vendor's own demo, no form, no proxy): 16 of 16 accepted, 0 wrong verdicts or clicks (the demo server's replies), 0 declines, median 10.3 s; Firefox 162 headless 16 of 16, 0 wrong (widget's own state), median 9.6 s.
  'iconcaptcha',
  // DataDome slider (28 Dec 2026, a Browsa cloud browser of the Phantom family, Linux, 4 cores, no proxy, the add-on's Chrome build with Trusted input, the product's own captcha solving off, datadome.co, DataDome's own verdict: the page loads without its captcha frame, cookie set): 16 of 16, 0 wrong verdicts, median 11.8 s, no API call. Chrome only (needs Trusted input). Not reachable from the measuring Mac (0 of 8 before).
  'datadome',
  // CyberSiARA letters (28 Dec 2026, the live service, the vendor's own demo, no form, the vendor server's own SubmitCaptchInfo "success"): 16 of 16 accepted, 0 wrong verdicts; the 16 attempts were gathered over about 95 visits because the vendor shows its letters on a minority of visits (14 on a local headless Chrome, the last 2 in a Browsa cloud browser of the Phantom family, no proxy, the product's own captcha solving off). Chrome only (not measured in Firefox).
  'cybersiara',
  // Press & hold (29 Dec 2026, Browsa cloud browser, Trusted input, built-in residential addresses, a store's block page after a home-page visit, the
  // vendor's own verdict: the page behind loads and stays): 16 of 16 holds accepted, 0 wrong verdicts, median 26 s (4 needed the second hold).
  // Counted only on addresses the store trusts (home page loads clean and gives its server cookie). On an address it already doubts
  // (data-centre, a listed proxy) it refuses nearly every hold, 1 of 9, and the add-on reports those as failed.
  'presshold',
];
// Yandex SmartCaptcha and CaptchaFox in Firefox 162 (25 Dec 2026, headless, the live service, the vendors' own pages, widget's own accepted state, no form, load under 25): Yandex 16 of 16, 0 wrong verdicts, median 21.3 s; CaptchaFox 16 of 16, 0 wrong verdicts, median 9.5 s.
// GeeTest v4 icons in Firefox 162 (25 Dec 2026, headless, the live service, GeeTest's v4 demo, /demo/login verdict, load under 25, the prompt that lists every icon first): 15 of 16 (the miss: timeout after 4 rounds), 0 wrong verdicts, solve median 34 s.
// Private Captcha, TrustCaptcha, captcha.eu (widget mode), Shumei slide to the end in Firefox 162 (28 Dec 2026, headless, the live service, the vendors' own pages, widget's own pass state, no form): 16 of 16 each, 0 wrong verdicts; medians 20.8 s, 6.2 s, 5.8 s, 8.3 s.
// Dingxiang slide in Firefox 162 (28 Dec 2026, headless, the live service, the vendor's own demo, its server's slide check, no form, load 25): 16 of 16 accepted, 0 wrong verdicts, median 32 s (2 visits showed no puzzle and a 17th visit had no widget pass at 90 s; none counted among the 16).
// Arkose arrows in Firefox 162 (28 Dec 2026, headless, the live service, Arkose's own demo, the game's own completion screen, no form): 15 of 16 accepted, 0 wrong verdicts, median 29 s (the 4 slowest solves ran while the test Mac was overloaded; the miss: the game never opened; a 17th visit showed no game and is not counted). GeeTest v4 phrases in the same Firefox: 5 of 9, 2 puzzles never opened, 2 browser starts failed under load; stays off.
// reCAPTCHA picture grid in Firefox (28 Dec 2026, a Browsa cloud Firefox with this add-on in a saved profile, no proxy: the browser's own datacenter address, headless, the live service, Google's own demo, widget's own ticked state and token, no form): 16 of 16 accepted, 0 wrong verdicts, solve median 13.9 s (one slow solve of 159.7 s, the rest 11 to 26 s). 
// reCAPTCHA audio fallback in Firefox (28 Dec 2026, a Browsa cloud Firefox, no proxy: the browser's own datacenter address, headless, the live service, Google's own demo, widget's own ticked state and token, no form, audio first): 16 of 16 accepted, 0 wrong verdicts, median 16.6 s (the clip is read as a Blob: the ArrayBuffer of Firefox's page-side response throws); the picture kind re-checked after the change: 4 of 4.
// GeeTest v4 words in Firefox 162 (28 Dec 2026, headless, the live service, GeeTest's v4 demo, /demo/login verdict, no proxy, load 3 to 17): 15 of 16 accepted, 0 wrong verdicts, median 42.9 s (the miss: timeout after 4 rounds)
const NOT_YET_IN_FIREFOX: Kind[] = ['awswaf', 'cutcaptcha', 'turnstile', 'gt4phrase', 'prosopo', 'datadome', 'cybersiara', 'presshold'];

// Types shown in the panel and named in the store texts. A type joins this list only after it passed (see above);
// the others keep their code, stay off and read as "not supported yet" to the person.
export const LISTED: Kind[] = MEASURED.filter((k) => !(IS_FIREFOX && NOT_YET_IN_FIREFOX.includes(k)));
export const listed = (k: Kind) => LISTED.includes(k);
export const DEFAULT_TYPES = Object.fromEntries(KINDS.map((k) => [k, LISTED.includes(k)])) as Record<Kind, boolean>;

export const DEFAULTS: Config = {
  apiKey: '',
  apiBase: typeof __API_BASE__ === 'string' ? __API_BASE__ : 'https://captcha.browsa.io',
  enabled: true,
  auto: true,
  types: { ...DEFAULT_TYPES },
  skip: [],
  textSites: [],
  textNo: [],
  trustedInput: false,
  submitText: false,
  audioFirst: false,
  autoTypes: Object.fromEntries(Object.keys(KIND_INFO).map((k) => [k, true])) as Record<Kind, boolean>,
  siteMode: 'all',
  only: [],
  retries: 1,
  retryDelay: 3,
  button: 'beside',
  custom: {},
};

const hostList = (v: unknown, base: string[]) =>
  Array.isArray(v) ? [...new Set(v.map((h) => String(h).trim().toLowerCase().replace(/^\*\./, '')).filter(Boolean))].slice(0, 500) : base;

const clampInt = (v: unknown, lo: number, hi: number, base: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : base;
};
const boolMap = (v: unknown, base: Record<Kind, boolean>) => {
  const out = { ...base };
  if (v && typeof v === 'object') for (const k of KINDS) if (typeof (v as any)[k] === 'boolean') out[k] = (v as any)[k];
  return out;
};
const cleanHost = (h: unknown) => String(h || '').trim().toLowerCase().replace(/^\*\./, '').replace(/\.$/, '');
function customMap(v: unknown, base: Record<string, CustomText>): Record<string, CustomText> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return base;
  const out: Record<string, CustomText> = {};
  for (const [h, c] of Object.entries(v as Record<string, any>).slice(0, 200)) {
    const host = cleanHost(h);
    const img = String(c?.img || '').slice(0, 300), input = String(c?.input || '').slice(0, 300);
    if (host && img && input) out[host] = { img, input };
  }
  return out;
}

/** Settings from storage, an automation file or an imported file laid over `base`: only known fields, each checked
 * (types by name, numbers in range, host lists cleaned), so a broken or hostile file cannot put anything else in. */
export function merge(base: Config, over: Partial<Config> | null | undefined): Config {
  const o = (over && typeof over === 'object' ? over : {}) as Partial<Config>;
  const bool = (k: 'enabled' | 'auto' | 'trustedInput' | 'submitText' | 'audioFirst') => (typeof o[k] === 'boolean' ? (o[k] as boolean) : base[k]);
  return {
    apiKey: typeof o.apiKey === 'string' ? o.apiKey.trim().slice(0, 200) : base.apiKey,
    apiBase: typeof o.apiBase === 'string' && !apiBaseProblem(o.apiBase) ? o.apiBase : base.apiBase,
    enabled: bool('enabled'), auto: bool('auto'), trustedInput: bool('trustedInput'), submitText: bool('submitText'),
    audioFirst: bool('audioFirst'),
    types: boolMap(o.types, base.types),
    autoTypes: boolMap(o.autoTypes, base.autoTypes),
    skip: hostList(o.skip, base.skip),
    only: hostList(o.only, base.only),
    siteMode: o.siteMode === 'allow' || o.siteMode === 'all' ? o.siteMode : base.siteMode,
    textSites: hostList(o.textSites, base.textSites),
    textNo: hostList(o.textNo, base.textNo),
    retries: o.retries === undefined ? base.retries : clampInt(o.retries, 0, RETRIES_MAX, base.retries),
    retryDelay: o.retryDelay === undefined ? base.retryDelay : clampInt(o.retryDelay, RETRY_DELAY[0], RETRY_DELAY[1], base.retryDelay),
    button: BUTTON_POS.includes(o.button as ButtonPos) ? (o.button as ButtonPos) : base.button,
    custom: customMap(o.custom, base.custom),
  };
}

/** The settings as a file (export): everything but the key, which stays on this device unless asked for. */
export function exported(c: Config, withKey = false): Record<string, unknown> {
  const { apiKey, ...rest } = c;
  return { browsaCaptchaSolver: 1, ...(withKey ? { apiKey } : {}), ...rest };
}

/** An imported file's settings, or a reason it cannot be used. The key is kept unless the file carries one. */
export function imported(text: string, current: Config): { config?: Config; error?: string } {
  let j: any;
  try { j = JSON.parse(text); } catch { return { error: 'not_json' }; }
  if (!j || typeof j !== 'object' || Array.isArray(j) || j.browsaCaptchaSolver !== 1) return { error: 'not_settings' };
  return { config: merge({ ...DEFAULTS, apiKey: current.apiKey }, j) };
}

export async function load(): Promise<Config> {
  const got = await chrome.storage.local.get('config');
  return merge(DEFAULTS, got.config as Partial<Config>);
}

export async function save(c: Partial<Config>): Promise<Config> {
  const next = merge(await load(), c);
  await chrome.storage.local.set({ config: next });
  return next;
}

export function hostIn(host: string, list: string[]): boolean {
  const h = (host || '').toLowerCase().replace(/\.$/, '');
  return list.some((s) => h === s || h.endsWith('.' + s));
}
export const hostSkipped = (host: string, skip: string[]) => hostIn(host, skip);

/** On, but waiting for Trusted input: shown as off, not counted. (Firefox has no Trusted input at all.) */
export const waitsForTrusted = (c: Config, k: Kind) => !IS_FIREFOX && !!KIND_INFO[k].trusted && c.types[k] && !c.trustedInput;

/** Asked only on the person's click: the debugger lets the extension send real pointer events. */
export async function enableTrusted(): Promise<boolean> {
  if (chrome.permissions && !await chrome.permissions.request({ permissions: ['debugger', 'webNavigation'] as any }).catch(() => false)) return false;
  await save({ trustedInput: true });
  return true;
}

/** Options' one choice per type, over the two stored switches: on = solved by itself, ask = waits for Solve. A
 * right-click-only kind is never "on". "off" keeps the by-itself switch as it was. */
export type TypeMode = 'on' | 'ask' | 'off';
export const typeMode = (c: Config, k: Kind): TypeMode => !c.types[k] ? 'off' : KIND_INFO[k].manual || c.autoTypes[k] === false ? 'ask' : 'on';
export function setTypeMode(c: Config, k: Kind, m: TypeMode): Partial<Config> {
  const types = { ...c.types, [k]: m !== 'off' };
  return m === 'off' || KIND_INFO[k].manual ? { types } : { types, autoTypes: { ...c.autoTypes, [k]: m === 'on' } };
}

/** Why this kind may not be solved here, or '' when it may. The order is what the person should fix first. */
export function gate(c: Config, kind: Kind, host: string): string {
  if (!c.enabled) return 'off';
  if (!c.apiKey) return 'no_key';
  if (hostSkipped(host, c.skip)) return 'site_off';
  if (c.siteMode === 'allow' && !hostIn(host, c.only)) return 'site_not_listed';
  if (!c.types[kind]) return listed(kind) ? 'type_off' : KIND_INFO[kind].manual ? 'experimental_off' : 'unsupported';
  if (KIND_INFO[kind].trusted && (IS_FIREFOX || !c.trustedInput)) return IS_FIREFOX ? 'no_trusted' : 'needs_trusted';
  return '';
}

/** Does this type solve by itself here (the mode and the type's own switch)? The Solve button ignores this. */
export const autoOn = (c: Config, kind: Kind) => c.auto && c.autoTypes[kind] !== false;

export function kindAllowed(c: Config, kind: Kind, host: string): boolean {
  return gate(c, kind, host) === '';
}

/** API server address check (Options, Server): https only (http for a local test server). '' or a message key. */
export function apiBaseProblem(v: string): string {
  let u: URL;
  try { u = new URL(v); } catch { return 'server_not_address'; }
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname);
  if (u.protocol !== 'https:' && !(u.protocol === 'http:' && local)) return 'server_https';
  if (u.search || u.hash) return 'server_no_query';
  return '';
}
