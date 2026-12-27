// Client-side QR code for a share link. Uses qrcode-generator, which runs
// entirely in the browser — nothing is uploaded, no network, no tracking.
// The whole-resume-in-URL design makes links long, so a link is only ever
// turned into a QR when it fits inside QR version 40 at error-correction L;
// otherwise this returns null and the UI explains why.

export interface QrResult {
  /** A crisp, scalable SVG string (one <path> for all dark modules). */
  svg: string;
  /** QR module count per side (higher = denser = harder to scan). */
  modules: number;
}

/**
 * Encode `text` into an SVG QR code, or return null when it is too long to
 * fit any QR version (e.g. a resume with an embedded photo).
 */
export async function qrSvg(text: string, size = 240): Promise<QrResult | null> {
  const mod = (await import('qrcode-generator')) as unknown as {
    default?: (t: number, e: 'L' | 'M' | 'Q' | 'H') => QrInstance;
  } & ((t: number, e: 'L' | 'M' | 'Q' | 'H') => QrInstance);
  const qrcode = (mod.default ?? mod) as (t: number, e: 'L' | 'M' | 'Q' | 'H') => QrInstance;

  let qr: QrInstance;
  try {
    qr = qrcode(0, 'L'); // version 0 = smallest that fits; L = max data capacity
    qr.addData(text);
    qr.make();
  } catch {
    return null; // exceeds QR version-40 capacity
  }

  const count = qr.getModuleCount();
  const margin = 4; // quiet zone, in modules (QR spec minimum)
  const dim = count + margin * 2;

  let d = '';
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (qr.isDark(r, c)) d += `M${c + margin} ${r + margin}h1v1h-1z`;
    }
  }

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" ` +
    `width="${size}" height="${size}" shape-rendering="crispEdges" ` +
    `role="img" aria-label="QR code for the share link">` +
    `<rect width="${dim}" height="${dim}" fill="#ffffff"/>` +
    `<path d="${d}" fill="#000000"/></svg>`;

  return { svg, modules: count };
}

interface QrInstance {
  addData(data: string): void;
  make(): void;
  getModuleCount(): number;
  isDark(row: number, col: number): boolean;
}
