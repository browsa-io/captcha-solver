// Where the extension's links and API calls come from (src/lib/source.ts): every browsa.io link it opens carries
// utm_source=extension, the screen it was on and the version; every API call says which client made it. Nothing else.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { load } from './load.mjs';
import { TAGGED, VERSION } from './links.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const S = await load('src/lib/source.ts');
const SF = await load('src/lib/source.ts', { target: 'firefox' });
const R = await load('src/lib/reasons.ts');
const M = await load('src/lib/money.ts');

test('a browsa.io link carries the three utm tags: source, the screen, the version', () => {
  assert.equal(S.VERSION, VERSION);
  const u = new URL(S.tagged('https://app.browsa.io/signup', 'popup'));
  assert.equal(u.origin + u.pathname, 'https://app.browsa.io/signup');
  assert.deepEqual([...u.searchParams], [['utm_source', 'extension'], ['utm_medium', 'popup'], ['utm_campaign', `captcha-solver-${VERSION}`]]);
  for (const m of ['popup', 'welcome', 'options', 'error']) assert.equal(new URL(S.tagged('https://browsa.io/extension', m)).searchParams.get('utm_medium'), m);
  // a query already there is kept, and the tags come after it
  assert.equal(S.tagged('https://browsa.io/extension?from=install', 'welcome'), TAGGED('https://browsa.io/extension?from=install', 'welcome'));
  // a link that already says where it came from is not changed (no double tags)
  const once = S.tagged('https://app.browsa.io/signup', 'popup');
  assert.equal(S.tagged(once, 'error'), once);
});

test('only https links to browsa.io and its subdomains are tagged; anything else is left as it was', () => {
  for (const href of ['https://github.com/browsa-io/captcha-solver', 'http://browsa.io/extension', 'https://browsa.io.evil.example/x',
    'https://notbrowsa.io/', 'privacy.html', 'chrome-extension://abc/options.html', 'mailto:support@browsa.io', '', 'not a url']) {
    assert.equal(S.tagged(href, 'popup'), href, href);
  }
  assert.match(S.tagged('https://captcha.browsa.io/types', 'error'), /utm_source=extension/);
  assert.match(S.tagged('https://BROWSA.IO/pricing', 'popup'), /utm_source=extension/);
});

test('the API client header: name, version and browser family, nothing else', () => {
  assert.equal(S.CLIENT_HEADER, 'X-Browsa-Client');
  assert.equal(S.CLIENT, `captcha-extension/${VERSION} (chrome)`);
  assert.equal(SF.CLIENT, `captcha-extension/${VERSION} (firefox)`);
  assert.match(S.CLIENT, /^captcha-extension\/\d+\.\d+\.\d+ \((chrome|firefox)\)$/);
});

test('every failure link and key notice is tagged as opened from an error', () => {
  for (const r of ['no_key', 'error_key_denied_access', 'trial_used', 'trial_daily', 'needs_credits', 'error_zero_balance', 'error_budget_exceeded', 'account_unverified']) {
    const l = R.explain(r).link;
    assert.ok(l, r);
    assert.equal(new URL(l.href).searchParams.get('utm_medium'), 'error', r);
  }
  for (const state of ['refused', 'trial_used', 'no_credits']) {
    assert.equal(new URL(M.keyNotice({ state, at: Date.now() }).link.href).searchParams.get('utm_medium'), 'error', state);
  }
});

test('tagLinks: the panel and Options tag their own browsa.io links only', () => {
  const html = fs.readFileSync(path.join(root, 'src/popup/popup.html'), 'utf8');
  const { document } = new JSDOM(html).window;
  S.tagLinks(document, 'popup');
  const hrefs = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'));
  assert.ok(hrefs.includes(TAGGED('https://app.browsa.io/signup', 'popup')), hrefs.join(' '));
  assert.ok(hrefs.includes(TAGGED('https://browsa.io/extension', 'popup')), hrefs.join(' '));
  assert.ok(hrefs.includes('privacy.html'));
  const opts = new JSDOM(fs.readFileSync(path.join(root, 'src/options/options.html'), 'utf8')).window.document;
  S.tagLinks(opts, 'options');
  const oh = [...opts.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'));
  assert.ok(oh.includes(TAGGED('https://browsa.io/extension', 'options')), oh.join(' '));
  assert.ok(oh.includes('https://github.com/browsa-io/captcha-solver'), 'the source link is not tagged');
});

test('first run: the panel leads with "Create a free account" (25 free solves, no card), "I have a key" second', () => {
  const html = fs.readFileSync(path.join(root, 'src/popup/popup.html'), 'utf8');
  const en = JSON.parse(fs.readFileSync(path.join(root, 'src/_locales/en/messages.json'), 'utf8'));
  const { document } = new JSDOM(html).window;
  const box = document.getElementById('onboard');
  const [first, second, third] = [...box.children];
  assert.equal(first.id, 'getKey');
  assert.ok(first.classList.contains('primary'));
  assert.equal(en[first.dataset.i18n].message, 'Create a free account');
  assert.equal(first.getAttribute('aria-describedby'), 'onboardNote');
  assert.equal(second.id, 'onboardNote');
  assert.match(en[second.dataset.i18n].message, /^25 free solves, no card\./);
  assert.equal(third.id, 'haveKey');
  assert.equal(third.tagName, 'BUTTON');
  assert.equal(en[third.dataset.i18n].message, 'I have a key');
});

test('the built package: the version in the code is the manifest version, the header and tags are in it', () => {
  const out = 't-' + Math.random().toString(36).slice(2);
  execFileSync('node', ['scripts/build.mjs', `--out=${out}`], { cwd: root, stdio: 'pipe' });
  const dir = path.join(root, 'dist', out);
  try {
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    const bg = fs.readFileSync(path.join(dir, 'background.js'), 'utf8');
    assert.ok(bg.includes(JSON.stringify(manifest.version)), 'the bundle carries the manifest version');
    assert.match(bg, /X-Browsa-Client/);
    assert.match(fs.readFileSync(path.join(dir, 'popup.js'), 'utf8'), /utm_source/);
    assert.deepEqual(manifest.permissions, ['storage', 'contextMenus'], 'no new permission');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
