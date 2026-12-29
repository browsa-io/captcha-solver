# Changelog

## 0.6.3 (28 Dec 2026, repackaged 29 Dec)

One release over 0.6.1, the version live on both stores (0.6.2 was packaged on 28 Dec and never uploaded; its changes are
in 0.6.3). No new permission: the manifests differ from 0.6.1 in the version number only. Numbers are in
`src/lib/config.ts` and `harness/results-2026-12-2*`.

- **New look**: the popup shows the current page with a large Solve button, the last three results and one
  "N types on, Manage" row; the key field is hidden once a key is saved. Settings: an Account section, a filter and
  All on / All off on the types table.
- **Types on for a new install**, counted as the switches the popup shows: 44 in Chrome, 36 in Firefox (0.6.1: 32 and 25
  by the same count; the older texts said 30 and 23).
- **New in Chrome since 0.6.1**: Press & hold (needs Trusted input; 16 of 16, median 26 s on a trusted home connection; a store may refuse it on an address it already distrusts), Private Captcha, TrustCaptcha, captcha.eu, Shumei slide to the end, Dingxiang slide,
  Prosopo, GeeTest words, IconCaptcha, Question in words, DataDome slider, CyberSiARA.
- **New in Firefox since 0.6.1**: reCAPTCHA pictures and audio, Arkose, Private Captcha, TrustCaptcha, captcha.eu,
  Shumei slide to the end, Dingxiang slide, GeeTest words, IconCaptcha, Question in words.
- **Fixes**: press and hold ends at full or 13 s and its retry runs; a paid type that needs Trusted input shows its
  cost; a click reaches a button inside a same-origin frame; script-made pointer moves no longer make widgets drop
  clicks; the reCAPTCHA audio clip is read correctly in Firefox.
- **Simpler settings and popup**: Options has the key, Auto or Manual and the skip list on top, and everything else
  under a closed Advanced section; "Solve" and "By itself" are one On / Ask / Off choice per type (the stored settings are
  unchanged). Each type shows its provider's icon (a small picture of the puzzle where it has no provider). With no key the popup shows only the create-account button and the key field. Types that need Trusted input
  read "off until Trusted input", with Enable, and are not counted as on. "That was wrong" is now "Ask for a refund".
  Balance and costs are shown in dollars (1 credit = $0.10).
- **Not supported yet**: Cloudflare's check page.

## 0.6.2 (28 Dec 2026)

One release over 0.6.1, the version live on both stores. No new permission, no change to what a solve sends (the manifests
differ from 0.6.1 in the version number only). Numbers are from the vendor's own page, headless, the live service,
counted on the widget's own pass state, no form pressed, 27 Dec 2026 (rows in `harness/results-2026-12-27-newkinds-chrome.jsonl`).

- **New on by default in Chrome**: Private Captcha 16 of 16 (median 31.4 s), TrustCaptcha 16 of 16 (6.4 s), captcha.eu
  widget mode 16 of 16 (6.0 s), Shumei slide to the end 16 of 16 (7.7 s), Dingxiang slider puzzle 16 of 16 (31.7 s; the
  only one of the five that uses credits). 0 wrong verdicts. Prosopo (15 of 16, 26 Dec 2026, Trusted input) is also on
  by default in Chrome in this release; it was prepared after 0.6.1.
- **Firefox**: the five stay off and not listed (not measured there). Firefox's list of types on by default is the same as
  in 0.6.1. One shared fix: a click now reaches a button drawn inside a same-origin frame.
- **Types on by default**: 36 in Chrome (was 30), 23 in Firefox (unchanged), counted as in 0.5.0 (38 and 25 kinds in the
  extension's own list).
- **Not supported yet**: IconCaptcha (0 of 4), GeeTest word, DataDome, press and hold, Cloudflare's check page.

## 0.6.1 (25 Dec 2026)

One release over 0.5.1, the last published version (0.5.2 and 0.6.0 were prepared but never published; their changes are
here and in 0.6.0 below). No new permission, no change to what a solve sends (the manifests differ from 0.5.1 in the
version number only). Numbers are from the vendor's own page, headless, the live service, counted on the widget's own
pass state or the vendor's server verdict, no form pressed.

- **New on by default in Chrome**: Arkose puzzles, two games on Arkose's own demo, 16 of 16 each (median 23.3 s and
  15.9 s); GeeTest v4 phrase 16 of 16 (28 s). 0 wrong verdicts.
- **New on by default in Firefox**: Yandex SmartCaptcha 16 of 16 (21.3 s), CaptchaFox 16 of 16 (9.5 s), GeeTest v4 icons
  in order 15 of 16 (34 s). 0 wrong verdicts.
