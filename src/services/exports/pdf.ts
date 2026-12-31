import type { ResumeData, CoverLetterData, FontKey } from '../../core/models/types';
import { SECTION_TITLES, isBuiltIn } from '../../features/resume-studio/sections';
import { parseInline, hrefOf } from '../../core/richtext/inline';
import { FONTS } from '../../features/resume-studio/fonts';

// ---------------------------------------------------------------------------
// Direct vector PDF — a true, text-selectable, searchable, ATS-parseable PDF
// drawn with pdf-lib (loaded on demand). Unlike the browser-print path, the
// output is a single deterministic file, identical across browsers and fully
// offline. Layout is single-column (the most reliable shape for résumé parsers)
// and uses the standard PDF fonts chosen by the résumé's font *category*, so it
// adds zero bundle weight and needs no font files. For pixel-exact template
// design, or for non-Latin scripts (e.g. Hindi), the Print / Save as PDF path
// is the right tool — those scripts are reported back via `droppedNonLatin`.
// ---------------------------------------------------------------------------

type PdfFamily = 'Helvetica' | 'Times' | 'Courier';

/** Map a UI font to the standard-PDF family of the same visual category. */
function pdfFamily(key: FontKey): PdfFamily {
  const cat = FONTS.find((f) => f.key === key)?.cat ?? 'Sans-serif';
  if (cat === 'Serif' || cat === 'Display') return 'Times';
  if (cat === 'Mono') return 'Courier';
  return 'Helvetica';
}

// WinAnsi (the standard-font encoding) covers Latin-1 plus the usual
// typographic punctuation. Anything else (Devanagari, CJK, …) is dropped and
// flagged so the caller can point the user at the Print path.
const WINANSI = /[\u0020-\u007E\u00A0-\u00FF\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178]/;

function dateSpan(start: string, end: string, current?: boolean): string {
  const e = current ? 'Present' : end;
  return [start, e].filter(Boolean).join(' \u2013 ');
}

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [0.12, 0.14, 0.18];
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export interface PdfResult {
  bytes: Uint8Array;
  /** True when non-Latin characters had to be dropped (standard fonts only). */
  droppedNonLatin: boolean;
}

