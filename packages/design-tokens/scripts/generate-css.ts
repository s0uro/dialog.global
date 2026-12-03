import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildThemeCss } from '../src/css.ts';

const target = fileURLToPath(new URL('../css/tokens.css', import.meta.url));
writeFileSync(target, buildThemeCss(), 'utf8');
console.log(`Wrote ${target}`);
