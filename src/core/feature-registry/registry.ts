// ---------------------------------------------------------------------------
// Central feature registry. The SAME status is displayed everywhere in the UI
// (dashboard cards, menus, tooltips) so the product never claims a capability
// it does not actually have. Honesty is a product requirement, not decoration.
// ---------------------------------------------------------------------------

export type FeatureStatus = 'available' | 'partial' | 'coming-soon' | 'unsupported';

export interface Feature {
  id: string;
  name: string;
  status: FeatureStatus;
  note?: string;
}

export const FEATURES: Feature[] = [
  { id: 'resume-editor', name: 'Resume editor', status: 'available' },
  { id: 'live-preview', name: 'Live resume preview', status: 'available' },
  { id: 'templates', name: 'Resume templates', status: 'available', note: '28 distinct templates, single- and two-column; fully customizable.' },
  { id: 'template-customize', name: 'Template customization', status: 'available', note: 'Fonts, colors, spacing, heading style, section order & visibility.' },
  { id: 'photo-controls', name: 'Profile photo framing', status: 'available', note: 'Show/hide the photo and control its shape, size, ring, and which part shows (reframe via object-position) — all in the Design panel.' },
  { id: 'section-rearrange', name: 'Drag sections on the preview', status: 'available', note: 'A Rearrange mode lets you drag any section directly on the live resume to reorder it — and, in two-column templates, move it between the sidebar and main column.' },
  { id: 'career-packet', name: 'Career packet (.zip)', status: 'available', note: 'Bundle a résumé, cover letter and website into one recruiter-ready .zip with ATS-friendly filenames (PDF/Word/text), built entirely in the browser — nothing uploaded.' },
  { id: 'career-profile', name: 'Career Profile', status: 'available', note: 'Reusable master content for all documents.' },
  { id: 'brand-kit', name: 'Brand Kit (sync across documents)', status: 'available', note: 'Define accent colour + heading/body fonts + page size + photo once; new documents start on-brand and one click syncs every existing resume, cover letter & website. Changes look only, never content.' },
  { id: 'star-bank', name: 'STAR story bank', status: 'available', note: 'Keep reusable Situation·Task·Action·Result interview stories on your profile and turn any into a results-first résumé bullet. Local only.' },
  { id: 'persona-kits', name: 'Persona Kits', status: 'available', note: 'Save your profile content as named personas (Backend, Leadership…) and switch between them. Loading a persona swaps content only — brand, portfolio and other personas stay put.' },
  { id: 'offline-fonts', name: 'Offline bundled fonts', status: 'available', note: 'All document fonts (incl. Noto Sans Devanagari for Hindi) are self-hosted WOFF2 — identical rendering offline, zero external font-CDN calls.' },
  { id: 'website-motion', name: 'Animated website themes', status: 'available', note: 'Subtle (scroll-reveal) or dynamic (animated hero + hover) motion presets for the generated website; progressive-enhancement only and respects prefers-reduced-motion.' },
  { id: 'autosave', name: 'Autosave (IndexedDB)', status: 'available' },
  { id: 'pdf-export', name: 'PDF export (exact design)', status: 'available', note: 'Via the browser print engine (Save as PDF); preview matches output.' },
  { id: 'vector-pdf', name: 'Vector PDF (selectable, ATS-friendly)', status: 'available', note: 'True text-selectable single-column PDF generated in-browser with pdf-lib — deterministic, identical offline, ideal for applicant tracking systems. Latin scripts (standard PDF fonts).' },
  { id: 'txt-export', name: 'Plain-text export', status: 'available' },
  { id: 'json-backup', name: 'Project backup & restore (JSON)', status: 'available' },
  { id: 'quality-checks', name: 'Resume quality checks', status: 'available', note: 'Deterministic, rule-based checks.' },
  { id: 'writing-assist', name: 'Writing assistant', status: 'available', note: 'Rule-based suggestions (action verbs, filler, passive, metrics) — local, no AI.' },
  { id: 'resume-versions', name: 'Resume versions & snapshots', status: 'available', note: 'Duplicate for job-specific copies; save/restore named snapshots; compare a snapshot with the current resume.' },
  { id: 'direct-edit', name: 'Direct click-to-edit on preview', status: 'available', note: 'Toggle “Edit on page” and click any field; edits the same data as the panel.' },
  { id: 'rich-text', name: 'Inline rich text (bold, italic, links)', status: 'available', note: 'ATS-safe lightweight markup in summary, bullets, details & descriptions; flows into PDF, DOCX (real hyperlinks), plain text & website export.' },
  { id: 'job-match', name: 'ATS job match', status: 'available', note: 'Paste a job description; scores key-term coverage and lists missing terms. Local only, nothing sent anywhere — a tailoring guide, not a guarantee.' },
  { id: 'ats-xray', name: 'ATS X-Ray + recruiter heat-check + bullet coach', status: 'available', note: 'On-device, deterministic: parse-safety checks, a 6-second first-impression score, and XYZ bullet-by-bullet coaching (metrics, action verbs). Nothing leaves the browser.' },
  { id: 'page-fit', name: 'Page-fit meter & fit-to-page', status: 'available', note: 'Live estimated page count from the rendered resume; one click scales type & spacing to fit one page.' },
  { id: 'share-link', name: 'Self-contained share link', status: 'available', note: 'Encodes the whole resume into a URL (gzip + base64url) with a read-only viewer and optional QR code. Nothing is uploaded; no account.' },
  { id: 'docx-export', name: 'DOCX export', status: 'available', note: 'Real .docx, clean single-column (not the template design).' },
  { id: 'html-export', name: 'Standalone web page export', status: 'available', note: 'Downloads the resume as one self-contained, offline .html file (all styles inlined) to host anywhere or open directly.' },
  { id: 'docx-import', name: 'DOCX import', status: 'partial', note: 'Local text extraction with a review step; visual formatting is not preserved.' },
  { id: 'pdf-pages', name: 'PDF Studio — page operations', status: 'available', note: 'View, reorder, rotate, delete, duplicate, extract, merge & split pages; export edited PDF.' },
  { id: 'pdf-annotate', name: 'PDF annotations', status: 'available', note: 'Text, highlight & box overlays baked into the exported PDF (overlay, not text removal).' },
  { id: 'pdf-import', name: 'PDF → resume reconstruction', status: 'partial', note: 'Extracts the PDF text layer into an editable resume with a review step; layout not preserved.' },
  { id: 'linkedin-import', name: 'LinkedIn PDF import', status: 'partial', note: 'A LinkedIn "Save to PDF" export is auto-detected: the two columns are separated and Summary/Experience/Education/Skills mapped into an editable resume, with a review step. Local only.' },
  { id: 'job-tracker', name: 'Job application tracker', status: 'available', note: 'Track applications through a Saved → Applied → Interviewing → Offer → Closed pipeline with CTC, dates, links and notes; response-rate stats; JSON import/export. Stored locally in IndexedDB.' },
  { id: 'salary-tools', name: 'Salary & CTC tools', status: 'available', note: 'On the Job Tracker: estimate monthly take-home from CTC (India new-regime tax, PF, gratuity breakdown) and a hike calculator. Transparent estimate, fully local.' },
  { id: 'ocr', name: 'OCR for scanned PDFs', status: 'partial', note: 'Optional, in-browser (tesseract.js); downloads a model on first use and may misread — review required.' },
  { id: 'asset-studio', name: 'Image & asset studio', status: 'available', note: 'Upload, organise & edit images (crop, rotate, flip, resize, round, compress); stored locally.' },
  { id: 'tests', name: 'Automated tests', status: 'available', note: 'Vitest unit suite for the core logic (run: npm test). Playwright e2e planned.' },
  { id: 'localization', name: 'Localization / i18n', status: 'coming-soon' },
  { id: 'portfolio', name: 'Portfolio Studio', status: 'available', note: 'Reusable projects with images; feeds any website you build.' },
  { id: 'website', name: 'Website Studio & ZIP export', status: 'available', note: 'No-code builder; exports a self-contained static site (HTML/CSS/JS, SEO, sitemap) as a ZIP.' },
  { id: 'cover-letter', name: 'Cover letter builder', status: 'available', note: 'Recipient, body paragraphs, design; prefilled from your profile. Export PDF / DOCX / TXT.' },
  { id: 'offline-pwa', name: 'Offline & installable (PWA)', status: 'available', note: 'App shell cached by a service worker; installable. OCR still needs the network for its model.' },
  { id: 'ai-writing', name: 'External AI writing assistance', status: 'coming-soon', note: 'Optional, off by default. Rule-based writing help ships today; an external AI provider is not integrated and would disclose any data sent.' },
  { id: 'cloud-publish', name: 'Automatic cloud publishing', status: 'unsupported', note: 'No backend by design; export and self-host instead.' },
];

const byId = new Map(FEATURES.map((f) => [f.id, f]));

export function getFeature(id: string): Feature | undefined {
  return byId.get(id);
}

export const STATUS_LABEL: Record<FeatureStatus, string> = {
  available: 'Available',
  partial: 'Partial',
  'coming-soon': 'Coming soon',
  unsupported: 'Not supported',
};
