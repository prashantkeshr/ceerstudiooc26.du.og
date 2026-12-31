import { buildDocFromBlocks, type ExtractedDoc, type ImportBlock } from './docxImport';
import { getPdfjs, type PdfExtractResult } from './pdfImport';

// ---------------------------------------------------------------------------
// LinkedIn profile PDF importer. LinkedIn's "Save to PDF" export is two-column:
// a narrow left sidebar (Contact, Top Skills, Languages, Certifications) and a
// main column (Summary, Experience, Education). A naïve text extraction merges
// the columns row-by-row and scrambles everything, so here we split by the x
// position of each glyph, read the main column then the sidebar, relabel the
// sidebar sections, and hand clean blocks to the shared reconstruction. Fully
// local; the result still goes through the review modal before anything is made.
// ---------------------------------------------------------------------------

const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE = /(\+?\d[\d\s().-]{7,}\d)/;

/** Does this extracted text look like a LinkedIn profile export? */
export function isLikelyLinkedIn(text: string): boolean {
  const t = text.toLowerCase();
  return /linkedin\.com\/in\//.test(t) || (/\bpage\s+1\s+of\b/.test(t) && /\btop skills\b/.test(t));
}

const MAIN_HEADERS: [RegExp, string][] = [
  [/^summary$/i, 'Summary'],
  [/^experience$/i, 'Experience'],
  [/^education$/i, 'Education'],
  [/^(licenses?\s*&?\s*certifications?|certifications?)$/i, 'Certifications'],
  [/^projects$/i, 'Projects'],
  [/^(volunteer(ing| experience)?)$/i, 'Volunteering'],
  [/^publications$/i, 'Publications'],
  [/^honors?\s*-?\s*&?\s*awards?$/i, 'Awards'],
];

function mainHeader(line: string): string | null {
  const t = line.trim();
  for (const [re, label] of MAIN_HEADERS) if (re.test(t)) return label;
  return null;
}

function sideHeader(line: string): string | null {
  const t = line.trim().toLowerCase();
  if (/^contact$/.test(t)) return 'contact';
  if (/^top skills$/.test(t) || /^skills$/.test(t)) return 'skills';
  if (/^languages?$/.test(t)) return 'languages';
  if (/^(licenses?\s*&?\s*certifications?|certifications?)$/.test(t)) return 'certifications';
  if (/^honors?\s*-?\s*&?\s*awards?$/.test(t)) return 'awards';
  return null;
}

/** Build clean import blocks from the separated main and sidebar text lines. */
export function buildLinkedInBlocks(mainLines: string[], sideLines: string[]): { blocks: ImportBlock[]; warnings: string[] } {
  // --- Sidebar → sections keyed by header (lines before the first header are Contact) ---
  const side = new Map<string, string[]>();
  let cur = 'contact';
  for (const raw of sideLines) {
    const t = raw.trim();
    if (!t) continue;
    const h = sideHeader(t);
    if (h) { cur = h; if (!side.has(h)) side.set(h, []); continue; }
    if (!side.has(cur)) side.set(cur, []);
    side.get(cur)!.push(t);
  }
  const contact = side.get('contact') ?? [];
  const email = contact.find((l) => EMAIL.test(l))?.match(EMAIL)?.[0];
  const phone = contact.find((l) => PHONE.test(l) && !EMAIL.test(l))?.match(PHONE)?.[0]?.trim();
  const url = contact.find((l) => /linkedin\.com\/in/i.test(l))?.match(/\S*linkedin\.com\/in\/\S*/i)?.[0];

  const main = mainLines.map((s) => s.trim()).filter(Boolean);
  const firstHeader = main.findIndex((l) => mainHeader(l));
  const top = firstHeader === -1 ? main.slice(0, 2) : main.slice(0, firstHeader);
  const body = firstHeader === -1 ? main.slice(2) : main.slice(firstHeader);

  const blocks: ImportBlock[] = [];
  if (top[0]) blocks.push({ kind: 'para', text: top[0] });        // name
  if (top[1]) blocks.push({ kind: 'para', text: top[1] });        // headline
  const contactBits = [email, phone, url].filter(Boolean) as string[];
  if (contactBits.length) blocks.push({ kind: 'para', text: contactBits.join('  |  ') });

  for (const l of body) {
    const h = mainHeader(l);
    if (h) blocks.push({ kind: 'heading', text: h });
    else if (/^[•\-*·◦]/.test(l)) blocks.push({ kind: 'bullet', text: l.replace(/^[•\-*·◦]\s*/, '') });
    else blocks.push({ kind: 'para', text: l });
  }

  const skills = side.get('skills') ?? [];
  if (skills.length) { blocks.push({ kind: 'heading', text: 'Skills' }); blocks.push({ kind: 'para', text: skills.join(', ') }); }
  const certs = side.get('certifications') ?? [];
  if (certs.length && !body.some((l) => mainHeader(l) === 'Certifications')) {
    blocks.push({ kind: 'heading', text: 'Certifications' });
    for (const l of certs) blocks.push({ kind: 'bullet', text: l });
  }
  const langs = side.get('languages') ?? [];
  if (langs.length) { blocks.push({ kind: 'heading', text: 'Languages' }); blocks.push({ kind: 'para', text: langs.join(', ') }); }

  const warnings = ['Imported from a LinkedIn PDF export. The two columns were separated and sections relabeled — please review names, dates, employers and bullets before creating the resume.'];
  return { blocks, warnings };
}

/** Extract a LinkedIn profile PDF with column separation. */
export async function extractLinkedInPdf(file: File): Promise<PdfExtractResult> {
  const pdfjs = await getPdfjs();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data: bytes }).promise;

  const mainLines: string[] = [];
  const sideLines: string[] = [];
  let totalChars = 0;

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const vp = page.getViewport({ scale: 1 });
    const sideMax = vp.width * 0.30;
    const topBand = vp.height * 0.86; // the very top (name/headline) is never sidebar
    const content = await page.getTextContent();

    const mainRows = new Map<number, { x: number; str: string }[]>();
    const sideRows = new Map<number, { x: number; str: string }[]>();
    for (const raw of content.items as { str?: string; transform?: number[] }[]) {
      const str = raw.str;
      if (!str || !str.trim() || !raw.transform) continue;
      const y = Math.round(raw.transform[5]);
      const x = raw.transform[4];
      const isSide = x < sideMax && y < topBand;
      const rows = isSide ? sideRows : mainRows;
      let bucket = y;
      for (const k of rows.keys()) { if (Math.abs(k - y) <= 2) { bucket = k; break; } }
      if (!rows.has(bucket)) rows.set(bucket, []);
      rows.get(bucket)!.push({ x, str });
      totalChars += str.length;
    }
    const flush = (rows: Map<number, { x: number; str: string }[]>, out: string[]) => {
      for (const [, items] of [...rows.entries()].sort((a, b) => b[0] - a[0])) {
        items.sort((a, b) => a.x - b.x);
        const text = items.map((i) => i.str).join(' ').replace(/\s+/g, ' ').trim();
        if (text) out.push(text);
      }
    };
    flush(mainRows, mainLines);
    flush(sideRows, sideLines);
  }

  const scanned = totalChars < 40 * doc.numPages;
  const { blocks, warnings } = buildLinkedInBlocks(mainLines, sideLines);
  if (scanned) warnings.unshift('This PDF has little selectable text; the import may be incomplete.');
  const extracted = buildDocFromBlocks(blocks, warnings) as ExtractedDoc;
  return { ...extracted, scanned };
}
