import { describe, expect, it } from 'vitest';
import { resources } from './resources.ts';

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Map<string, string> {
  const result = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      result.set(path, value);
    } else {
      for (const [k, v] of flatten(value, path)) result.set(k, v);
    }
  }
  return result;
}

const placeholders = (text: string) =>
  [...text.matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1]).sort();

describe('translations', () => {
  const en = resources.en as unknown as Record<string, Tree>;
  const el = resources.el as unknown as Record<string, Tree>;

  it('define the same namespaces in every language', () => {
    expect(Object.keys(el).sort()).toEqual(Object.keys(en).sort());
  });

  for (const namespace of Object.keys(en)) {
    describe(namespace, () => {
      const enKeys = flatten(en[namespace] as Tree);
      const elKeys = flatten(el[namespace] as Tree);

      it('Greek has exactly the English keys', () => {
        expect([...elKeys.keys()].sort()).toEqual([...enKeys.keys()].sort());
      });

      it('no translation is empty', () => {
        for (const [key, value] of [...enKeys, ...elKeys]) {
          expect(value.trim(), key).not.toBe('');
        }
      });

      it('interpolation placeholders match between languages', () => {
        for (const [key, value] of enKeys) {
          expect(placeholders(elKeys.get(key) ?? ''), key).toEqual(placeholders(value));
        }
      });
    });
  }
});
