import type { FontKey } from '../../core/models/types';
import { FONTS } from '../../features/resume-studio/fonts';

// ---------------------------------------------------------------------------
// Make exports truly offline by bundling the fonts they use. The app already
// ships every family as a local @font-face (see styles/fonts.css); here we read
// those rules back from the live document, fetch the actual WOFF2 bytes, and
// hand them to an export either as base64 data URLs (single-file HTML) or as
// real files to drop into a ZIP. Only the families a document actually uses are
// embedded, so exports stay lean.
// ---------------------------------------------------------------------------

export interface FontFace {
  family: string;
  weight: string;
  style: string;
  unicodeRange: string;
  display: string;
  filename: string;
  bytes: Uint8Array;
}

/** The CSS family name for a font key (first name in its stack). */
export function familyOf(key: FontKey): string {
  const stack = FONTS.find((f) => f.key === key)?.stack ?? '';
  const first = stack.split(',')[0].trim();
  return first.replace(/^['"]|['"]$/g, '');
}

function firstUrl(src: string): string | null {
  const m = /url\(\s*(['"]?)([^'")]+)\1\s*\)/.exec(src);
  return m ? m[2] : null;
}

function basename(url: string): string {
  try { return new URL(url, location.href).pathname.split('/').pop() || 'font.woff2'; }
  catch { return url.split('/').pop() || 'font.woff2'; }
}

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(bin);
}

/**
 * Read every @font-face in the document for the given font keys and fetch their
 * WOFF2 bytes. Unreachable faces are skipped so an export never fails over a
 * font. A variable font maps to one file covering many weights.
 */
export async function collectFontFaces(keys: FontKey[]): Promise<FontFace[]> {
  const families = new Set(keys.map(familyOf));
  const seen = new Set<string>();
  const jobs: Promise<FontFace | null>[] = [];

  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try { rules = sheet.cssRules; } catch { continue; }
    for (let i = 0; i < rules.length; i++) {
      const rule = rules[i];
      if (!(rule instanceof CSSFontFaceRule)) continue;
      const style = rule.style;
      const family = style.getPropertyValue('font-family').replace(/^['"]|['"]$/g, '').trim();
      if (!families.has(family)) continue;
      const url = firstUrl(style.getPropertyValue('src'));
      if (!url) continue;
      const key = `${family}|${style.getPropertyValue('font-weight')}|${url}`;
      if (seen.has(key)) continue;
      seen.add(key);
      jobs.push((async (): Promise<FontFace | null> => {
        try {
          const res = await fetch(url);
          if (!res.ok) return null;
          const bytes = new Uint8Array(await res.arrayBuffer());
          return {
            family,
            weight: style.getPropertyValue('font-weight') || '400',
            style: style.getPropertyValue('font-style') || 'normal',
            unicodeRange: style.getPropertyValue('unicode-range') || '',
            display: style.getPropertyValue('font-display') || 'swap',
            filename: basename(url),
            bytes,
          };
        } catch { return null; }
      })());
    }
  }
  return (await Promise.all(jobs)).filter((f): f is FontFace => f !== null);
}

function faceCss(f: FontFace, src: string): string {
  const parts = [
    `font-family:'${f.family}'`,
    `font-style:${f.style}`,
    `font-weight:${f.weight}`,
    `font-display:${f.display}`,
    `src:${src}`,
  ];
  if (f.unicodeRange) parts.push(`unicode-range:${f.unicodeRange}`);
  return `@font-face{${parts.join(';')}}`;
}

/** @font-face rules with the WOFF2 inlined as base64 data URLs (single file). */
export function facesToDataUrlCss(faces: FontFace[]): string {
  return faces.map((f) => faceCss(f, `url(data:font/woff2;base64,${toBase64(f.bytes)}) format('woff2')`)).join('\n');
}

/** @font-face rules pointing at files written under `dir` (e.g. for a ZIP). */
export function facesToFileCss(faces: FontFace[], dir = 'fonts'): string {
  return faces.map((f) => faceCss(f, `url('${dir}/${f.filename}') format('woff2')`)).join('\n');
}

/** Remove any existing @font-face blocks from a collected CSS string. */
export function stripFontFaces(css: string): string {
  return css.replace(/@font-face\s*\{[^}]*\}/g, '');
}
