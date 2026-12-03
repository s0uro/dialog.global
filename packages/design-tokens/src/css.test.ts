import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildThemeCss } from './css.ts';

describe('generated tokens.css', () => {
  it('is up to date with tokens.ts (run `pnpm tokens:generate` if this fails)', () => {
    const committed = readFileSync(
      fileURLToPath(new URL('../css/tokens.css', import.meta.url)),
      'utf8',
    );
    expect(committed).toBe(buildThemeCss());
  });

  it('exposes the clinical palette as Tailwind theme variables', () => {
    const css = buildThemeCss();
    expect(css).toContain('--color-navy: #16324F;');
    expect(css).toContain('--color-clinical-blue: #2878B8;');
    expect(css).toContain('--color-teal-text: #12756F;');
    expect(css).toContain('--font-sans:');
  });
});