export async function resumeToPdf(data: ResumeData): Promise<PdfResult> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const c = data.content;
  const d = data.design;

  const doc = await PDFDocument.create();
  doc.setTitle(c.fullName ? `${c.fullName} — Résumé` : 'Résumé');
  doc.setCreator('Career Studio by Dhurta');
  doc.setProducer('Career Studio by Dhurta');

  // --- Fonts: the four styles of the chosen standard family -----------------
  const fam = pdfFamily(d.fontFamily);
  const names: Record<PdfFamily, [keyof typeof StandardFonts, keyof typeof StandardFonts, keyof typeof StandardFonts, keyof typeof StandardFonts]> = {
    Helvetica: ['Helvetica', 'HelveticaBold', 'HelveticaOblique', 'HelveticaBoldOblique'],
    Times: ['TimesRoman', 'TimesRomanBold', 'TimesRomanItalic', 'TimesRomanBoldItalic'],
    Courier: ['Courier', 'CourierBold', 'CourierOblique', 'CourierBoldOblique'],
  };
  const [reg, bold, ital, boldItal] = await Promise.all(names[fam].map((n) => doc.embedFont(StandardFonts[n])));
  const pick = (b: boolean, i: boolean) => (b && i ? boldItal : b ? bold : i ? ital : reg);

  // --- Page geometry --------------------------------------------------------
  const [W, H] = d.pageSize === 'letter' ? [612, 792] : [595.28, 841.89];
  const margin = 50;
  const contentW = W - margin * 2;
  const scale = Math.min(1.15, Math.max(0.85, d.fontScale || 1));
  const body = 10 * scale;
  const small = 8.6 * scale;
  const lineGap = 1.34;

  const accent = rgb(...hexToRgb(d.headingColor || d.accent));
  const nameCol = rgb(...hexToRgb(d.nameColor || d.textColor || '#14181f'));
  const textCol = rgb(...hexToRgb(d.textColor || '#262b33'));
  const faint = rgb(0.42, 0.45, 0.5);
  const linkCol = accent;

  let dropped = false;
  const san = (s: string): string => {
    let out = '';
    for (const ch of (s ?? '').normalize('NFC')) {
      if (ch === '\t') { out += ' '; continue; }
      if (WINANSI.test(ch)) out += ch;
      else dropped = true;
    }
    return out;
  };

  // --- Layout state ---------------------------------------------------------
  let page = doc.addPage([W, H]);
  let y = H - margin;
  const newPage = () => { page = doc.addPage([W, H]); y = H - margin; };
  const ensure = (h: number) => { if (y - h < margin) newPage(); };

  type Seg = { text: string; font: typeof reg; color: ReturnType<typeof rgb> };

  // Greedy word-wrap across styled runs → array of visual lines.
  function wrap(runs: Seg[], maxW: number, size: number): Seg[][] {
    const lines: Seg[][] = [];
    let cur: Seg[] = [];
    let curW = 0;
    const push = () => { if (cur.length) { lines.push(cur); cur = []; curW = 0; } };
    for (const run of runs) {
      for (const part of run.text.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) {
          if (cur.length) { const sw = run.font.widthOfTextAtSize(' ', size); cur.push({ ...run, text: ' ' }); curW += sw; }
          continue;
        }
        const w = run.font.widthOfTextAtSize(part, size);
        if (curW + w > maxW && cur.length) push();
        if (w > maxW) {
          let chunk = '';
          for (const chr of part) {
            if (run.font.widthOfTextAtSize(chunk + chr, size) > maxW && chunk) {
              cur.push({ ...run, text: chunk }); push(); chunk = chr;
            } else chunk += chr;
          }
          if (chunk) { cur.push({ ...run, text: chunk }); curW += run.font.widthOfTextAtSize(chunk, size); }
        } else {
          cur.push({ ...run, text: part }); curW += w;
        }
      }
    }
    push();
    return lines;
  }

  // Draw styled runs with wrapping. Returns the baseline of the FIRST line
  // (used to right-align a date on an entry's opening line).
  function para(runs: Seg[], opts: { size?: number; indent?: number; maxW?: number; after?: number } = {}): number {
    const size = opts.size ?? body;
    const indent = opts.indent ?? 0;
    const maxW = (opts.maxW ?? contentW) - indent;
    const lh = size * lineGap;
    const lines = wrap(runs, maxW, size);
    let firstBaseline = y;
    lines.forEach((ln, idx) => {
      ensure(lh);
      y -= lh;
      const baseline = y + lh - size * 1.02;
      if (idx === 0) firstBaseline = baseline;
      let cx = margin + indent;
      for (const seg of ln) {
        if (seg.text) page.drawText(seg.text, { x: cx, y: baseline, size, font: seg.font, color: seg.color });
        cx += seg.font.widthOfTextAtSize(seg.text, size);
      }
    });
    if (opts.after) y -= opts.after;
    return firstBaseline;
  }

  // Convert inline markup (**bold**, *italic*, [text](url)) to styled segments.
  const runsOf = (text: string, base = textCol): Seg[] =>
    parseInline(text).map((t): Seg => {
      if (t.type === 'link') return { text: san(t.text), font: reg, color: linkCol };
      return { text: san(t.text), font: pick(t.type === 'bold', t.type === 'italic'), color: base };
    });

  const gap = (h: number) => { y -= h; };

  function heading(title: string) {
    gap(9);
    ensure(body * 1.5);
    y -= body * 1.18;
    const t = san(title.toUpperCase());
    page.drawText(t, { x: margin, y: y + 1, size: body * 1.02, font: bold, color: accent });
    const ruleY = y - 3.5;
    page.drawLine({ start: { x: margin, y: ruleY }, end: { x: margin + contentW, y: ruleY }, thickness: 0.8, color: accent, opacity: 0.55 });
    y = ruleY - 5;
  }

  // Entry opening line: bold left text + regular suffix, date right-aligned.
  function entryLine(left: Seg[], date: string) {
    const dw = date ? ital.widthOfTextAtSize(date, small) : 0;
    const reserve = date ? dw + 14 : 0;
    const base = para(left, { maxW: contentW - reserve });
    if (date) page.drawText(date, { x: margin + contentW - dw, y: base, size: small, font: ital, color: faint });
  }

  // === Header ===============================================================
  {
    const nameSize = 21 * scale * (d.nameScale || 1);
    ensure(nameSize * 1.3);
    y -= nameSize * 1.02;
    page.drawText(san(c.fullName || 'Your Name'), { x: margin, y, size: nameSize, font: bold, color: nameCol });
    y -= nameSize * 0.34;
    if (c.title) para([{ text: san(c.title), font: reg, color: accent }], { size: body * 1.14, after: 2 });
    const contact = [c.email, c.phone, c.location, c.website].filter(Boolean).map(san).join('   \u2022   ');
    if (contact) para([{ text: contact, font: reg, color: faint }], { size: small });
    const links = c.links.filter((l) => l.url);
    if (links.length) {
      const segs: Seg[] = [];
      links.forEach((l, i) => {
        if (i) segs.push({ text: '   \u2022   ', font: reg, color: faint });
        segs.push({ text: san(`${l.label || 'Link'}: ${hrefOf(l.url)}`), font: reg, color: linkCol });
      });
      para(segs, { size: small });
    }
  }

  // === Sections =============================================================
  const bullet = (text: string) => {
    para([{ text: '\u2022', font: reg, color: accent }, { text: '  ', font: reg, color: textCol }, ...runsOf(text)], { indent: 12 });
  };

  const section = (key: string) => {
    switch (key) {
      case 'summary':
        if (!c.summary.trim()) return;
        heading(SECTION_TITLES.summary);
        para(runsOf(c.summary.trim()), { after: 1 });
        break;
      case 'experience':
        if (!c.experience.length) return;
        heading(SECTION_TITLES.experience);
        for (const e of c.experience) {
          gap(3);
          entryLine([{ text: san(e.role), font: bold, color: textCol }, { text: san(e.company ? `  \u2014  ${e.company}` : ''), font: reg, color: textCol }], dateSpan(san(e.start), san(e.end), e.current));
          if (e.location) para([{ text: san(e.location), font: ital, color: faint }], { size: small });
          for (const b of e.bullets.filter((x) => x.trim())) bullet(b.trim());
        }
        break;
      case 'education':
        if (!c.education.length) return;
        heading(SECTION_TITLES.education);
        for (const e of c.education) {
          gap(3);
          entryLine([{ text: san(e.degree), font: bold, color: textCol }, { text: san(e.institution ? `  \u2014  ${e.institution}` : ''), font: reg, color: textCol }], dateSpan(san(e.start), san(e.end)));
          if (e.details.trim()) para(runsOf(e.details.trim()), { size: small });
        }
        break;
      case 'skills':
        if (!c.skills.length) return;
        heading(SECTION_TITLES.skills);
        for (const g of c.skills) para([{ text: san(`${g.name}: `), font: bold, color: textCol }, { text: san(g.skills.join(', ')), font: reg, color: textCol }], { after: 1 });
        break;
      case 'projects':
        if (!c.projects.length) return;
        heading(SECTION_TITLES.projects);
        for (const p of c.projects) {
          gap(3);
          entryLine([{ text: san(p.name), font: bold, color: textCol }, { text: san(p.link ? `  (${hrefOf(p.link)})` : ''), font: reg, color: linkCol }], '');
          if (p.description.trim()) para(runsOf(p.description.trim()), { size: small });
          if (p.tech.length) para([{ text: san(p.tech.join('  \u00b7  ')), font: ital, color: faint }], { size: small });
        }
        break;
      case 'certifications':
        if (!c.certifications.length) return;
        heading(SECTION_TITLES.certifications);
        for (const ct of c.certifications) entryLine([{ text: san(ct.name), font: bold, color: textCol }, { text: san(ct.issuer ? `  \u2014  ${ct.issuer}` : ''), font: reg, color: textCol }], san(ct.date));
        break;
      default: {
        if (isBuiltIn(key)) return;
        const cs = c.customSections.find((s) => s.id === key);
        if (!cs || !cs.items.length) return;
        heading(cs.title);
        for (const it of cs.items) {
          gap(3);
          entryLine([{ text: san(it.heading), font: bold, color: textCol }, { text: san(it.subheading ? `  \u2014  ${it.subheading}` : ''), font: reg, color: textCol }], san(it.date));
          for (const b of it.bullets.filter((x) => x.trim())) bullet(b.trim());
        }
      }
    }
  };

  for (const key of data.sectionOrder.filter((k) => !data.hiddenSections.includes(k))) section(key);

  const bytes = await doc.save();
  return { bytes, droppedNonLatin: dropped };
}

