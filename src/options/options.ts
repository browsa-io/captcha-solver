// The settings page: everything the panel has no room for. Each control saves as it changes.
import { GLYPHS } from '../lib/glyphs';
import { type ButtonPos, type Config, type Kind, KINDS, KIND_INFO, IS_FIREFOX, apiBaseProblem, exported, imported, listed, load, save, enableTrusted, waitsForTrusted, setTypeMode, typeMode, type TypeMode } from '../lib/config';
import { localize, t, type MsgKey } from '../lib/i18n';
import { tagLinks } from '../lib/source';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
let cfg: Config;
let savedTimer = 0;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

async function update(c: Partial<Config>) {
  cfg = await save(c);
  render();
  const s = $('saved');
  s.textContent = t('saved');
  clearTimeout(savedTimer);
  savedTimer = window.setTimeout(() => { s.textContent = ''; }, 1600);
}

function typeRow(k: Kind): HTMLTableRowElement {
  const tr = el('tr');
  tr.dataset.type = k;
  const name = el('th', '', KIND_INFO[k].name);
  name.scope = 'row';
  const g = el('span', 'glyph');
  g.setAttribute('aria-hidden', 'true');
  const mark = KIND_INFO[k].mark;
  if (mark) {
    const img = el('img');
    img.src = 'marks/' + mark;
    img.alt = '';
    img.width = 16;
    img.height = 16;
    g.classList.add('mark');
    g.append(img);
  } else {
    // parsed, not assigned as HTML: the glyphs are our own fixed strings, and Firefox's validator flags innerHTML
    g.append(document.importNode(new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[KIND_INFO[k].glyph]}</svg>`, 'image/svg+xml').documentElement, true));
  }
  name.prepend(g);
  const na = IS_FIREFOX && !!KIND_INFO[k].trusted;
  const sel = el('select');
  sel.setAttribute('aria-label', t('l_type_mode', KIND_INFO[k].name));
  sel.disabled = na;
  sel.addEventListener('change', () => update(setTypeMode(cfg, k, sel.value as TypeMode)));
  const choice = el('td');
  choice.append(sel);
  const { credits, manual, trusted } = KIND_INFO[k];
  const note = el('td', 'note', na ? t('t_no_trusted_firefox') : manual ? t('cost_right_click')
    : credits ? (trusted ? t('cost_credits_trusted') : t('cost_credits')) : trusted ? t('cost_free_trusted') : t('cost_in_page'));
  if (trusted && !IS_FIREFOX) {
    const b = el('button', 'ghost sm', t('a_enable'));
    b.type = 'button';
    b.setAttribute('aria-label', t('l_enable_trusted', KIND_INFO[k].name));
    b.addEventListener('click', async () => { if (await enableTrusted()) void update({}); });
    note.append(' ', b);
  }
  tr.append(name, choice, note);
  return tr;
}

const lines = (v: string) => v.split(/[\s,]+/).filter(Boolean);

const maskKey = (k: string) => k ? k.slice(0, 9) + '••••' + k.slice(-4) : t('o_key_none');

function render() {
  $('keyMasked').textContent = maskKey(cfg.apiKey);
  $('changeKey').hidden = false;
  for (const tr of Array.from(document.querySelectorAll<HTMLTableRowElement>('tr[data-type]'))) {
    const k = tr.dataset.type as Kind;
    const sel = tr.querySelector('select')!;
    const modes: TypeMode[] = KIND_INFO[k].manual ? ['ask', 'off'] : ['on', 'ask', 'off'];
    const waits = waitsForTrusted(cfg, k);
    sel.replaceChildren(...(waits ? [new Option(t('mode_waits'), 'wait'), new Option(t('mode_off'), 'off')] : modes.map((m) => new Option(t(`mode_${m}` as MsgKey), m))));
    sel.value = IS_FIREFOX && KIND_INFO[k].trusted ? 'off' : waits ? 'wait' : typeMode(cfg, k);
    const enable = tr.querySelector('button');
    if (enable) enable.hidden = !waits;
  }
  const set = (id: string, v: string) => { const e = $<HTMLInputElement>(id); if (document.activeElement !== e) e.value = v; };
  set('retries', String(cfg.retries));
  set('retryDelay', String(cfg.retryDelay));
  $<HTMLInputElement>('retryDelay').disabled = cfg.retries === 0;
  $<HTMLSelectElement>('button').value = cfg.button;
  document.querySelectorAll<HTMLInputElement>('input[name=mode]').forEach((r) => { r.checked = (r.value === 'auto') === cfg.auto; });
  document.querySelectorAll<HTMLInputElement>('input[name=siteMode]').forEach((r) => { r.checked = r.value === cfg.siteMode; });
  $('skipField').hidden = cfg.siteMode !== 'all';
  $('onlyField').hidden = cfg.siteMode !== 'allow';
  set('skip', cfg.skip.join('\n'));
  set('only', cfg.only.join('\n'));
  set('textSites', cfg.textSites.join('\n'));
  const ul = $('custom');
  ul.replaceChildren();
  const hosts = Object.keys(cfg.custom).sort();
  if (!hosts.length) ul.append(el('li', 'empty', t('o_custom_none')));
  for (const h of hosts) {
    const li = el('li');
    const rm = el('button', 'ghost sm', t('a_remove'));
    rm.type = 'button';
    rm.setAttribute('aria-label', t('l_remove_site', h));
    rm.addEventListener('click', () => {
      const custom = { ...cfg.custom };
      delete custom[h];
      void update({ custom });
    });
    li.append(el('span', 'host', h), el('code', '', `${cfg.custom[h].img} → ${cfg.custom[h].input}`), rm);
    ul.append(li);
  }
  $<HTMLInputElement>('trustedInput').checked = cfg.trustedInput;
  $('trustedRow').hidden = IS_FIREFOX;
  $('permDebugger').hidden = IS_FIREFOX;
  $('trustedNote').textContent = IS_FIREFOX ? t('o_trusted_firefox') : t('o_trusted_hint');
  $<HTMLInputElement>('submitText').checked = cfg.submitText;
  set('apiBase', cfg.apiBase);
}

async function main() {
  localize();
  tagLinks(document, 'options');                     // the footer's Help link
  document.title = t('options_title');
  cfg = await load();
  $('version').textContent = 'v' + chrome.runtime.getManifest().version;
  for (const k of KINDS) (listed(k) ? $('typeRows') : $('unlistedRows')).append(typeRow(k));
  render();
  const target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
  for (let d = target?.closest('details'); d; d = d.parentElement?.closest('details')) d.open = true;
  target?.scrollIntoView();

  const number = (id: 'retries' | 'retryDelay') => $(id).addEventListener('change', (e) => {
    const v = (e.target as HTMLInputElement).value;
    if (v !== '') void update({ [id]: Number(v) } as Partial<Config>).then(() => { (e.target as HTMLInputElement).value = String(cfg[id]); });
  });
  number('retries');
  number('retryDelay');
  $('changeKey').addEventListener('click', () => { $('keyEdit').hidden = false; $('newKey').focus(); });
  $('saveNewKey').addEventListener('click', async () => {
    const v = $<HTMLInputElement>('newKey').value.trim();
    if (!v) return;
    $<HTMLInputElement>('newKey').value = '';
    $('keyEdit').hidden = true;
    await update({ apiKey: v });                     // the background checks the new key (storage change)
  });
  $('newKey').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('saveNewKey').click(); });
  $('typeFilter').addEventListener('input', (e) => {
    const q = (e.target as HTMLInputElement).value.trim().toLowerCase();
    document.querySelectorAll<HTMLTableRowElement>('#typeRows tr, #unlistedRows tr').forEach((tr) => {
      tr.hidden = !!q && !KIND_INFO[tr.dataset.type as Kind].name.toLowerCase().includes(q);
    });
  });
  const all = (on: boolean) => update({ types: Object.fromEntries(KINDS.map((k) => [k, !listed(k) || (IS_FIREFOX && KIND_INFO[k].trusted) ? cfg.types[k] : on])) as Config['types'] });
  $('allOn').addEventListener('click', () => all(true));
  $('allOff').addEventListener('click', () => all(false));
  $('button').addEventListener('change', (e) => update({ button: (e.target as HTMLSelectElement).value as ButtonPos }));
  document.querySelectorAll<HTMLInputElement>('input[name=mode]').forEach((r) => {
    r.addEventListener('change', () => { if (r.checked) void update({ auto: r.value === 'auto' }); });
  });
  document.querySelectorAll<HTMLInputElement>('input[name=siteMode]').forEach((r) => {
    r.addEventListener('change', () => { if (r.checked) void update({ siteMode: r.value as Config['siteMode'] }); });
  });
  for (const id of ['skip', 'only', 'textSites'] as const) {
    $(id).addEventListener('change', (e) => update({ [id]: lines((e.target as HTMLTextAreaElement).value) } as Partial<Config>));
  }
  $('submitText').addEventListener('change', (e) => update({ submitText: (e.target as HTMLInputElement).checked }));
  $('trustedInput').addEventListener('change', async (e) => {
    const box = e.target as HTMLInputElement;
    if (!box.checked) return void update({ trustedInput: false });
    if (await enableTrusted()) void update({}); else box.checked = false;
  });

  const baseCheck = () => {
    const inp = $<HTMLInputElement>('apiBase');
    const v = inp.value.trim();
    const problem = v ? apiBaseProblem(v) : 'server_needed';
    inp.classList.toggle('bad', !!problem);
    inp.setAttribute('aria-invalid', String(!!problem));
    const m = $('apiBaseMsg');
    m.hidden = !problem;
    m.className = 'fieldmsg';
    m.textContent = problem ? t(problem as MsgKey) : '';
    return problem ? '' : v;
  };
  $('apiBase').addEventListener('input', baseCheck);
  $('apiBase').addEventListener('change', async () => {
    const v = baseCheck();
    if (v && v !== cfg.apiBase) {
      await update({ apiBase: v });
      void chrome.runtime.sendMessage({ cmd: 'balance' }).catch(() => null);
    }
  });

  $('export').addEventListener('click', () => {
    const data = JSON.stringify(exported(cfg, $<HTMLInputElement>('exportKey').checked), null, 2) + '\n';
    const a = el('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = 'browsa-solver-settings.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    $('backupMsg').textContent = t($<HTMLInputElement>('exportKey').checked ? 'o_exported_key' : 'o_exported');
  });
  $('import').addEventListener('click', () => $<HTMLInputElement>('importFile').click());
  $('importFile').addEventListener('change', async (e) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    (e.target as HTMLInputElement).value = '';
    if (!f) return;
    const r = imported(await f.text(), cfg);
    if (!r.config) { $('backupMsg').textContent = t(r.error === 'not_json' ? 'o_import_not_json' : 'o_import_not_settings'); return; }
    await chrome.storage.local.set({ config: r.config });
    cfg = await load();
    render();
    $('backupMsg').textContent = t('o_imported');
  });
  chrome.storage.onChanged.addListener((ch) => { if (ch.config) void load().then((c) => { cfg = c; render(); }); });
}

void main();
