import { tellDiya } from '../../connect/diya';
import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { uid } from '../../core/models/factory';

// ---------------------------------------------------------------------------
// PDF Studio engine. pdf.js renders page thumbnails; pdf-lib performs the real
// page operations and writes the output file. All local — nothing is uploaded.
// The editing model is non-destructive: a list of page references pointing at
// one or more loaded source documents, each with an added rotation. The source
// files are never mutated; export builds a fresh document.
// ---------------------------------------------------------------------------

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export interface PdfSource {
  id: string;
  name: string;
  bytes: Uint8Array; // kept for pdf-lib; never handed (unsliced) to pdf.js
  doc: PDFDocumentProxy;
  pageCount: number;
}

export interface PageRef {
  id: string;
  srcId: string;
  index: number; // 0-based page index within the source
  rotation: number; // added rotation in degrees (0/90/180/270)
}

export type AnnotationType = 'text' | 'highlight' | 'box';

/** Overlay annotation, stored in normalised [0,1] coords from the page top-left. */
export interface Annotation {
  id: string;
  type: AnnotationType;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string; // hex, e.g. #dc2626
  text?: string;
  fontSize?: number; // px at display scale
}

function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return { r: 0, g: 0, b: 0 };
  const n = parseInt(m[1], 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}

/** Output options applied at export time (page numbers, watermark, metadata). */
export interface ExportOptions {
  pageNumbers?: { position: 'bottom-center' | 'bottom-right' | 'bottom-left'; withTotal: boolean; color?: string };
  watermark?: { text: string; opacity?: number; color?: string };
  metadata?: { title?: string; author?: string; subject?: string };
}

export class PdfError extends Error {}

/** Load a File into a source document (pdf.js proxy + bytes for pdf-lib). */
export async function loadSource(file: File): Promise<{ source: PdfSource; pages: PageRef[] }> {
  if (!/\.pdf$/i.test(file.name)) throw new PdfError('Please choose a .pdf file.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  let doc: PDFDocumentProxy;
  try {
    // pdf.js may detach the buffer it is given, so hand it a copy.
    doc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
  } catch (e) {
    const msg = String((e as Error)?.message ?? '');
    if (/password/i.test(msg)) throw new PdfError('This PDF is password-protected. Remove the password and try again.');
    throw new PdfError('Could not open this PDF. It may be corrupted or an unsupported format.');
  }
  const source: PdfSource = { id: uid('src'), name: file.name, bytes, doc, pageCount: doc.numPages };
  const pages: PageRef[] = Array.from({ length: doc.numPages }, (_, i) => ({ id: uid('pg'), srcId: source.id, index: i, rotation: 0 }));
  return { source, pages };
}

/** Render a page thumbnail to a PNG data URL at the given target width. */
export async function renderThumb(source: PdfSource, ref: PageRef, width = 150): Promise<string> {
  const page = await source.doc.getPage(ref.index + 1);
  const base = page.getViewport({ scale: 1, rotation: (page.rotate + ref.rotation) % 360 });
  const scale = width / base.width;
  const viewport = page.getViewport({ scale, rotation: (page.rotate + ref.rotation) % 360 });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const ctx = canvas.getContext('2d')!;
  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
  return canvas.toDataURL('image/png');
}

/**
 * Build a new PDF (bytes) from the given page refs, applying rotations and
 * (optionally) overlay annotations. Annotation coordinates are drawn correctly
 * on upright pages; on rotated pages they are placed in the page's own
 * coordinate space and rotate along with it.
 */
export async function buildPdf(
  sources: Map<string, PdfSource>,
  pages: PageRef[],
  annotations?: Map<string, Annotation[]>,
  options?: ExportOptions,
): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, degrees, rgb } = await import('pdf-lib');
  const out = await PDFDocument.create();
  const wantFont = !!(options?.pageNumbers || options?.watermark);
  const font = wantFont ? await out.embedFont(StandardFonts.Helvetica) : null;
  const libDocs = new Map<string, Awaited<ReturnType<typeof PDFDocument.load>>>();
  for (const srcId of new Set(pages.map((p) => p.srcId))) {
    const src = sources.get(srcId);
    if (!src) continue;
    libDocs.set(srcId, await PDFDocument.load(src.bytes));
  }
  const total = pages.length;
  let n = 0;
  for (const ref of pages) {
    const lib = libDocs.get(ref.srcId);
    if (!lib) continue;
    const [copied] = await out.copyPages(lib, [ref.index]);
    n += 1;

    // Draw annotations before rotation so they share the page coordinate space.
    const anns = annotations?.get(ref.id);
    if (anns && anns.length) {
      const { width: W, height: H } = copied.getSize();
      for (const a of anns) {
        const c = hexToRgb01(a.color);
        const x = a.x * W;
        const yTop = a.y * H;
        const w = a.w * W;
        const h = a.h * H;
        if (a.type === 'highlight') {
          copied.drawRectangle({ x, y: H - yTop - h, width: w, height: h, color: rgb(c.r, c.g, c.b), opacity: 0.35 });
        } else if (a.type === 'box') {
          copied.drawRectangle({ x, y: H - yTop - h, width: w, height: h, borderColor: rgb(c.r, c.g, c.b), borderWidth: 1.5, opacity: 0 });
        } else {
          // fontSize is stored as a fraction of page height so display and
          // export stay consistent regardless of the preview scale.
          const fs = (a.fontSize ?? 0.025) * H;
          copied.drawText(a.text ?? '', { x, y: H - yTop - fs, size: fs, color: rgb(c.r, c.g, c.b) });
        }
      }
    }

    // Watermark — a large, faint diagonal stamp across the page centre.
    if (options?.watermark?.text && font) {
      const { width: W, height: H } = copied.getSize();
      const c = hexToRgb01(options.watermark.color ?? '#94a3b8');
      const size = Math.min(W, H) * 0.14;
      const txt = options.watermark.text;
      const tw = font.widthOfTextAtSize(txt, size);
      copied.drawText(txt, {
        x: W / 2 - (tw / 2) * Math.cos(Math.PI / 4),
        y: H / 2 - (tw / 2) * Math.sin(Math.PI / 4),
        size, font, color: rgb(c.r, c.g, c.b),
        rotate: degrees(45), opacity: options.watermark.opacity ?? 0.18,
      });
    }

    // Page number — drawn in the page's upright coordinate space.
    if (options?.pageNumbers && font) {
      const { width: W } = copied.getSize();
      const c = hexToRgb01(options.pageNumbers.color ?? '#475569');
      const label = options.pageNumbers.withTotal ? `${n} / ${total}` : `${n}`;
      const size = 9;
      const tw = font.widthOfTextAtSize(label, size);
      const pos = options.pageNumbers.position;
      const x = pos === 'bottom-left' ? 36 : pos === 'bottom-right' ? W - 36 - tw : W / 2 - tw / 2;
      copied.drawText(label, { x, y: 24, size, font, color: rgb(c.r, c.g, c.b) });
    }

    if (ref.rotation % 360 !== 0) {
      const current = copied.getRotation().angle;
      copied.setRotation(degrees((current + ref.rotation) % 360));
    }
    out.addPage(copied);
  }

  const meta = options?.metadata;
  if (meta) {
    if (meta.title) out.setTitle(meta.title);
    if (meta.author) out.setAuthor(meta.author);
    if (meta.subject) out.setSubject(meta.subject);
    out.setProducer('Career Studio');
  }
  return out.save();
}

