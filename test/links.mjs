// The address a link of the extension carries (src/lib/source.ts): the place, then where it was opened from.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const VERSION = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
export const TAGGED = (href, medium) => `${href}${href.includes('?') ? '&' : '?'}utm_source=extension&utm_medium=${medium}&utm_campaign=captcha-solver-${VERSION}`;
/** A link shown with a failure (the fix it names). */
export const ERR = (href) => TAGGED(href, 'error');
