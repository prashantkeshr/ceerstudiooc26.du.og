import { describe, it, expect } from 'vitest';
import { familyOf, facesToDataUrlCss, facesToFileCss, stripFontFaces, type FontFace } from '../services/exports/fontEmbed';

const face: FontFace = {
  family: 'Lora', weight: '400 700', style: 'normal', unicodeRange: 'U+0000-00FF',
  display: 'swap', filename: 'lora-latin-var.woff2', bytes: new Uint8Array([1, 2, 3, 4]),
};

describe('fontEmbed', () => {
  it('derives the CSS family name from a font key', () => {
    expect(familyOf('lora')).toBe('Lora');
    expect(familyOf('plusJakarta')).toBe('Plus Jakarta Sans');
    expect(familyOf('noto')).toBe('Noto Sans Devanagari');
  });

  it('builds a data-URL @font-face preserving weight and unicode-range', () => {
    const css = facesToDataUrlCss([face]);
    expect(css).toContain("font-family:'Lora'");
    expect(css).toContain('font-weight:400 700');
    expect(css).toContain('unicode-range:U+0000-00FF');
    expect(css).toContain('src:url(data:font/woff2;base64,');
    expect(css).toContain('AQIDBA=='); // base64 of [1,2,3,4]
  });

  it('builds a file-URL @font-face for ZIP exports', () => {
    expect(facesToFileCss([face], 'fonts')).toContain("url('fonts/lora-latin-var.woff2')");
  });

  it('strips existing @font-face blocks from CSS', () => {
    const css = '@font-face{font-family:"X";src:url(/x.woff2)}\n.a{color:red}';
    expect(stripFontFaces(css).trim()).toBe('.a{color:red}');
  });
});
