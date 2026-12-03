import { colors, radii, shadows, typography } from './tokens.ts';

function kebab(value: string): string {
  return value.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

/**
 * Builds the Tailwind CSS v4 `@theme` block from the tokens. Each token becomes a CSS custom
 * property and a Tailwind utility (e.g. `--color-navy` → `bg-navy`, `text-navy`).
 */
export function buildThemeCss(): string {
  const lines: string[] = [
    '/* Generated from packages/design-tokens/src/tokens.ts — do not edit by hand. */',
    '/* Regenerate with: pnpm tokens:generate */',
    '@theme {',
  ];

  for (const [name, value] of Object.entries(colors)) {
    lines.push(`  --color-${kebab(name)}: ${value};`);
  }
  lines.push(`  --font-sans: ${typography.fontFamily.sans};`);
  for (const [name, value] of Object.entries(radii)) {
    lines.push(`  --radius-${name}: ${value === 9999 ? '9999px' : `${value / 16}rem`};`);
  }
  for (const [name, value] of Object.entries(shadows)) {
    lines.push(`  --shadow-${name}: ${value};`);
  }
  lines.push('}', '');
  return lines.join('\n');
}