// ---------------------------------------------------------------------------
// Image ⇄ PDF and page export tools (Suite-style), all local.
// ---------------------------------------------------------------------------

/** Rasterise any image File to PNG bytes (handles webp/gif/bmp via canvas). */
async function imageFileToPngBytes(file: File): Promise<Uint8Array> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new PdfError(`Could not read image: ${file.name}`));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext('2d')!.drawImage(img, 0, 0);
    const dataUrl = canvas.toDataURL('image/png');
    const b64 = dataUrl.split(',')[1];
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Build a new PDF with one page per image, each page sized to its image. */
export async function imagesToPdf(files: File[]): Promise<Uint8Array> {
  const { PDFDocument } = await import('pdf-lib');
  const out = await PDFDocument.create();
  for (const f of files) {
    const isPng = /image\/png/.test(f.type) || /\.png$/i.test(f.name);
    const isJpg = /image\/jpe?g/.test(f.type) || /\.jpe?g$/i.test(f.name);
    let img;
    if (isJpg) img = await out.embedJpg(new Uint8Array(await f.arrayBuffer()));
    else if (isPng) img = await out.embedPng(new Uint8Array(await f.arrayBuffer()));
    else img = await out.embedPng(await imageFileToPngBytes(f)); // webp/gif/bmp → png
    const page = out.addPage([img.width, img.height]);
    page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
  }
  if (out.getPageCount() === 0) throw new PdfError('No images to convert.');
  return out.save();
}

/** Export the given pages as a ZIP of PNG images at the chosen pixel width. */
export async function exportPagesAsImagesZip(
  sources: Map<string, PdfSource>,
  pages: PageRef[],
  docName: string,
  width = 1654, // ~A4 @ 200 dpi
): Promise<Blob> {
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  let i = 0;
  for (const p of pages) {
    const src = sources.get(p.srcId);
    if (!src) continue;
    const url = await renderThumb(src, p, width);
    zip.file(`${docName}-p${String(++i).padStart(3, '0')}.png`, url.split(',')[1], { base64: true });
  }
  if (i === 0) throw new PdfError('No pages to export.');
  return zip.generateAsync({ type: 'blob' });
}

/** Download an arbitrary Blob (zip, image) with a filename. */
export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadBytes(filename: string, bytes: Uint8Array): void {
  const copy = bytes.slice();
  const blob = new Blob([copy], { type: 'application/pdf' });
  tellDiya(blob, filename);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
