# Browsa Captcha Solver

**A browser extension (Chrome and Firefox) that solves the captcha in front of you with human-like input, using your Browsa API key.**

[![ci](https://github.com/browsa-io/captcha-solver/actions/workflows/ci.yml/badge.svg)](https://github.com/browsa-io/captcha-solver/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

This repository is the extension's full source (Manifest V3, one codebase for Chrome and Firefox). The solving service it calls, Browsa's captcha API, is not part of it. More at [browsa.io/extension](https://browsa.io/extension).

## Quick start (30 seconds)

1. **Install.** Chrome (also Brave, Edge and Opera): [Chrome Web Store](https://chromewebstore.google.com/detail/browsa-captcha-solver/plmcdhefocmbmnoccgoghbnidepemhdk). Firefox 140 or later: pending Mozilla review, so for now [build it from source](#build-from-source).
2. **Get a key.** Sign up at [app.browsa.io/signup](https://app.browsa.io/signup) (a new account gets 25 free solves to try it), open **API keys** in the dashboard and create one.
3. **Paste it.** Click the extension's icon, paste the key, **Save**. Open a page with a captcha: it is solved, or press **Solve** (Alt+Shift+S).

The stores may still serve an earlier version than this source; `package.json` has the version built here.

## Why use it

- **It solves a lot of kinds.** 44 captcha types are on for a new install in Chrome and 36 in Firefox, from reCAPTCHA and hCaptcha to GeeTest, Arkose, Turnstile and press and hold. A type is on only after at least 15 attempts through the extension with at least 9 in 10 accepted by the provider's or the site's own server.
- **Numbers, not claims.** Measured results are below and in the [CHANGELOG](CHANGELOG.md), with the misses and the kinds that are off.
- **Little leaves your browser.** A solve sends the captcha's own picture and question, the site's host name (never the full address) and your key. No cookies, page text, form contents or history. See [What is sent](#what-is-sent-and-when).
- **Checked before anything is spent.** reCAPTCHA, hCaptcha and DataDome are solved automatically only when the widget's frame comes from the provider's own address. On a page with no supported captcha it does nothing.
- **No remote code.** Everything that runs is in the package, and you can [rebuild it and compare hashes](#reproducible-build) against the store's.
- **Works in automation.** An unpacked build takes its settings from a file for Puppeteer, Playwright and Selenium: [Automation](#automation-puppeteer-playwright-selenium).

You pay in Browsa credits for each answer the service gives (a picture puzzle can take several); an answer it cannot give is free. The panel shows what each captcha was charged and what is left, and **Ask for a refund** reports the last answer of a solve a site refused (Browsa decides about refunds).

## Limits

- It needs a Browsa key. It is not a free or offline solver.
- Not supported yet: Cloudflare's check page. A type below the bar ships switched off (Options, "Not ready yet"). Firefox has 36 types on, Chrome 44.
- Cutcaptcha, DataDome's slider, Turnstile and press and hold need **Trusted input** (Chrome only, off by default; Chrome shows a bar while it is attached). Press and hold is not supported in Firefox, and a store may refuse it on an address it already distrusts.
- Results were measured on a home connection with a fresh profile per attempt, which is a friendly case. Yours depend on your connection and on each site's settings.
- Use it only where you are allowed to. Following a site's terms is your job.

## Settings

The panel has the key, on/off, Auto or Manual, Solve, and this site's switches. **Options** has the key, Auto or
Manual and the skip list on top, and the rest under Advanced: On, Ask or Off for every type, extra tries after a failed solve and the wait before
each, where the Solve button shows on the page, a skip list or "only the sites below", the sites where picture text
is solved without asking, Trusted input, the server, and export and import of the settings (your key stays out of
the file unless you tick it).

A picture captcha the extension does not recognise: right-click the picture, **Browsa Solver: solve this captcha**
(or, in two steps, **this picture is a captcha**, then on its field **the answer goes in this field**). It is
remembered for that site. The same entry on a captcha that belongs to no provider (a slider piece, pictures to click
in order, a clip of spoken digits, a question in words) solves it once, if that kind is on (see below); these kinds
never start by themselves.

## What it solves today

**A pass counts only when the provider's or the site's own server accepts the answer** (for example Google's demo saying "Verification Success", a demo page whose server validates the GeeTest or Yidun result, ALTCHA's proof checked on the server). Ticking a box or dragging a slider is not counted.

| Type | Chrome | Firefox |
|---|---|---|
| reCAPTCHA v2 (checkbox) | 31 of 33, median 14.5 s | 11 of 13, median 56.6 s (21-22 Nov); pictures 16 of 16 in 0.6.3, below |
| hCaptcha | 18 of 18, median 17.4 s | 16 of 16, median 16 s |
| Cloudflare Turnstile (Trusted input) | 15 of 15 clicks, median 5.6 s | Chrome only |
| GeeTest v3 slide | 15 of 15, median 12 s | 15 of 15, median 12.2 s |
| AWS WAF captcha | 26 of 26, median 16 s | no puzzle shown in 15 visits |
| ALTCHA | 30 of 30, median 4.3 s | 15 of 15, median 4.6 s |
| Arkose, two games on its demo | 16 of 16 each, medians 23.3 s and 15.9 s | 15 of 16, median 29 s (0.6.3, below) |
| Press and hold (Trusted input) | 16 of 16, median 26 s on a trusted home connection | not supported |

### New in 0.6.3 (measured 27-28 Dec 2026, headless, live service, each vendor's own page; nothing submitted)

On for a new install in Chrome unless noted. Counted on the widget's own pass state or the vendor server's answer, 0 wrong verdicts.

| Type | Chrome | Firefox |
|---|---|---|
| GeeTest words | 15 of 16, median 36.9 s | 15 of 16, median 42.9 s |
| IconCaptcha | 16 of 16, median 10.3 s | 16 of 16, median 9.6 s |
| Question in words (right-click) | 16 of 16, median 7.4 s | 16 of 16, median 8.2 s |
| DataDome slider (needs Trusted input) | 16 of 16, median 11.8 s | not listed |
| CyberSiARA letters | 16 of 16 | not listed |
| reCAPTCHA pictures | already on | 16 of 16, median 13.9 s |
| reCAPTCHA audio | already on | 16 of 16, median 16.6 s |
| Arkose (arrows) | already on | 15 of 16, median 29 s |
| Private Captcha, TrustCaptcha, captcha.eu, Shumei slide to the end, Dingxiang slide | see 0.6.2 | 16 of 16 each, medians 20.8 s, 6.2 s, 5.8 s, 8.3 s, 32 s |
| Press & hold (needs Trusted input) | 16 of 16, median 26 s on a trusted home connection | not supported in Firefox |

44 types are on for a new install in Chrome, 36 in Firefox (counted as the popup counts them). Press & hold works on a normal home connection; a store may refuse it on an address it already distrusts. Not supported yet: Cloudflare's check page.

Per-type numbers for every other type (GeeTest v4, Tencent, NetEase, Dingxiang, MTCaptcha, Cutcaptcha, Shumei, Lemin, ARCaptcha, Friendly Captcha, Yandex, CaptchaFox, Private Captcha, TrustCaptcha, captcha.eu, Prosopo and the right-click kinds), each with its attempts and median, and every type that was measured and left off, are in [CHANGELOG.md](CHANGELOG.md), version by version.

## How it works

![One pointer move and one slider track, as the extension plans them](docs/motion.png)

- **A content script in every frame.** It runs in each page and frame (`all_frames`), finds a supported captcha,
  and starts the one watcher that frame needs. On pages without a supported captcha it does nothing.
- **Provider checks before anything is spent.** reCAPTCHA, hCaptcha and DataDome are solved automatically only
  when the widget's frame comes from the provider's own address. GeeTest and AWS WAF are solved automatically only
  when the page loaded the provider's own scripts. Class names alone never count.
- **Human-like input.** Pointer paths follow a curved, minimum-jerk track with Fitts's-law timing, small tremor and
  overshoot. Slider drags start fast and settle. Typed answers go key by key with natural gaps
  ([`src/lib/human.ts`](src/lib/human.ts)). By default these are DOM pointer, mouse and key events in the captcha's
  own frame. With **Trusted input** (Chrome only, off by default), the same gestures go through Chrome's debugger
  interface as real input, and Chrome shows a bar while it is attached.
- **No remote code.** Everything that runs is in the package. The API returns only answers: tile numbers, text,
  or a slide distance.

### What is sent, and when

This matches [PRIVACY.md](PRIVACY.md), which is the policy.

The extension talks to one service, Browsa's captcha API (`https://captcha.browsa.io` unless you change the server
in Options), and only in these cases:

- **Solving a captcha**, after a solve was allowed to start:
  - reCAPTCHA, hCaptcha and DataDome: automatically, when the widget's own frame comes from the provider's address
    (google.com / recaptcha.net, hcaptcha.com, captcha-delivery.com).
  - GeeTest and AWS WAF: automatically, when the page loaded the provider's own scripts (geetest.com, awswaf.com).
  - Picture-text captchas: automatically only on sites where you answered "Solve" to the question the extension
    asks the first time, or where you marked the picture yourself. On any other site, only when you press Solve.
  - Captchas that belong to no provider (a slider piece, pictures to click in order, spoken digits, a question in
    words): only when you right-click the captcha and choose "solve this captcha", and only for the kinds you
    switched on. Never by themselves.
  - Anything, when you press Solve (the panel's button, the button on the page, or Alt+Shift+S).
  - At most 3 automatic solves per page load and 10 per site per hour. After an answer was typed, the next picture
    on that page waits 30 s. A picture already solved is never sent again.
- **Checking your key**, when you open the panel, when you change the key and after a paid solve: your key only.
- **Reporting a wrong answer**, only when you press "Ask for a refund": your key and that answer's id.

`test/e2e` checks this in real browsers: the browser's only way out is a recording proxy, and the run fails if an
install, a solve and a report reach any host other than the page, the API and the welcome page.

A solve sends the captcha's own picture or pictures and its question, the host name of the site (for example
`example.com`, never the full address), and your API key. For hCaptcha, and for any captcha whose picture a page
script cannot read, the picture is a crop of the visible tab limited to the captcha. The rest of the screenshot
never leaves the browser.

It never sends cookies, the page's HTML or text, form contents, passwords, your browsing history, or anything from
pages without a supported captcha. ALTCHA, Turnstile, Cloudflare's check page and Press & hold are handled in the
page itself, and nothing is sent for them.

Browsa does not store captcha pictures. A solve's answer is deleted after 10 minutes. What is kept, on the
server and in your browser, is listed in [PRIVACY.md](PRIVACY.md#what-is-kept).

It also fetches GeeTest's own puzzle pictures from GeeTest's servers (the same files the page already loaded), and
on install opens `https://browsa.io/extension` in a new tab.

![Sent to Browsa: the captcha's picture and question, the site's host name, your API key. Never: cookies or passwords, page content or form data, browsing history](docs/privacy.png)

## Permissions

| Permission | Why |
|---|---|
| `storage` | Settings, your key and its last check, the sites you allowed, skip or list, the pictures you marked, and the last 50 solves, on your device. Per-session counters and recently solved answers go in session storage, cleared when the browser closes. |
| `contextMenus` | The three right-click entries: "this picture is a captcha", "the answer goes in this field" and "solve this captcha". |
| Host access `<all_urls>` | Captchas appear on any site and inside the provider's own frames, so the content script must run in those frames, and the sites cannot be listed in advance. The background uses the access to send the captcha to the API, to fetch GeeTest's pictures, and to crop a captcha from the visible tab when a page script cannot read its picture. You can narrow it yourself: Options has a skip list and "only the sites below", and the browser's own site-access setting works too. |
| `debugger` (optional, Chrome) | Requested only when you switch on Trusted input. Sends pointer and key events as real input. Nothing is read through it. |
| `webNavigation` (optional, Chrome) | Requested with Trusted input. Finds where a captcha's frame sits on the page so those events land in the right place. |
| Firefox data collection | Declared for Firefox's install prompt: `authenticationInfo` (your API key), `websiteContent` (the captcha's picture and question) and `browsingActivity` (the host name of the site a captcha is solved on). |

The keyboard shortcut Alt+Shift+S presses Solve.

## Build from source

You need Node.js 22.18 or later (the tests import TypeScript directly) and, for packaging, `zip` and `unzip`.

```bash
git clone https://github.com/browsa-io/captcha-solver.git
cd captcha-solver
npm ci
npm run typecheck
npm test                  # unit tests, no browser
npm run build             # dist/chrome
npm run build:firefox     # dist/firefox
npm run e2e               # the built package in Chrome for Testing (npx playwright-core install chromium)
npm run e2e:firefox       # the same in Firefox through geckodriver (FIREFOX=<binary> picks the browser)
```

The end-to-end suite runs the built package in a fresh browser profile on local fixture pages, against a local
stand-in for the API. It needs no key and reaches nothing on the internet.

Load the build:

- **Chrome**: open `chrome://extensions`, switch on Developer mode, click **Load unpacked**, pick `dist/chrome`.
- **Firefox**: open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, pick
  `dist/firefox/manifest.json`.

`node scripts/build.mjs --api=https://...` changes the API address compiled in as the default. Options can also
change it.

### Reproducible build

The same source builds the same files. To check a published package against this repository:

```bash
git checkout <commit>         # the commit of the version the store serves (its package.json "version")
npm ci
npm run package               # dist/browsa-captcha-solver-<version>.zip, its sha256, every file's sha256
npm run package:firefox       # dist/browsa-captcha-solver-firefox-<version>.zip, the same

# the package the Chrome Web Store serves
curl -L -o store.crx 'https://clients2.google.com/service/update2/crx?response=redirect&prodversion=131.0&acceptformat=crx2,crx3&x=id%3Dplmcdhefocmbmnoccgoghbnidepemhdk%26uc'
node scripts/hashes.mjs dist/chrome --against=store.crx
```

Compare files, not zip files. A zip also stores file times and order, so the zip's own sha256 only matches a zip
made the same way. `npm run package` fixes both, so its zip is identical on every machine with Info-ZIP's `zip`.
The stores add their own files: a `.crx` carries `_metadata/` and an `update_url` line at the top of
`manifest.json`, and a signed `.xpi` carries `META-INF/`. `scripts/hashes.mjs` leaves those out and says so.

The tree hash, one sha256 over the per-file list, is what `find . -type f | LC_ALL=C sort | xargs sha256sum | sha256sum`
prints in the build folder. Every CI run rebuilds both packages, prints these hashes, uploads the zips as a build
artifact, and compares with the Chrome Web Store package when the store serves the same version.

## Automation (Puppeteer, Playwright, Selenium)

The automation build is an unpacked build that takes its settings from a file, so a fresh profile needs no clicks.
Keep the key in the environment, not in a file:

```bash
cp automation.example.json automation.json    # git-ignored; edit the settings, leave apiKey as is
BROWSA_API_KEY=agt_live_... npm run build:automation                       # dist/automation
BROWSA_API_KEY=agt_live_... npm run build:automation -- --target=firefox   # dist/automation-firefox
```

The key is written only into `dist/automation/automation.json`, which is git-ignored. The settings are applied on
install and on every browser start. Set `"trustedInput": true` to use Trusted input. The automation build has the
`debugger` permission without a prompt. Wait about two seconds after the browser starts before changing settings
yourself, so the install step does not overwrite them.

Branded Google Chrome 137 and later ignores `--load-extension`. Use Chrome for Testing
(`npx @puppeteer/browsers install chrome@stable`, or the browser Playwright installs). Some sites refuse a browser
whose user agent says `HeadlessChrome` before any captcha appears. Set a normal user agent if that happens.

```js
import path from 'node:path';
const ext = path.resolve('dist/automation');

// Playwright
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('/tmp/profile', {
  headless: false,
  args: ['--headless=new', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
});

// Puppeteer
import puppeteer from 'puppeteer';
const browser = await puppeteer.launch({
  headless: false,
  executablePath: chromeForTesting,          // path to Chrome for Testing
  args: ['--headless=new', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
});
```

```python
# Selenium
import os
from selenium import webdriver
opts = webdriver.ChromeOptions()
opts.binary_location = CHROME_FOR_TESTING   # path to Chrome for Testing
ext = os.path.abspath("dist/automation")
opts.add_argument("--headless=new")
opts.add_argument(f"--load-extension={ext}")
driver = webdriver.Chrome(options=opts)
```

### Knowing the result

The automation build writes each outcome on the page's top document as `<html data-browsa-captcha="...">` and fires
a `browsa-captcha` event on `document`:

```js
// solving:<type> | solved:<type> | typed:text | failed:<type>:<reason> | skipped:<type>:<reason> | paused:... | unsupported:...
await page.waitForFunction(() => /^(solved|typed|failed|skipped|unsupported)/.test(
  document.documentElement.dataset.browsaCaptcha || ''));
const state = await page.evaluate(() => document.documentElement.dataset.browsaCaptcha);   // e.g. "solved:recaptcha"
// or: document.addEventListener('browsa-captcha', (e) => e.detail /* { state, kind, reason } */)
```

Errors arrive the same way, for example `skipped:text:no_key`, `failed:text:error_key_denied_access` or
`failed:geetest:error_zero_balance`. The store build never writes this signal, because it would tell sites that
the extension is installed.

## Project layout

| Path | What it is |
|---|---|
| `src/content/` | The content script: one module per captcha type, the in-page notice, and `main.ts`, which starts them |
| `src/lib/` | Settings (`config.ts`), provider checks (`origin.ts`), what may start a solve (`guard.ts`), motion (`human.ts`), input (`input.ts`), messages (`reasons.ts`, `i18n.ts`) |
| `src/background.ts` | The only network requests: API calls, GeeTest pictures, the tab-capture fallback, the solve log |
| `src/popup/`, `src/options/` | The panel and the Options page |
| `src/_locales/en/messages.json` | Every text a person reads (English; another language is one more file) |
| `scripts/` | `build.mjs`, `package.mjs` (store zips), `hashes.mjs` (file hashes and comparison) |
| `test/` | Unit tests (`npm test`) with fixture pages in `test/fixtures`; `test/e2e/` runs the built package in Chrome and Firefox. No keys or network needed |

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md). Report security issues privately to support@browsa.io
([SECURITY.md](SECURITY.md)). Changes per version: [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE), Copyright (c) 2026 Browsa Technologies LLC. The license covers this code. It does not grant use of
the Browsa name or logo, or access to the Browsa API, which needs an account.

`static/fonts/hanken-grotesk.woff2` is Hanken Grotesk, Copyright 2021 The Hanken Grotesk Project Authors, under the
SIL Open Font License 1.1 (license text in [`static/fonts/OFL.txt`](static/fonts/OFL.txt)).

## Links

- Extension page: [browsa.io/extension](https://browsa.io/extension)
- Privacy policy: [browsa.io/extension/privacy](https://browsa.io/extension/privacy)
- Support: support@browsa.io
