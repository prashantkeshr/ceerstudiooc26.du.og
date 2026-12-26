// Lightweight inline rich-text for resume/letter free-text fields.
//
// Rather than store HTML (unsafe, hard to export, ATS-hostile), we keep a tiny
// Markdown-ish markup INSIDE the existing plain-string fields:
//   **bold**   *italic* or _italic_   [label](url)
// Plain text is always the substrate, so exports and ATS parsing degrade
// gracefully. Nesting is intentionally not supported (kept simple + robust).

export type InlineToken =
  | { type: 'text'; text: string }
  | { type: 'bold'; text: string }
  | { type: 'italic'; text: string }
  | { type: 'link'; text: string; url: string };

const LINK_RE = /\[([^\]]+)\]\(([^)\s]+)\)/;
const BOLD_RE = /\*\*([^*]+?)\*\*/;
const ITALIC_STAR_RE = /\*([^*\n]+?)\*/;
const ITALIC_US_RE = /_([^_\n]+?)_/;

/** Parse a string into inline tokens. Links take priority, then bold, then italic. */
export function parseInline(input: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let s = input ?? '';
  while (s.length) {
    let best: { idx: number; len: number; tok: InlineToken } | null = null;
    const consider = (idx: number, len: number, tok: InlineToken) => {
      if (idx >= 0 && (!best || idx < best.idx)) best = { idx, len, tok };
    };
    let m = LINK_RE.exec(s);
    if (m) consider(m.index, m[0].length, { type: 'link', text: m[1], url: m[2] });
    m = BOLD_RE.exec(s);
    if (m) consider(m.index, m[0].length, { type: 'bold', text: m[1] });
    m = ITALIC_STAR_RE.exec(s);
    if (m) consider(m.index, m[0].length, { type: 'italic', text: m[1] });
    m = ITALIC_US_RE.exec(s);
    if (m) consider(m.index, m[0].length, { type: 'italic', text: m[1] });

    if (!best) { tokens.push({ type: 'text', text: s }); break; }
    const b: { idx: number; len: number; tok: InlineToken } = best;
    if (b.idx > 0) tokens.push({ type: 'text', text: s.slice(0, b.idx) });
    tokens.push(b.tok);
    s = s.slice(b.idx + b.len);
  }
  // Merge adjacent text tokens (cleaner output).
  const out: InlineToken[] = [];
  for (const t of tokens) {
    const prev = out[out.length - 1];
    if (t.type === 'text' && prev && prev.type === 'text') prev.text += t.text;
    else out.push(t);
  }
  return out;
}

/** True if the string contains any inline markup worth parsing. */
export function hasInlineMarkup(s: string): boolean {
  return !!s && (LINK_RE.test(s) || BOLD_RE.test(s) || ITALIC_STAR_RE.test(s) || ITALIC_US_RE.test(s));
}

/** Strip all markup to plain text. With `urls`, links render as "label (url)". */
export function toPlainText(input: string, opts: { urls?: boolean } = {}): string {
  return parseInline(input)
    .map((t) => (t.type === 'link' ? (opts.urls ? `${t.text} (${t.url})` : t.text) : t.text))
    .join('');
}

/** Normalise a possibly-bare URL to an href. */
export function hrefOf(url: string): string {
  const u = url.trim();
  if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
  return `https://${u}`;
}
