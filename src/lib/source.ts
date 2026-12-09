// Where the extension's links and API calls come from, so that Browsa can count them: nothing about the person.
//   - a link to browsa.io or app.browsa.io carries utm_source=extension, utm_medium=<the screen it was on> and
//     utm_campaign=captcha-solver-<version> (the site's first-visit record and the signup read these);
//   - every call to the captcha API carries X-Browsa-Client: captcha-extension/<version> (<chrome|firefox>).
// Both say only the extension's version, the browser family and which screen a link was on. Nothing is stored.
import { TARGET } from './config';

declare const __VERSION__: string;

export const VERSION = typeof __VERSION__ === 'string' ? __VERSION__ : '0.0.0';
export const BROWSER = TARGET === 'firefox' ? 'firefox' : 'chrome';

/** The screen a link was opened from. */
export type Medium = 'popup' | 'welcome' | 'options' | 'error';

export const CLIENT_HEADER = 'X-Browsa-Client';
export const CLIENT = `captcha-extension/${VERSION} (${BROWSER})`;

const OURS = /^(?:[a-z0-9-]+\.)*browsa\.io$/;

/** The link with the extension's utm tags when it goes to browsa.io or a subdomain over https; any other link (the
 * source on GitHub, the privacy page inside the extension) is returned as it was. Tags already on it are kept. */
export function tagged(href: string, medium: Medium): string {
  let u: URL;
  try { u = new URL(href); } catch { return href; }
  if (u.protocol !== 'https:' || !OURS.test(u.hostname.toLowerCase())) return href;
  if (u.searchParams.has('utm_source')) return href;
  u.searchParams.set('utm_source', 'extension');
  u.searchParams.set('utm_medium', medium);
  u.searchParams.set('utm_campaign', `captcha-solver-${VERSION}`);
  return u.toString();
}

/** Tags every browsa.io link already in a page of the extension (the panel's and Options' fixed links). */
export function tagLinks(root: ParentNode, medium: Medium): void {
  root.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((a) => {
    const href = a.getAttribute('href') || '';
    const t = tagged(href, medium);
    if (t !== href) a.setAttribute('href', t);
  });
}
