import { describe, expect, it } from 'vitest';
import { colors, palette } from './tokens.ts';
import { WCAG_AA, contrastRatio } from './contrast.ts';

const surfaces = { surface: colors.surface, background: colors.background } as const;

describe('contrastRatio', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
  });

  it('is symmetric', () => {
    expect(contrastRatio(palette.navy, palette.surface)).toBeCloseTo(
      contrastRatio(palette.surface, palette.navy),
      10,
    );
  });

  it('rejects malformed colours', () => {
    expect(() => contrastRatio('red', '#FFFFFF')).toThrow();
  });
});

describe('text colours meet WCAG 2.2 AA (4.5:1) on every surface', () => {
  const textTokens = [
    'text',
    'textMuted',
    'navy',
    'clinicalBlueText',
    'tealText',
    'warningText',
    'criticalText',
  ] as const;

  for (const token of textTokens) {
    for (const [surfaceName, surface] of Object.entries(surfaces)) {
      it(`${token} on ${surfaceName}`, () => {
        expect(contrastRatio(colors[token], surface)).toBeGreaterThanOrEqual(WCAG_AA.normalText);
      });
    }
  }

  it.each(['infoSurface', 'successSurface', 'warningSurface', 'criticalSurface'] as const)(
    'status text is readable on %s',
    (tinted) => {
      expect(contrastRatio(colors.text, colors[tinted])).toBeGreaterThanOrEqual(WCAG_AA.normalText);
    },
  );
});

describe('textSecondary', () => {
  it('meets 4.5:1 on white surfaces, where it may be used', () => {
    expect(contrastRatio(colors.textSecondary, colors.surface)).toBeGreaterThanOrEqual(
      WCAG_AA.normalText,
    );
  });
  it('does NOT meet 4.5:1 on the page background (use textMuted there)', () => {
    expect(contrastRatio(colors.textSecondary, colors.background)).toBeLessThan(WCAG_AA.normalText);
  });
});

describe('navigation', () => {
  it('selected nav text is readable on the selected fill', () => {
    expect(contrastRatio(colors.navy, colors.navySubtle)).toBeGreaterThanOrEqual(
      WCAG_AA.normalText,
    );
  });
});

describe('white text on filled buttons meets 4.5:1', () => {
  it.each(['navy', 'navyHover', 'clinicalBlue', 'clinicalBlueHover', 'critical'] as const)(
    '%s',
    (fill) => {
      expect(contrastRatio(colors.onPrimary, colors[fill])).toBeGreaterThanOrEqual(
        WCAG_AA.normalText,
      );
    },
  );
});

describe('non-text graphics and borders meet 3:1', () => {
  it.each(['clinicalBlue', 'teal', 'warning', 'critical', 'borderStrong', 'focusRing'] as const)(
    '%s on surface',
    (token) => {
      expect(contrastRatio(colors[token], colors.surface)).toBeGreaterThanOrEqual(WCAG_AA.nonText);
    },
  );
});

describe('documented limitations of brand colours', () => {
  // These assertions document why the *Text variants exist. If the palette changes so that the
  // brand colours become text-safe, update the guidelines and these tests together.
  it('teal and warning are not text-safe on white', () => {
    expect(contrastRatio(palette.teal, palette.surface)).toBeLessThan(WCAG_AA.normalText);
    expect(contrastRatio(palette.warning, palette.surface)).toBeLessThan(WCAG_AA.normalText);
  });
});
