import type { ResumeData } from '../../core/models/types';

// ---------------------------------------------------------------------------
// "Publish as standalone HTML": render the resume to a single, fully offline
// HTML file the user can host anywhere, email, or open directly in a browser.
// No link, no server, no account — the whole document plus its styles live in
// one file. The resume is rendered read-only (same markup as the live preview)
// and every app stylesheet is inlined so it looks identical offline.
// ---------------------------------------------------------------------------

/** Collect all same-origin CSS so the exported file needs no external files. */
function collectCss(): string {
  let out = '';
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      for (let i = 0; i < rules.length; i++) out += rules[i].cssText + '\n';
    } catch {
      // Cross-origin stylesheet (e.g. a CDN font) — its rules can't be read;
      // skip it. App styles are same-origin and come through fine.
    }
  }
  return out;
}

function esc(s: string): string {
  return (s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Render a resume to a complete, self-contained HTML document string. */
export async function resumeToStandaloneHtml(data: ResumeData, title: string): Promise<string> {
  const [{ renderToStaticMarkup }, React, { ResumePreview }] = await Promise.all([
    import('react-dom/server'),
    import('react'),
    import('../../features/resume-studio/ResumePreview'),
  ]);

  // Read-only render (editing off, no commit) — identical markup to the preview.
  const paper = renderToStaticMarkup(React.createElement(ResumePreview, { data }));
  const css = collectCss();

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} — Resume</title>
<meta name="generator" content="Career Studio">
<style>
${css}
/* --- Standalone wrapper (keeps the page centred; print stays clean) --- */
html, body { margin: 0; }
body { background: #e9edf3; padding: 24px; display: flex; justify-content: center;
       font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
.paper { margin: 0 auto; }
@media print { body { background: #fff; padding: 0; display: block; } .paper { box-shadow: none; } }
</style>
</head>
<body>
${paper}
</body>
</html>
`;
}
