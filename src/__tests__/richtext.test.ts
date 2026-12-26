import { describe, it, expect } from 'vitest';
import { parseInline, toPlainText, hasInlineMarkup } from '../core/richtext/inline';

describe('parseInline', () => {
  it('returns a single text token for plain text', () => {
    expect(parseInline('hello world')).toEqual([{ type: 'text', text: 'hello world' }]);
  });

  it('parses bold', () => {
    expect(parseInline('a **b** c')).toEqual([
      { type: 'text', text: 'a ' },
      { type: 'bold', text: 'b' },
      { type: 'text', text: ' c' },
    ]);
  });

  it('parses italic with either marker', () => {
    expect(parseInline('*x* _y_')).toEqual([
      { type: 'italic', text: 'x' },
      { type: 'text', text: ' ' },
      { type: 'italic', text: 'y' },
    ]);
  });

  it('prefers bold over italic for double asterisks', () => {
    expect(parseInline('**bold**')).toEqual([{ type: 'bold', text: 'bold' }]);
  });

  it('parses links', () => {
    expect(parseInline('see [docs](https://x.io) now')).toEqual([
      { type: 'text', text: 'see ' },
      { type: 'link', text: 'docs', url: 'https://x.io' },
      { type: 'text', text: ' now' },
    ]);
  });

  it('leaves unmatched markers as literal text', () => {
    expect(parseInline('2 * 3 = 6')).toEqual([{ type: 'text', text: '2 * 3 = 6' }]);
  });
});

describe('toPlainText', () => {
  it('strips markup', () => {
    expect(toPlainText('**Led** a *team* building [X](https://x.io)')).toBe('Led a team building X');
  });
  it('keeps urls when asked', () => {
    expect(toPlainText('see [docs](https://x.io)', { urls: true })).toBe('see docs (https://x.io)');
  });
});

describe('hasInlineMarkup', () => {
  it('detects markup', () => {
    expect(hasInlineMarkup('plain')).toBe(false);
    expect(hasInlineMarkup('a **b**')).toBe(true);
    expect(hasInlineMarkup('[a](b)')).toBe(true);
  });
});
