import type { ResumeData } from '../models/types';

// Self-contained share links. The ENTIRE resume is encoded into the URL
// fragment — nothing is uploaded, there is no server, no account, no tracking.
// Anyone with the link reconstructs the resume locally in their browser.

export interface SharedResume {
  v: 1;
  title: string;
  templateId: ResumeData['templateId'];
  design: ResumeData['design'];
  content: ResumeData['content'];
  sectionOrder: string[];
  hiddenSections: string[];
}

/** Strip a resume down to what a read-only viewer needs (drops history, ids, timestamps). */
export function toShared(data: ResumeData, title: string): SharedResume {
  return {
    v: 1,
    title,
    templateId: data.templateId,
    design: data.design,
    content: data.content,
    sectionOrder: data.sectionOrder,
    hiddenSections: data.hiddenSections,
  };
}

// --- base64url <-> bytes ---------------------------------------------------
function bytesToB64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64UrlToBytes(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// --- gzip via CompressionStream (with graceful fallback) -------------------
async function gzip(data: Uint8Array): Promise<Uint8Array> {
  const cs = new CompressionStream('gzip');
  const w = cs.writable.getWriter();
  void w.write(data as unknown as BufferSource); void w.close();
  return new Uint8Array(await new Response(cs.readable).arrayBuffer());
}
async function gunzip(data: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream('gzip');
  const w = ds.writable.getWriter();
  void w.write(data as unknown as BufferSource); void w.close();
  return new Uint8Array(await new Response(ds.readable).arrayBuffer());
}

/** Encode a shared resume into a compact, URL-safe token (prefix 'g'=gzip, 'r'=raw). */
export async function encodeShared(shared: SharedResume): Promise<string> {
  const json = JSON.stringify(shared);
  const bytes = new TextEncoder().encode(json);
  if (typeof CompressionStream !== 'undefined') {
    try { return 'g' + bytesToB64Url(await gzip(bytes)); } catch { /* fall through */ }
  }
  return 'r' + bytesToB64Url(bytes);
}

/** Decode a token back into a shared resume, or null if it is malformed. */
export async function decodeShared(token: string): Promise<SharedResume | null> {
  try {
    const mode = token[0];
    const body = token.slice(1);
    const bytes = b64UrlToBytes(body);
    let jsonBytes: Uint8Array;
    if (mode === 'g') jsonBytes = await gunzip(bytes);
    else if (mode === 'r') jsonBytes = bytes;
    else return null;
    const obj = JSON.parse(new TextDecoder().decode(jsonBytes));
    if (!obj || obj.v !== 1 || !obj.content) return null;
    return obj as SharedResume;
  } catch {
    return null;
  }
}

/** Build the full shareable URL for the current page origin. */
export function shareUrl(token: string): string {
  const base = `${location.origin}${location.pathname}`;
  return `${base}#/view?r=${token}`;
}