// ---------------------------------------------------------------------------
// Cover-letter vector PDF — same engine, a simple business-letter layout.
// ---------------------------------------------------------------------------
export async function coverLetterToPdf(data: CoverLetterData): Promise<PdfResult> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const d = data.design;
  const doc = await PDFDocument.create();
  doc.setTitle(data.subject ? `Cover letter — ${data.subject}` : 'Cover letter');
  doc.setCreator('Career Studio by Dhurta');

  const fam = pdfFamily(d.fontFamily);
  const map: Record<PdfFamily, [keyof typeof StandardFonts, keyof typeof StandardFonts]> = {
    Helvetica: ['Helvetica', 'HelveticaBold'],
    Times: ['TimesRoman', 'TimesRomanBold'],
    Courier: ['Courier', 'CourierBold'],
  };
  const [reg, bold] = await Promise.all(map[fam].map((n) => doc.embedFont(StandardFonts[n])));

  const [W, H] = d.pageSize === 'letter' ? [612, 792] : [595.28, 841.89];
  const margin = 58;
  const contentW = W - margin * 2;
  const scale = Math.min(1.15, Math.max(0.85, d.fontScale || 1));
  const body = 10.5 * scale;
  const lh = body * Math.min(1.9, Math.max(1.2, d.lineHeight || 1.5));
  const accent = rgb(...hexToRgb(d.accent));
  const textCol = rgb(0.14, 0.16, 0.2);
  const faint = rgb(0.42, 0.45, 0.5);

  let dropped = false;
  const san = (s: string): string => {
    let out = '';
    for (const ch of (s ?? '').normalize('NFC')) {
      if (ch === '\t') { out += ' '; continue; }
      if (WINANSI.test(ch)) out += ch; else dropped = true;
    }
    return out;
  };

  let page = doc.addPage([W, H]);
  let y = H - margin;
  const ensure = (h: number) => { if (y - h < margin) { page = doc.addPage([W, H]); y = H - margin; } };

  function line(text: string, opts: { size?: number; font?: typeof reg; color?: ReturnType<typeof rgb>; gap?: number } = {}) {
    const size = opts.size ?? body;
    const font = opts.font ?? reg;
    const color = opts.color ?? textCol;
    const words = san(text).split(/\s+/).filter(Boolean);
    let cur = '';
    const flush = () => {
      ensure(lh); y -= lh;
      page.drawText(cur, { x: margin, y: y + lh - size * 1.02, size, font, color });
      cur = '';
    };
    if (words.length === 0) { ensure(lh); y -= lh; return; }
    for (const w of words) {
      const trial = cur ? `${cur} ${w}` : w;
      if (font.widthOfTextAtSize(trial, size) > contentW && cur) { flush(); cur = w; } else cur = trial;
    }
    if (cur) flush();
    if (opts.gap) y -= opts.gap;
  }
  const blank = (h = lh * 0.6) => { y -= h; };

  // Sender
  const s = data.sender;
  if (s.name) line(s.name, { font: bold, size: body * 1.25, color: textCol, gap: 1 });
  if (s.title) line(s.title, { color: accent });
  const contact = [s.email, s.phone, s.location, s.website].filter(Boolean).join('  •  ');
  if (contact) line(contact, { size: body * 0.92, color: faint });
  blank();

  if (data.date) { line(data.date, { size: body * 0.95, color: faint }); blank(); }

  // Recipient
  const r = data.recipient;
  for (const t of [r.name, r.title, r.company, r.address].filter(Boolean)) line(t);
  if (r.name || r.title || r.company || r.address) blank();

  if (data.subject) { line(`Re: ${data.subject}`, { font: bold }); blank(lh * 0.4); }
  if (data.salutation) { line(data.salutation); blank(lh * 0.3); }

  for (const para of data.body) {
    if (para.trim()) { line(para.trim()); blank(lh * 0.5); }
    else blank(lh * 0.4);
  }

  blank(lh * 0.3);
  if (data.closing) line(data.closing);
  if (data.signature) { blank(lh * 0.6); line(data.signature, { font: bold }); }

  const bytes = await doc.save();
  return { bytes, droppedNonLatin: dropped };
}