- **Types on by default**: 30 in Chrome (was 28), 23 in Firefox (was 20), counted as in 0.5.0 (32 and 25 kinds in the
  extension's own list).
- **Not supported yet**: GeeTest word, DataDome, press and hold, Prosopo, Cloudflare's check page.

## 0.6.0 (25 Dec 2026)

One release over 0.5.1, the last published version. 0.5.2 was prepared but never published; its changes are here. No new
permission, no change to what a solve sends (the manifests differ from 0.5.1 in the version number only). Every number
below is from the vendor's own page, headless, the live service, counted on the widget's own pass state, no form pressed.

- **GeeTest version 4 as a pop-up**: found and solved when the site opens the puzzle directly, with no verify button
  (before: "No captcha found on this page"). 16 of 16 accepted in pop-up mode, 3 of 3 in button mode.
- **New on by default in Chrome**: Shumei slide 16 of 16 (median 18 s), Lemin 16 of 16 (14.9 s), ARCaptcha 16 of 16
  (46.7 s), Friendly Captcha v1 and v2 15 of 16 (3.8 s, no credits), Yandex SmartCaptcha text task 16 of 16 (29 s),
  Cloudflare Turnstile 15 of 15 clicks (5.6 s, needs Trusted input), CaptchaFox 16 of 16 (10.5 s). 0 wrong verdicts in
  any batch.
- **hCaptcha**: the moving-letters puzzle is read, and prompts in other languages are handled. hCaptcha is also on in
  Firefox now: 16 of 16 (median 16 s); in Chrome 18 of 18 as in 0.5.0.
- **New on by default in Firefox**: Shumei slide 15 of 16 (12.5 s), Lemin 15 of 16, ARCaptcha 15 of 16, Friendly Captcha
  16 of 16 (v1 and v2). Yandex SmartCaptcha, Turnstile and CaptchaFox are Chrome only.
- **Types on by default**: 28 in Chrome (was 21), 20 in Firefox (was 15), counted as in 0.5.0 (30 and 22 kinds in
  the extension's own list).
- **Built and off**: DataDome's slider (0 of 8 accepted on the measuring machine), Prosopo, Cloudflare's check page, and
  Press & hold (the site refuses the completed hold from a headless browser). They are not claimed as supported.

## 0.5.1 (23 Dec 2026)

Bug fix, no other change. hCaptcha: when the solver answers that the puzzle picture has not drawn yet, the extension
now captures again 1 s later, up to 8 times, instead of refreshing the challenge. In 0.5.0 it could send blank
pictures (a user got 18 of 20 hCaptcha drag puzzles unsolved, none charged). No new permission, no new type; the
manifests differ from 0.5.0 in the version number only.

## 0.5.0 (22 Dec 2026)

Three captcha types that were built and off are on in Chrome, each measured on the vendor's own demo. No new
permission, no change to what a solve sends (the manifests differ from 0.4.2 in the version number only). Firefox
keeps its list: none of the three was measured there.

- **Chrome: on now** (Chrome for Testing headless, the live service, counted on the widget's own pass state; no demo
  form was pressed): **hCaptcha** 18 of 18 (median 17.4 s, 0.033 credits a solve), **reCAPTCHA audio fallback** 15 of 15
  (16.2 s, 0.01; measured with the harness-only audio-first setting), **GeeTest v4 icons in order** 15 of 15 (31.6 s,
  0.015). Rows: `harness/results-2026-12-22-042-chrome.jsonl`.
- **Types on by default in Chrome: 21** (was 18), counted the way the site counted its 18: every provider puzzle that is
  on, GeeTest v3 and v4 slides apart, without the three right-click kinds (slider, click in order, audio digits).
  Counting every kind in `LISTED`, as the extension does: 23 (was 20). The site's 41 rows are a different count.
- **Measured, not listed**: **CyberSiARA** 14 of 14 (58.5 s), under 15 attempts: the vendor's device check showed the
  letters in 14 of 52 visits (and none in the last 18); **reCAPTCHA Enterprise v2** through the `recaptcha` kind 12 of
  15 (median 67.1 s; 3 misses and 1 more in a first probe, under the 90% bar; the kind stays on as before for the
  standard widget; Enterprise is not claimed); **Press & hold** needs Trusted input,
  which needs a windowed run: not measured.
- **DataDome slider is not supported.** Its code calls the API's slider task (`VisionEngine`), which is off on the
  server, so it cannot work. It stays off and unlisted, is no longer named in `PRIVACY.md` as a kind that sends
  anything, and waits for a DataDome API task.
- Harness: `--no-submit` (never press a demo's own form), the Enterprise v2 target.
- Known limit: hCaptcha was weaker in a window on 22 Nov (4 of 5 and 0 of 3, before the service stopped billing a
  scene family it cannot answer); these runs were headless by rule and a window was not re-measured.

## Unreleased

- **DataDome slider: rebuilt, still off.** It no longer calls the API (whose slider task is off): it slides DataDome's
  simple slider (knob to the end target, the only variant seen live) in the page on the in-session solver's hand
  (minimum jerk, 1.6 to 2.6 s, no overshoot), with Trusted input, no credits. A frame already showing DataDome's block
  view, or the block view after the slide, ends as "DataDome refused this connection" (`address_refused`, not tried
  again), never as solved; the picture puzzle is reported as not supported. Measured 24 Dec on datadome.co (slider
  summoned with DataDome's test user agent on the first request): 0 of 8 slides accepted, 0 wrong verdicts, a stock
  headless Chrome control refused too, at machine load 160 to 680. Not at the bar: off and unlisted.

No change to the add-on. reCAPTCHA in Firefox was looked at again (10 Dec, 043 run) and stays off.

- **reCAPTCHA in Firefox: measured again, still off.** Traced round by round (a build that wrote each round's
  question, answer, clicks and Google's reply; not in the package), Firefox 162 in a Linux container: 4 attempts, 1
  accepted (111.8 s), 91 rounds, 24 to 34 service calls an attempt. Chrome (headless, same connection and day): 8
  attempts, 5 accepted, median 126.7 s of the passes, 5 to 33 calls an attempt. So Chrome was far below its 90% too
  that day. The clicking is not the cause: in Firefox every clicked set equalled the answer (0 of 31 picture rounds
  differed) and a tile was pressed while still loading in 1 of 60 reloading-tile rounds. What Google did: 4x4 rounds
  were followed by a new puzzle with no message in 23 of 29 cases in Firefox and 34 of 41 in Chrome (Google keeps
  chaining challenges to this connection), and its pictures came with about half the tiles of a 3x3 round drawn as
  noisy halftone, in both browsers, which hides objects from the service. Where the two differ: all 4 Firefox
  attempts that reached a reloading-tile grid got "Please select all matching images" while the service found
  nothing in the same picture (44 of 60 such rounds; the service found the object on a 5th ask twice); the 5 traced
  Chrome attempts had 1 such round. 4 against 0 is not explained by anything in the clicking or the waiting that
  was traced, and 9 attempts are too few to call it Firefox's. Nothing was changed in the add-on, and the kind stays
  off in a new Firefox install (4 of 4 stuck is not 14 of 15). 4x4 rounds, by what was asked (Firefox, Chrome):
  motorcycles 12/16, bicycles 9/7, traffic lights 5/2, buses 3/8, crosswalks 1/4.
- **The missing log line for a pass was the measuring harness.** The harness pressed the site's button about half a
  second after the token, and the page left before the checkbox frame reported its own tick (the add-on's pass line
  comes from that frame). With the harness waiting 2.5 s first, 3 of 3 passes had their line; without the wait, 1 of 3 passes
  that day had one, and most passes in `harness/results-2026-11-21.jsonl` (Chrome) had none (an inference from that
  timing, not a traced loss). A person who ticks and then presses the
  button is not affected; a script that submits the instant the token appears can miss the line (the solve itself
  and its cost are unaffected).
- Harness: `--trace` (per-round detail from a build that writes it; not in the shipped package) and the 2.5 s wait.
  Rows: `harness/results-2026-12-10-043-firefox-rc.jsonl`.

## 0.4.2 (10 Dec 2026)

GeeTest v4's four other puzzles are on in Firefox. No new permission, no change to what a solve sends, no change to
what the add-on does on a page: the manifests differ from 0.4.1 in the version number only.

- **Firefox: on now** (measured in Firefox 162, headless, on 10 Dec, GeeTest's own demo, whose server validated each
  pass): **IconCrush** 15 of 15, **nine photos** 15 of 15, **matching shape** 15 of 15 and **gobang** 14 of 15 (the
  miss: the widget never opened, nothing was answered).
- **Why 0.4.1 said 0 of 3**: the measuring Firefox is driven through WebDriver, which makes `navigator.webdriver`
  true, and GeeTest's demo refuses every answer to that ("Captcha Forbidden"), a stock Firefox with no add-on and a
  correct answer too. The measuring harness now gives that flag its ordinary answer (false, as in a person's
  Firefox; a test-only add-on in `test/e2e/nowebdriver/`, never part of the package), and the same demo accepts.
- **Firefox: still off**: reCAPTCHA (9 of 11 in the same measuring: Google sometimes keeps re-serving picture rounds
  and never accepts; under the 5-of-5 Firefox bar), its audio fallback and the AWS WAF captcha (not served to that
  Firefox), Cutcaptcha and Press & hold (they need Trusted input).
- **Turnstile and Cloudflare's check page now say they need Trusted input.** Their checkbox ignores clicks made from
  page events (a script-made click never moved the widget; a real one through the debugger did), so with default
  settings the kind failed silently as "not taken". Both kinds are marked trusted like Press & hold. Still off and
  unlisted: a pass through the extension could not be measured (Cloudflare refuses a driven test browser after the
  click, with or without the extension), and on a person's own Chrome the widget passes by itself.

## 0.4.1 (10 Dec 2026)

Firefox catches up with Chrome where Firefox could be measured. No new permission, no change to what a solve sends;
the manifests differ from 0.4.0 in the version number only (Chrome 0.4.0 was submitted to its store on 10 Dec; Firefox 0.4.0 was never uploaded).

- **Firefox: on now** (each measured in Firefox 162, headless, on 10 Dec): **slider puzzle**, **click in order** and
  **audio digits** (14 of 14, 10 of 10 and 8 of 10 on Browsa's own test pages), and **Tencent's slide and click** (6 of 6
  and 5 of 5 on Tencent's demo).
- **Fix, Firefox only, right-click slider only**: a page that calls `setPointerCapture` when a drag starts (the slider
  test page does) threw on the add-on's script-made pointer events and the drag never began. The call now passes
  quietly there before that drag; real pointers and Chrome are unchanged. Tried on every solve first, the kinds listed
  in Firefox before scored lower in a driven Firefox in a Linux container on 10 Dec (image text 2 of 5, Yidun slide 3 of 5,
  Yidun icons 3 of 5, GeeTest v3 4 of 5; the others 5 of 5), against 5 of 5 earlier; without the fix for them, image text,
  Yidun slide and icons were 5 of 5 again. They stay listed.
- **Firefox: still off**, with the reason: GeeTest v4's IconCrush, gobang, nine photos and matching shape (0 of 3 each:
  GeeTest's demo answers "Captcha Forbidden" to a driven Firefox, also to a correct answer made with real input),
  reCAPTCHA (0 of 5), its audio fallback and the AWS WAF captcha (not served to that Firefox: no attempt), and
  Cutcaptcha and Press & hold (they need Trusted input, which Firefox does not have).
- The picture-arithmetic line of 0.4.0 is corrected: 7 of 8 through the live service (9 Dec 2026), not 0 of 10.

## 0.4.0 (9 Dec 2026)

Captchas that belong to no provider, solved only when the person asks. No new permission; the manifests differ from
0.3.1 in the version number only.

- **"Solve this captcha"**: a third right-click entry (pictures, audio players and text fields). On a picture with an
  answer field it does in one step what the two "this picture is a captcha" / "the answer goes in this field" entries
  do. On a captcha with no provider it solves that captcha once.
- **Four new kinds**, each with its own switch and none of them ever started by itself. **Slider puzzle**, **click in
  order** and **audio digits** are on in Chrome (10, 10 and 9 of 10 on Browsa's own test page; in Firefox they are off
  until a Firefox check passes); **question in words** is experimental and off (Options, "Not ready yet"; no test page
  to measure it on). **Click in order** (the picture and the page's own instruction to `ClickOrderTask`, the points
  clicked in order), **slider puzzle** (the background and the piece to `SliderGapTask`, no model; the knob dragged
  by the gap's distance), **audio digits** (the clip to `AudioTask`; spoken digits typed as digits), **question in
  words** (the field's own question to `TextCaptchaTask`). The extension fills the answer or plays the captcha's own
  interaction; it never presses the site's submit button. "By itself" is greyed for them in Options.
- A kind that is off says so in words ("... is experimental and off. Switch it on in Options"), with a button to
  Options.
- Measured: see README, "What it solves today": the new kinds and five kinds of picture text on Browsa's own test
  pages, through the live service (the slider against a copy of its no-model code). A picture of an arithmetic sum
  was 0 of 10 at first (the answer came back as the sum itself); through the live service afterwards: 7 of 8.
- Tests: `test/generic.test.mjs` (what a right-click on each of Browsa's lab pages is taken for, what is left alone,
  how an instruction, a transcript and a question are read).
- Privacy text: when these kinds send something (only after the right-click) and what (the picture, the instruction
  or question written next to it, or a clip served from the page's own address).

## 0.3.1 (23 Nov 2026)

Small: no new captcha type, no new permission, no change to what a solve sends.

- **First run**: with no key, the panel leads with "Create a free account" (25 free solves, no card) as its main
  button; "I have a key" is the second button and opens the key field as before.
- **Where a link came from**: every link the extension opens to browsa.io or app.browsa.io (the welcome page on
  install, the panel, Options, the fix named in a failure) carries `utm_source=extension`, `utm_medium` (popup,
  welcome, options or error) and `utm_campaign=captcha-solver-<version>`.
- **Which client called the API**: every call to the captcha API carries `X-Browsa-Client:
  captcha-extension/<version> (chrome|firefox)`. The browser's own User-Agent says nothing about the extension.
- Privacy text: a paragraph says both of the above; neither carries anything about the person or the pages visited.
- Tests: link building and the header (unit); the first-run panel, the tagged welcome tab and links, and the header
  on every API request (end to end, Chrome and Firefox, headless).

## 0.3.0 (22 Nov 2026)

Every family Browsa's own solver handles in its cloud browsers, in the extension, through the captcha API. 0.2.0 was
never uploaded: 0.3.0 replaces it and carries everything 0.2.0 had.

How it was measured: the store package (the automation build for Cutcaptcha, which needs Trusted input), a fresh
profile per attempt, the live service (`captcha.browsa.io`), a home connection in Indonesia, 22 Nov 2026. Chrome for
Testing 159 headless (`--headless=new`, an ordinary Chrome user agent), at least 15 attempts per type on fresh
challenges, counted only when the site's or the provider's own server accepted the answer; a type is on for a new
install and listed only at 15 or more attempts and 9 in 10 accepted. Each type was then checked in a windowed Chrome-family browser
(version 143, in a Linux container with a virtual display, never on a screen), and in Firefox 160 headless with 5 attempts; a type
is listed in Firefox only when all 5 passed there. A type below the bar had one fix and one more run, no more. Medians
are seconds from page load to the widget's pass; credits are what the API charged per accepted solve.

| Type | Chrome headless: accepted, median | Credits per solve | Windowed check (container) | Firefox (5) | Listed |
|---|---|---|---|---|---|
| GeeTest v4 IconCrush | 16 of 16, 14.6 s | 0.008 | 5 of 5, 14.7 s | 0 of 5 | Chrome |
| GeeTest v4 gobang | 16 of 16, 15.2 s | 0.008 | 5 of 5, 11.4 s | 0 of 3 | Chrome |
| GeeTest v4 nine photos | 16 of 16, 18.6 s | 0.01 | 3 of 4, 39 s | - | Chrome |
| GeeTest v4 matching shape | 16 of 16, 17.1 s | 0.01 | 6 of 6, 15.8 s | - | Chrome |
| GeeTest v4 icons in order | 14 of 16, 25.7 s | 0.0207 | 3 of 5, 39.6 s | - | off |
| Tencent slide | 16 of 16, 24.2 s | 0.008 | 4 of 4, 21.4 s | - | Chrome |
| Tencent click in order | 16 of 16, 33.9 s | 0.0119 | 4 of 4, 27.4 s | - | Chrome |
| NetEase Yidun slide | 15 of 15, 12.4 s (first run 13 of 15) | 0.008 | 5 of 5, 20 s | 5 of 5, 12.7 s | Chrome and Firefox |
| NetEase Yidun swap two tiles | 14 of 15, 20.0 s | 0.0114 | 5 of 5, 20.1 s | 5 of 5, 13.1 s | Chrome and Firefox |
| NetEase Yidun icons in order | 15 of 15, 20 s (first run 12 of 15) | 0.0153 | 5 of 5, 20.1 s | 5 of 5, 18.3 s | Chrome and Firefox |
| Dingxiang rotate | 15 of 16, 30.9 s (first run 11 of 13) | 0.008 | 5 of 5, 30.9 s | 5 of 5, 31.5 s | Chrome and Firefox |
| MTCaptcha | 15 of 15, 12.5 s | 0.0113 | 4 of 5, 9.2 s | 5 of 5, 24.2 s | Chrome and Firefox |
| Cutcaptcha jigsaw (Trusted input, Chrome) | 14 of 15, the solve itself 5.8 s (read after a fixed wait) | 0.008 a jigsaw (5 of 14 passes); a tick is free | - | - | Chrome |
| hCaptcha | 14 of 15, 14.8 s | 0.0321 | 4 of 5, 79.2 s | 5 of 5, 12.4 s | off |
| CyberSiARA animated letters | 14 of 14, 93.2 s | 0.01 | - | - | off |
| reCAPTCHA audio fallback | 12 of 12, 18.2 s | 0.01 | - | 0 of 2 | off |

The six 0.2.0 types (reCAPTCHA v2, GeeTest v3 and v4 slides, image text, AWS WAF, ALTCHA) keep their 0.2.0 numbers and
lists; they were not measured again. In the windowed check each passed 2 of 2. In headless Chrome one reCAPTCHA
attempt was not passed: Google gave that browser 16 picture rounds and refused it (0.23 credits), which is why the
windowed check exists.

GeeTest nine photos and MTCaptcha each had one container visit where no puzzle reached the extension; checked again in
a windowed Chrome for Testing on the measuring Mac: 5 of 5 each. GeeTest gobang's first container check was 3 of 5
("cells not read"): fixed (rows and columns read with a few pixels of tolerance), then 5 of 5. Confirmation pass on the
final build in a windowed Chrome, 1 attempt per listed type: 16 of 17, the miss reCAPTCHA v2 (Google's long picture
rounds for this connection that day; 0.15 credits).

**New**
- **GeeTest v4**: IconCrush, gobang, nine photos and the matching shape, each its own type and switch. The icon
  puzzle is built and off (below).
- **Tencent** slide and click in order; **NetEase Yidun** slide, swap two tiles and icons in order; **Dingxiang**
  rotate (see the table); **MTCaptcha**; **hCaptcha** (the families its demo serves today, read by the API's
  `HCaptchaTask`, 0.03 credits an answer); **Cutcaptcha** (Chrome, with Trusted input: its check takes only real
  input).
- **reCAPTCHA audio fallback** (its own switch): after three picture rounds without a pass, Google's audio challenge;
  the clip goes to the API's `AudioTask` (0.01 credits) and the words are typed.
- Each new type answers through a task of Browsa's captcha API that uses the same code as Browsa's cloud browsers.
  The extension reads what the page shows (the provider's own picture files, fetched from that provider's hosts
  only; the tiles' sizes; a frame's picture) and acts with the same hand-like pointer and keys as before.

**Not listed, with their numbers** (each ships off; Options, "Not ready yet")
- **hCaptcha**: 14 of 15 in headless Chrome (median 14.8 s, 0.03 credits a solve), 5 of 5 in Firefox, but worse in a
  window: 4 of 5 in the container (median 79 s, about 0.32 credits a solve) and 0 of 3 in a windowed Chrome on the
  measuring Mac (a fourth visit was stopped by hand). In a window hCaptcha's demo served mostly its "click the item
  connected to ..." scenes, which the service failed on after six answers each, every answer billed. The service has
  refused that family for free since 11:00 UTC (the extension then asks hCaptcha for another challenge);
  a windowed check after that fix was cut short by the workspace's hourly task limit: of its 1 counted visit, 0 passed (a picture family the service refused after six answers, 0.18 credits). Off; one switch in Options.
- **reCAPTCHA audio fallback**: 12 of 12 accepted (median 18.2 s, 0.01 credits), but Google showed a picture challenge
  (where the fallback starts) in only 12 of 27 visits; the other visits passed on the tick alone, so 15 attempts were
  not reached. Firefox: the clip could not be fetched (0 of 2). Off; one switch in Options.
- **GeeTest v4 icons in order**: 14 of 16 (median 25.7 s), 3 of 5 in the windowed check. Off.
- **CyberSiARA**: 14 of 14 accepted, but its device check let most fresh browsers through without the letters: 14
  attempts in 30 visits, under 15. Off.
- **Press & hold (HUMAN)**: the check never appeared to the measuring connection in 6 visits of a store's search
  pages; nothing to measure. Off (Chrome only, Trusted input).
- **In Firefox**: GeeTest v4's other puzzles (IconCrush 0 of 5, gobang 0 of 3: not solved in Firefox), Tencent (its
  demo never opened the puzzle in a headless Firefox: no attempt in 10 visits), Cutcaptcha (needs Trusted input).
  These are Chrome only.

**Changed**
- Permissions are unchanged. The background may now fetch a captcha's own picture files from each provider's own
  hosts (GeeTest, Tencent, NetEase Yidun, Dingxiang, CyberSiARA), the same files the page loaded; every other host is
  refused (`src/lib/origin.ts`, `FILE_HOSTS`).
- What is sent: for the new types, what the puzzle shows (its pictures, the tiles' sizes and positions; for GeeTest's
  IconCrush and gobang only which icon is on which tile) and, for the audio fallback, Google's sound clip. The privacy
  text says so.
- The test browsers run headless, never in a window.

**Tests**
- Detection fixtures for every new family (an ordinary page, and pages that only mention the provider or copy its
  class names without its scripts): 63 unit tests. The end-to-end suite (6 tests, the network test among them) passes
  in Chrome and Firefox; Firefox lint 0 errors, 0 warnings, 0 notices.

## 0.2.0 (22 Nov 2026, packaged, never uploaded: 0.3.0 replaces it)

Every type was measured again through the store package itself, in Chrome and in Firefox, on fresh challenges, counted
only when the site's own server accepted the answer. A type is on for a new install and listed, per browser, only with
at least 15 attempts and at least 9 in 10 accepted there. The numbers are all attempts made with the final builds.

| Type | Chrome: accepted | median | credits per solve | Firefox: accepted | median | credits per solve | Listed | How the verdict is read |
|---|---|---|---|---|---|---|---|---|
| reCAPTCHA v2 (checkbox) | **31 of 33** | 14.5 s | 0.0071 | **11 of 13** | 56.6 s | about 0.1 (see below) | Chrome only | Google's demo: its server answers "Verification Success" |
| GeeTest v3 slide | **15 of 15** | 12 s | 0.0091 | **15 of 15** | 12.2 s | 0.0096 | Chrome and Firefox | a public demo whose server validates with GeeTest |
| GeeTest v4 slide | **15 of 15** | 16.5 s | 0.0133 | **15 of 15** | 16.6 s | 0.0133 | Chrome and Firefox | a public demo whose server validates with GeeTest |
| Image text (22 Nov) | **14 of 15** | 9.4 s | 0.01 | **15 of 15** | 9.4 s | 0.01 | Chrome and Firefox | a public demo whose server answers "Correct!" / "Incorrect!" |
| AWS WAF captcha | **26 of 26** | 16 s | 0.0115 | **no puzzle shown in 15 visits** | - | - | Chrome only | AWS sets its token and serves the page behind the puzzle |
| ALTCHA | **30 of 30** | 4.3 s | free | **15 of 15** | 4.6 s | free | Chrome and Firefox | Browsa's own ALTCHA deployment: its server checks the proof |

**Confirmation pass on the final build** (22 Nov, Chrome, 5 attempts each, spaced out): reCAPTCHA v2 5 of 5, GeeTest v3 5 of 5, GeeTest v4 5 of 5, AWS WAF 5 of 5, ALTCHA 5 of 5. No miss.

**New**
- **ALTCHA** is listed in both browsers: the box is ticked like a hand and the page's own proof of work runs. Free,
  nothing is sent.
- **Options page** (panel, "Options"): for every type, "Solve" and "By itself" are separate switches; extra tries
  after a failed solve (0 to 3) and the wait before each; where the Solve button shows on the page; a skip list, or
  "only the sites below"; the sites where picture text is solved without asking; Trusted input; the server; export
  and import of the settings (the key stays out of the file unless you tick it).
- **A Solve button on the page**, shown only while a captcha waits for a click (Manual mode, or a type that does not
  solve by itself), next to the captcha or in a corner.
- **Right-click a picture captcha the detector missed**: "this picture is a captcha", then right-click its field,
  "the answer goes in this field". Remembered for the site (Options, Sites), removable.
- **What each solve cost**, in the panel's recent list, as the API charged it ("0.01 credits." or "Not charged.").
- **"That was wrong"**: one click on a paid solve the site refused tells Browsa. The panel shows what Browsa
  answered (reported, and whether anything was given back). Browsa decides about refunds; the extension promises
  none.
- **Free trial in the header**: "21 of 25 free solves left" when the service reports a trial with the balance (it
  does once the captcha API carries the `trial` field added with this release; until then the header shows the
  balance in credits).
- **Plain words for every failure, with what to do**: no key, key refused, free solves used up, today's free solves
  used, out of credits, monthly limit, a type the service has switched off, a site Browsa does not serve, too many
  solves at once, offline, the service unreachable. Where the API says what to do (its `fix`) and whether anything
  was charged (its `charged`), that is what is shown.
- One call per solve: the request is held by the API until the answer is ready (`waitSeconds`); there is no poll
  timer anywhere.
- Every text comes from `_locales/en/messages.json` (English complete; another language is one more file).

**Changed**
- **Image text costs 0.01 credits a solve** (the service's price since 22 Nov; it was 0.004). It stays listed: it was
  measured again on 22 Nov after the service changed how it reads (see "Image text" below).
- The panel is smaller: key, on/off, mode, Solve, the type switches, this site, recent solves. Everything else moved
  to Options.
- Keyboard and screen readers: every control has a name, Tab reaches each one with a visible ring (the on/off
  switch had none), the Auto/Manual switch takes the arrow keys, text contrast is at least 4.5 to 1.
- Permissions: `contextMenus` is new (the two right-click entries). Host access is unchanged; README "Permissions"
  says why it cannot be narrower.
- Firefox: needs Firefox 140 or later (the first with the built-in data consent the add-on declares); the consent
  now also names the host name of the site a captcha is solved on (`browsingActivity`); the Browsa "B" icons;
  `static/fonts/OFL.txt` names the right font.
- Store packages are reproducible for both browsers and the Firefox source zip (`npm run package:store`).

**Tests**
- Detection fixtures, positive and negative (ordinary forms, an article about captchas, lookalike class names, an
  `.svg` logo, a heavy page), as unit tests and again in real browsers.
- An end-to-end suite that loads the built package in Chrome for Testing and in Firefox, on local fixture pages,
  against a local stand-in for the API: first run, every failure message, every setting, Options, ordinary pages
  left alone, keyboard and contrast. It runs in CI for both browsers.
- A network test: the browser's only way out is a recording proxy; an install, a solve and a report may reach the
  page, the API and the welcome page, and nothing else.

**Not listed, and why** (each ships off; Options, "Not ready yet"), and image text
- **Image text** (listed): on 21 Nov it was below the bar (82 of 98 through the extension, both browsers; every answer was typed exactly as the service gave it, so the misses were the service's readings). The service reads it with a stronger model since 21 Nov 18:34 UTC, at 0.01 credits a solve since 22 Nov. Measured again through the final extension build on 22 Nov, 15 attempts per browser on the same demo: Chrome 14 of 15, Firefox 15 of 15, median 9.4 s in both, 0.01 credits a solve. Listed again in both browsers. As before, a site is asked once before its picture captchas are solved by themselves.
- **reCAPTCHA in Firefox**: under the bar where it could be measured, so it is off for a new install of the Firefox add-on and not on its list (in Chrome it is listed). 11 of 13 accepted, median 56.6 s from page load, about 10 answers (about 0.1 credits) a solve. The Firefox in the measurement is driven by geckodriver and says so to every site (`navigator.webdriver` is true), and Google answered with more and longer picture rounds (two attempts ran out of time). A person's own Firefox does not say that and should be treated like Chrome was, but that could not be measured here: an unsigned add-on can only be loaded into a driven Firefox. The run was stopped at 13 attempts: two misses already put 15 under the bar, and the solves had used up the workspace's hourly limit of the API. One switch in Options turns it on.
- **Cloudflare Turnstile**: nothing to credit. On Browsa's own widget (a real key, managed mode; the page's server asks Cloudflare's siteverify), in a Chrome that nothing is attached to, 14 of 15 visits passed by themselves and the extension did not act in any of them. In a browser driven over the debugging protocol Cloudflare shows the checkbox and does not take the click (0 of 2 in Chrome). Off and unlisted.
- **Cloudflare's check page**: the same click; not measured again (0 of 3 on 21 Nov with 0.1.1). Off and unlisted.
- **hCaptcha**: the captcha API has no hCaptcha task today (`GET /types`), so there is nothing to measure. Off and unlisted.
- **DataDome slider**: the API's slider task is switched off (`VisionEngine`, "off until a measured run passes"). Off and unlisted.
- **Press & hold**: no public page with a server verdict and no API task; Chrome only (it needs Trusted input), not available in Firefox. Off and unlisted.
- **Other GeeTest v4 puzzles** (icons, match, and so on): the API offers the slide task only; another puzzle is reported as "This puzzle type isn't supported yet".
- **reCAPTCHA v3**: nothing to solve in the page (a score only), so no minimum-score setting: the service's `minScore` belongs to its token task, which the extension does not use.
- **AWS WAF in Firefox**: no Firefox number. The page used for measuring let Firefox through without a puzzle in 15 of 16 visits (the one puzzle it showed fell in the minutes when the key was at its hourly limit). Off for a new install in Firefox (one switch in Options); the code is the same as in Chrome.
- A first measuring pass the same day found Firefox dropping 2 of 15 GeeTest v4 solves: Firefox stopped the add-on's
  background page 30 s into a pending request. Fixed before the numbers above were taken (the background now says it
  is busy while a request is out; a request ends by its own 40 s timeout; that failure is tried again).
- Source published under the MIT license (github.com/browsa-io/captcha-solver); `scripts/package.mjs` builds store
  zips that are identical on every machine; `scripts/hashes.mjs` prints every file's sha256 and compares a build with
  a published package (.zip, .crx or .xpi).

## 0.1.1 (21 Nov 2026, packaged, never uploaded: 0.2.0 replaces it)

From an independent end-user test of 0.1.0 as published.

**Says why, where you are**
- A small notice next to the captcha (dark, in its own closed shadow root) and a readable line in the panel's recent
  list for every solve that did not pass: type not supported, no key ("Get a free key"), key refused ("Open keys"),
  out of credits ("Buy credits"), monthly limit, solving off on this site ("Turn on", shown as "Not solved", not
  "Failed"), limits reached, GeeTest's network failure, a puzzle the site would not take.
- Pressing Solve always does something visible: it solves, says which setting is off, names an unsupported type
  (Arkose, MTCaptcha, Friendly Captcha, KeyCaptcha, Lemin, CaptchaFox, Tencent), or says no captcha was found.
- GeeTest "Network failure" after the slide: presses GeeTest's own Retry once, then reports it (about 8 s, was 76 s).

**Onboarding**
- A first install opens https://browsa.io/extension.
- With no key the panel shows one line, "Get a free key" (sign-up) and "I have a key" (the key field).

**Pages cannot spend your credits**
- Picture-text captchas are solved on their own only on sites where you said yes to "Solve picture captchas on this
  site?" (asked once, in the notice); the Solve button always works.
- Provider widgets solve on their own only when they come from the provider: reCAPTCHA, hCaptcha and DataDome by the
  frame's address, GeeTest and AWS WAF by the hosts of the page's scripts. Class names no longer count.
- At most 3 automatic solves per page load and 10 per site per hour, with a notice when reached.
- After an answer is typed, and again after you submit, the next picture on the page waits 30 s unless you press
  Solve. A picture already solved is never sent again (the Solve button types the remembered answer).
- A key the API refused is not sent again until it changes.

**Panel**
- Header: the short name "Browsa Solver", the balance on one line, a red "Key refused" state with the fix and Solve
  disabled, checked again when the key changes; "0 credits" with "Buy credits".
- "Typed" is now "Answer typed", with "The site checks it when you send the form."
- Off: the whole panel dims with "The solver is off" and a Turn on button.
- Settings are now "Advanced": Trusted input, Enter after typing, skipped sites, sites allowed for picture text, and
  the server address with a validation message.
- Per-site "Picture text" switch next to "Skip site".

**New types** (off by default until they pass on public pages)
- Cloudflare Turnstile and Cloudflare's check page: the checkbox is clicked like a hand (no API call).
- Altcha: ticks the box and waits for the page's proof of work (no API call).
- Press & hold (HUMAN): held until it fills; needs Trusted input (no API call).
- hCaptcha: checkbox, and picture challenges through the new `HCaptchaClassification` API task.
- DataDome slider: gap from the API's slider task, then a hand's drag.
- reCAPTCHA v3 has nothing to solve in the browser (a score only); Arkose is detected and reported, never solved.

**Automation build**
- Outcome on the page for scripts: `<html data-browsa-captcha="solving:recaptcha | solved:recaptcha | failed:text:error_key_denied_access | ...">`
  and a `browsa-captcha` event on `document`. Never in the store build.
- The key can come from `BROWSA_API_KEY` at build time instead of a file.

**Firefox**
- `npm run build -- --target=firefox`: event page, add-on id `captcha-solver@browsa.io`, Firefox 121+, data-collection
  declaration; Trusted input and Press & hold are not available there (no debugger API) and the panel says so.

## 0.1.0 (17 Nov 2026)

First release: reCAPTCHA v2, GeeTest v3/v4 slides, AWS WAF, image text.
