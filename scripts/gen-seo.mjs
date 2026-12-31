// Static SEO landing-page generator for Career Studio.
//
// Career Studio is a hash-routed SPA, so only "/" is normally indexable. This
// script writes real, standalone, crawlable HTML pages (one per keyword niche)
// into public/, each with unique content, canonical URL, Open Graph/Twitter
// tags, and BreadcrumbList + FAQPage + WebApplication structured data. They are
// plain HTML (fast, no JS needed) with a clear call-to-action into the app.
// It also regenerates sitemap.xml and llms.txt. Run before the Vite build.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const PUBLIC = resolve(ROOT, 'public');
const BASE = 'https://careerstudio.dhurta.org';
const TODAY = new Date().toISOString().slice(0, 10);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// --- Niche content --------------------------------------------------------
const NICHES = [
  {
    slug: 'resume-builder',
    title: 'Free Resume Builder — Online, Private, No Sign-Up',
    h1: 'Free online resume builder',
    desc: 'Build a professional, ATS-friendly resume free in your browser. 12 templates, live preview, PDF & DOCX export. No account, no uploads — your data stays on your device.',
    keywords: 'free resume builder, online resume maker, resume creator, ATS resume, resume generator, build a resume, professional resume, no sign up resume',
    lead: 'Career Studio is a free resume builder that runs entirely in your browser. There is no account to create and nothing is uploaded to a server — every edit stays on your own device. Pick a template, type your details into a structured editor or straight onto the live preview, and export a clean PDF or editable Word document in seconds.',
    body: 'Most resume builders lock exports behind a paywall or quietly store your personal history on their servers. Career Studio does neither. It is a privacy-first, offline-capable web app: your resume is saved locally, works without a connection once loaded, and is yours to export whenever you like. Keep one reusable career profile and spin off as many tailored resumes as you need for different roles.',
    features: [
      '12 distinct, recruiter-friendly templates (single- and two-column)',
      'Structured editor plus click-to-edit directly on the live preview',
      'Export to PDF and editable Word (.docx), or plain text and JSON backup',
      'Deterministic resume checks and a rule-based writing assistant — no AI, nothing sent anywhere',
      'Page-fit meter and one-click “fit to one page”',
      'Version snapshots and side-by-side comparison',
      'Works offline as an installable app (PWA); fully free',
    ],
    steps: [
      { t: 'Pick a template', d: 'Choose from 12 designs and see your content rendered live in each before you commit.' },
      { t: 'Add your details', d: 'Fill the structured editor or click any field on the page to edit it. Reorder sections and bullets by dragging.' },
      { t: 'Tailor and check', d: 'Run the local checks, tidy the wording, and match your resume to a specific job description.' },
      { t: 'Export', d: 'Download a crisp PDF or an editable .docx — free, with no watermark and no sign-up.' },
    ],
    faqs: [
      { q: 'Is the resume builder really free?', a: 'Yes. Every feature — all templates, PDF and DOCX export, PDF tools and the job-match checker — is free, with no account and no watermark.' },
      { q: 'Do you store my resume or personal data?', a: 'No. Career Studio runs entirely in your browser and saves your work in local storage on your own device. Nothing is uploaded to any server.' },
      { q: 'Are the resumes ATS-friendly?', a: 'The templates use clean, standard structure and real selectable text, which applicant-tracking systems parse well. You can also paste a job description to see which of its key terms your resume already covers.' },
      { q: 'Can I export to Word as well as PDF?', a: 'Yes. You can export a print-ready PDF and an editable Microsoft Word (.docx) file, plus plain text and a JSON backup.' },
    ],
  },
  {
    slug: 'cv-maker',
    title: 'Free CV Maker — Build a Professional Curriculum Vitae',
    h1: 'Free CV maker',
    desc: 'Create a professional CV (curriculum vitae) free online. Long-form academic and professional templates, PDF & DOCX export, fully private in your browser. No sign-up.',
    keywords: 'free CV maker, curriculum vitae builder, CV creator online, academic CV, professional CV template, CV generator, build a CV',
    lead: 'Career Studio is a free CV maker for long-form academic and professional curriculum vitae. Capture publications, research, teaching, grants and a full work history in a structured, reorderable layout, then export a clean PDF or an editable Word document — all in your browser, with no account.',
    body: 'A CV is longer and more detailed than a one-page resume, so it needs templates built for density and clear sectioning. Career Studio includes academic and executive layouts with small-caps headings, generous multi-page support, and a page-count meter so you always know how your CV will print. Keep one master profile and reuse it across every application.',
    features: [
      'Academic and executive CV templates designed for multi-page, long-form content',
      'Unlimited sections with drag-to-reorder entries and bullets',
      'Custom sections for publications, grants, talks, teaching and awards',
      'Page-count meter for predictable multi-page printing',
      'PDF and editable Word (.docx) export, plus plain text and JSON backup',
      'Private and offline-capable — your CV never leaves your device',
    ],
    steps: [
      { t: 'Choose a CV template', d: 'Start from the Academic CV or Executive layout, built for longer documents.' },
      { t: 'Capture everything', d: 'Add experience, education, publications and custom sections; reorder by dragging.' },
      { t: 'Review length', d: 'Use the page-count meter to keep each page intentional and clean.' },
      { t: 'Export', d: 'Download a PDF or Word file to send or print — free and watermark-free.' },
    ],
    faqs: [
      { q: 'What is the difference between a CV and a resume?', a: 'A resume is a short, targeted summary (often one page); a CV is a longer, comprehensive record of your academic and professional history. Career Studio can build both.' },
      { q: 'Can my CV be more than one page?', a: 'Yes. The academic and executive templates are designed for multi-page CVs, and a page-count meter shows exactly how it will break across pages.' },
      { q: 'Can I add custom sections like Publications?', a: 'Yes. You can add and reorder custom sections such as Publications, Grants, Talks, Teaching and Awards.' },
      { q: 'Is it free and private?', a: 'Yes — all features are free, and everything runs locally in your browser with no account and no uploads.' },
    ],
  },
  {
    slug: 'cover-letter-generator',
    title: 'Free Cover Letter Builder — Tailored, In Your Browser',
    h1: 'Free cover letter builder',
    desc: 'Write a tailored cover letter free online. Prefilled from your profile, with length checks and clean PDF & DOCX export. Private, no account, no AI required.',
    keywords: 'free cover letter builder, cover letter generator, cover letter maker, cover letter template, write a cover letter, cover letter PDF',
    lead: 'Career Studio includes a free cover letter builder that prefills your contact details from one reusable profile, so you can focus on the message. Draft paragraph by paragraph, keep it to one page with the built-in fit control, and export a matching PDF or Word document.',
    body: 'A strong cover letter is specific and concise. Career Studio helps on both counts: a local review drawer flags a missing or generic salutation, an untailored letter that never names the company, leftover template placeholders, and a body that runs too long or too short. No AI writes it for you and nothing is sent anywhere — the suggestions are deterministic and your words stay yours.',
    features: [
      'Prefilled sender details from your reusable career profile',
      'Paragraph-by-paragraph editor with reordering',
      'Deterministic review: salutation, length, tailoring and leftover placeholders',
      'One-page fit control and live page-count meter',
      'Export to PDF, editable Word (.docx), plain text and JSON',
      'Completely private and offline-capable',
    ],
    steps: [
      { t: 'Start a letter', d: 'Your name and contact details are filled from your profile automatically.' },
      { t: 'Address it', d: 'Add the recipient and a specific salutation; name the company in the body.' },
      { t: 'Review', d: 'Open the Checks drawer to catch generic phrasing, length issues and placeholders.' },
      { t: 'Export', d: 'Download a polished PDF or Word file that matches your resume’s style.' },
    ],
    faqs: [
      { q: 'Does it write the cover letter for me with AI?', a: 'No. Career Studio does not use AI and never sends your text anywhere. It gives deterministic, rule-based suggestions so your own words stay yours.' },
      { q: 'Can I match the cover letter to my resume?', a: 'Yes. Cover letters share your accent colour and font choices, so your application looks consistent.' },
      { q: 'How long should a cover letter be?', a: 'Usually one page, around 150–350 words. The builder shows a live page count and can scale the letter to fit one page.' },
      { q: 'Is it free?', a: 'Yes — every feature is free with no account and no watermark.' },
    ],
  },
  {
    slug: 'resume-templates',
    title: 'Free Resume Templates — 12 ATS-Friendly Designs',
    h1: 'Free resume templates',
    desc: '12 free, professional, ATS-friendly resume templates. Single- and two-column designs you can customize live — fonts, colours, layout — then export to PDF or Word.',
    keywords: 'free resume templates, resume template, ATS resume template, professional resume design, two column resume, modern resume template, CV template',
    lead: 'Career Studio ships 12 free resume templates — from classic single-column layouts to modern two-column designs with a coloured sidebar. Every template is fully customizable: swap fonts, recolour with curated palettes, move sections between columns, and watch it all update live before you export.',
    body: 'Templates here are not static images — they are living layouts that restyle your real content. Switch between designs without re-typing anything, fine-tune spacing and type scale, add a photo or header band, and keep the structure clean enough for applicant-tracking systems to read. Pick the one that fits the role and export a pixel-crisp PDF or an editable Word file.',
    features: [
      '12 designs: Classic, Modern, Minimal, Executive, Academic, Technical, Elegant, Creative, Compact, Corporate, Slate and Editorial',
      'Single-column and two-column (sidebar) layouts, interchangeable on any template',
      'Live customization: fonts and pairings, curated colour palettes, spacing and type scale',
      'Optional profile photo, section dividers and coloured header band',
      'ATS-friendly structure with real, selectable text',
      'Free PDF and Word export, no watermark',
    ],
    steps: [
      { t: 'Browse templates', d: 'See each of the 12 designs rendered with your own content before choosing.' },
      { t: 'Customize', d: 'Change fonts, colours, columns and spacing live — no re-typing when you switch.' },
      { t: 'Polish', d: 'Add a photo or header band, reorder sections, and fit it to one page.' },
      { t: 'Export', d: 'Download a crisp PDF or editable .docx, free.' },
    ],
    faqs: [
      { q: 'How many resume templates are there?', a: 'Twelve distinct templates, each available as a single- or two-column layout and fully customizable.' },
      { q: 'Are the templates ATS-friendly?', a: 'Yes. They use clean structure and real selectable text that applicant-tracking systems parse reliably.' },
      { q: 'Can I change fonts and colours?', a: 'Yes. You can pick from a 14-font library with heading/body pairings, apply curated colour palettes, and set per-element colours and sizes.' },
      { q: 'Do I lose my content when I switch templates?', a: 'No. Your content is kept separate from the design, so switching templates never changes what you wrote.' },
    ],
  },
  {
    slug: 'ats-resume-checker',
    title: 'Free ATS Resume Checker — Match Your Resume to a Job',
    h1: 'Free ATS resume & job-match checker',
    desc: 'Paste a job description and see which of its key terms your resume already covers. A free, private, local keyword-gap checker — no AI, nothing uploaded.',
    keywords: 'ATS resume checker, resume keyword checker, job description match, resume scanner, resume optimization, keyword gap, tailor resume to job',
    lead: 'Career Studio’s Job Match tool is a free, local ATS-style keyword checker. Paste a job description and it extracts the role’s most important terms, then shows which already appear in your resume and which are missing — with a simple coverage score to guide tailoring.',
    body: 'Applicant-tracking systems and recruiters scan for the language of the role. Job Match surfaces that language so you can weave in the terms that genuinely apply to you. It runs entirely in your browser — no AI, no account, nothing uploaded — and it is honest by design: it is a tailoring guide, not a guarantee, and it never invents experience for you.',
    features: [
      'Paste any job description and get a coverage score instantly',
      'Clear lists of matched versus missing key terms',
      'Understands single words and repeated multi-word phrases (e.g. “project management”)',
      'Recognises technical tokens like node.js, c++, c# and .net',
      'Runs locally — no AI, no account, nothing leaves your browser',
      'The job description is saved with each resume for easy re-tailoring',
    ],
    steps: [
      { t: 'Open Job Match', d: 'In the resume editor, open the Job Match drawer.' },
      { t: 'Paste the job', d: 'Drop in the full job description you’re targeting.' },
      { t: 'Read the gaps', d: 'See your coverage score and the key terms you’re missing.' },
      { t: 'Tailor honestly', d: 'Add the missing terms that truly apply to you, then re-check.' },
    ],
    faqs: [
      { q: 'How does the resume checker work?', a: 'It extracts the most salient keywords from a pasted job description, checks each against your full resume text, and reports a coverage score plus matched and missing terms — all locally in your browser.' },
      { q: 'Does it use AI or upload my resume?', a: 'No. The analysis is deterministic and runs entirely on your device. Nothing is sent to any server.' },
      { q: 'Will a high score guarantee an interview?', a: 'No. Keyword coverage is one useful signal for tailoring; it is a guide, not a guarantee. Only add terms that are genuinely true of you.' },
      { q: 'Is it free?', a: 'Yes, completely free with no account.' },
    ],
  },
  {
    slug: 'portfolio-builder',
    title: 'Free Portfolio Builder — Showcase Your Work Online',
    h1: 'Free portfolio builder',
    desc: 'Build a professional portfolio of projects and case studies free in your browser. Add images, roles and links, then publish as a static website. Private, no sign-up.',
    keywords: 'free portfolio builder, online portfolio maker, project portfolio, case study portfolio, developer portfolio, designer portfolio, portfolio website',
    lead: 'Career Studio includes a free portfolio builder for curating projects and case studies. Add a cover image, your role, the tech or tools used, and links to live work or repositories — then feature your best projects on a personal website you can export as plain static files.',
    body: 'Your portfolio content is reusable: the same projects can appear on your personal website and be referenced from your resume. Images are resized automatically to keep everything fast and self-contained, and because it is all local, you own every byte. When you are ready, export a static site and host it anywhere.',
    features: [
      'Reusable project library with cover images, roles, tech and links',
      'Automatic image resizing for fast, self-contained output',
      'Feature selected projects on a personal website',
      'Export a static site (HTML/CSS/JS) you can host anywhere',
      'Private and offline-capable; no account',
    ],
    steps: [
      { t: 'Add projects', d: 'Create entries with images, your role, tools and links.' },
      { t: 'Curate', d: 'Pick the projects to feature and order them.' },
      { t: 'Build a site', d: 'Drop your featured work into a no-code personal website.' },
      { t: 'Export', d: 'Download a static site ZIP and host it on any platform.' },
    ],
    faqs: [
      { q: 'Can I reuse portfolio projects on my website and resume?', a: 'Yes. Projects live in one reusable library and can appear on your personal website and be referenced from resumes.' },
      { q: 'Where are my images stored?', a: 'On your own device, in the browser. They are resized automatically and embedded in exports; nothing is uploaded.' },
      { q: 'Can I publish the portfolio?', a: 'Yes. Feature your projects on a personal website and export it as static files to host anywhere.' },
      { q: 'Is it free?', a: 'Yes, every feature is free with no sign-up.' },
    ],
  },
  {
    slug: 'personal-website-builder',
    title: 'Free Personal Website Builder — No Code, Static Export',
    h1: 'Free personal website builder',
    desc: 'Create a personal website or online CV free, with no code. Hero, about, projects and contact sections, 3 themes, then export static HTML/CSS/JS to host anywhere.',
    keywords: 'free personal website builder, no code website, portfolio website, online CV website, static site generator, personal site maker, resume website',
    lead: 'Career Studio’s website builder turns your profile into a clean personal website with no code. Toggle and reorder sections — hero, about, experience, skills, projects and contact — choose a theme, and preview exactly what you will export. The output is plain static HTML, CSS and JavaScript.',
    body: 'Because the preview is the export, there are no surprises: what you see is the site you ship. It includes its own SEO tags, sitemap and robots file, works offline, and depends on no platform — download the ZIP and host it on GitHub Pages, Netlify, your own server or anywhere that serves static files. Your content stays yours.',
    features: [
      'No-code builder: toggle and reorder hero, about, experience, skills, projects, contact',
      '3 website templates with accent, font and dark-mode options',
      'Optional profile photo in the hero',
      'Generates semantic HTML + CSS + JS with its own SEO tags, sitemap and robots',
      'Preview equals export — download a static ZIP and host anywhere',
      'Private and offline-capable',
    ],
    steps: [
      { t: 'Choose a template', d: 'Start from one of three website layouts.' },
      { t: 'Arrange sections', d: 'Toggle and reorder sections and feature your best projects.' },
      { t: 'Theme it', d: 'Set the accent colour, font and light/dark mode.' },
      { t: 'Export', d: 'Download a static site ZIP and host it on any platform.' },
    ],
    faqs: [
      { q: 'Do I need to know how to code?', a: 'No. The builder is fully no-code; you toggle sections, pick a theme and export.' },
      { q: 'Where can I host the site?', a: 'Anywhere that serves static files — GitHub Pages, Netlify, Vercel, Cloudflare Pages or your own server.' },
      { q: 'Is the exported site SEO-ready?', a: 'Yes. The generated site includes semantic HTML, meta tags, a sitemap and a robots file.' },
      { q: 'Is it free?', a: 'Yes, completely free with no account.' },
    ],
  },
  {
    slug: 'pdf-editor',
    title: 'Free Online PDF Editor — Merge, Split, Annotate, Convert',
    h1: 'Free online PDF editor & tools',
    desc: 'Edit PDFs free in your browser: reorder, rotate, delete, merge, split, annotate and extract pages, plus OCR and PDF-to-resume. Private — files never leave your device.',
    keywords: 'free PDF editor, online PDF tools, merge PDF, split PDF, annotate PDF, rotate PDF, PDF OCR, PDF to resume, edit PDF free',
    lead: 'Career Studio’s PDF Studio is a free, private set of PDF tools that run entirely in your browser. Reorder, rotate, delete, duplicate, extract, merge and split pages; add text, highlight and box annotations; run OCR on scans; and even rebuild a resume from an existing PDF.',
    body: 'Unlike most online PDF tools, nothing is uploaded here — your files are processed locally and never touch a server, which matters for anything sensitive. The page operations are non-destructive until you export, annotations are baked into the output as a valid PDF, and OCR brings scanned text back to life (it fetches its language model on first use, so that step needs a connection).',
    features: [
      'Page operations: view, reorder, rotate, delete, duplicate, extract, merge, split',
      'Annotations: text, highlight and box overlays, baked into the exported PDF',
      'OCR for scanned documents (text recognition)',
      'Rebuild a resume from an existing PDF',
      'Import DOCX/PDF; export PDF, DOCX and TXT',
      'Entirely local — your files never leave your browser',
    ],
    steps: [
      { t: 'Open PDF Studio', d: 'Load one or more PDFs from your device.' },
      { t: 'Edit pages', d: 'Reorder, rotate, merge, split or annotate — non-destructively.' },
      { t: 'Recognise or rebuild', d: 'Run OCR on scans, or reconstruct a resume from a PDF.' },
      { t: 'Export', d: 'Download your edited PDF, free and private.' },
    ],
    faqs: [
      { q: 'Are my PDF files uploaded anywhere?', a: 'No. Every operation runs locally in your browser. Your files never leave your device.' },
      { q: 'Can I merge and split PDFs?', a: 'Yes — you can merge multiple PDFs, split one into parts, and reorder, rotate, delete, duplicate or extract pages.' },
      { q: 'Does OCR work offline?', a: 'OCR downloads its language model the first time you use it, so that step needs a connection; everything else works offline.' },
      { q: 'Is it free?', a: 'Yes, all PDF tools are free with no account.' },
    ],
  },
];

// --- Page template --------------------------------------------------------
const CSS = `
:root{--bg:#f7f8fb;--card:#fff;--text:#1a2230;--muted:#5a6678;--faint:#8793a5;--border:#e3e8f0;--accent:#2563eb;--accent-soft:#eaf0fe}
@media (prefers-color-scheme:dark){:root{--bg:#0b1120;--card:#121c2e;--text:#e9eef6;--muted:#a9b6c9;--faint:#6b7a91;--border:#223047;--accent:#5b8cff;--accent-soft:#16233c}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--text);font-family:system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;line-height:1.65}
a{color:var(--accent);text-decoration:none}
a:hover{text-decoration:underline}
.wrap{max-width:860px;margin:0 auto;padding:0 20px}
header.site{border-bottom:1px solid var(--border);background:var(--card)}
header.site .wrap{display:flex;align-items:center;gap:14px;padding:14px 20px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:10px;font-weight:700;color:var(--text)}
.brand .mk{width:30px;height:30px;border-radius:8px;background:linear-gradient(135deg,#2563eb,#7c3aed);color:#fff;display:grid;place-items:center;font-weight:700;font-family:Georgia,serif}
nav.top{margin-left:auto;display:flex;gap:16px;flex-wrap:wrap;font-size:14px}
main{padding:34px 0 10px}
h1{font-size:2.1rem;line-height:1.2;margin:0 0 14px}
h2{font-size:1.4rem;margin:34px 0 12px}
p.lead{font-size:1.12rem;color:var(--text)}
p{color:var(--text)}
.muted{color:var(--muted)}
.cta{display:inline-block;background:var(--accent);color:#fff;font-weight:600;padding:12px 22px;border-radius:10px;margin:10px 0 6px}
.cta:hover{text-decoration:none;opacity:.94}
ul.feat{list-style:none;padding:0;margin:8px 0;display:grid;gap:8px}
ul.feat li{background:var(--card);border:1px solid var(--border);border-radius:10px;padding:11px 14px}
ol.steps{padding-left:0;list-style:none;counter-reset:s;display:grid;gap:10px;margin:8px 0}
ol.steps li{counter-increment:s;background:var(--card);border:1px solid var(--border);border-radius:10px;padding:12px 14px 12px 50px;position:relative}
ol.steps li::before{content:counter(s);position:absolute;left:12px;top:12px;width:26px;height:26px;border-radius:50%;background:var(--accent-soft);color:var(--accent);font-weight:700;display:grid;place-items:center;font-size:14px}
.faq{border:1px solid var(--border);border-radius:10px;background:var(--card);padding:4px 16px;margin:8px 0}
.faq h3{font-size:1.02rem;margin:14px 0 6px}
.faq p{margin:0 0 14px;color:var(--muted)}
.related{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0}
.related a{background:var(--card);border:1px solid var(--border);border-radius:999px;padding:7px 14px;font-size:14px;color:var(--text)}
footer.site{border-top:1px solid var(--border);margin-top:40px;padding:24px 0 40px;color:var(--muted);font-size:14px}
footer.site .wrap{display:grid;gap:10px}
footer.site nav{display:flex;flex-wrap:wrap;gap:14px}
`;

function page(n) {
  const url = `${BASE}/${n.slug}/`;
  const related = NICHES.filter((x) => x.slug !== n.slug);
  const navLinks = NICHES.slice(0, 5).map((x) => `<a href="/${x.slug}/">${esc(x.h1.replace(/^Free /i, '').replace(/ &.*$/, ''))}</a>`).join('');
  const jsonld = [
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Career Studio', item: `${BASE}/` },
        { '@type': 'ListItem', position: 2, name: n.h1, item: url },
      ],
    },
    {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: n.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
    {
      '@context': 'https://schema.org', '@type': 'WebApplication',
      name: 'Career Studio', url: `${BASE}/`, applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any (web browser)', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@type': 'Organization', name: 'Dhurta.Org', url: 'https://dhurta.org/' },
    },
  ];

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(n.title)}</title>
<meta name="description" content="${esc(n.desc)}" />
<meta name="keywords" content="${esc(n.keywords)}" />
<meta name="author" content="Dhurta.Org" />
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
<meta name="theme-color" content="#0b0b12" />
<link rel="canonical" href="${url}" />
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Career Studio" />
<meta property="og:title" content="${esc(n.title)}" />
<meta property="og:description" content="${esc(n.desc)}" />
<meta property="og:url" content="${url}" />
<meta property="og:image" content="${BASE}/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:locale" content="en_US" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(n.title)}" />
<meta name="twitter:description" content="${esc(n.desc)}" />
<meta name="twitter:image" content="${BASE}/og-image.png" />
<script type="application/ld+json">${JSON.stringify(jsonld)}</script>
<style>${CSS}</style>
</head>
<body>
<header class="site"><div class="wrap">
  <a class="brand" href="/"><span class="mk">C</span> Career Studio</a>
  <nav class="top">${navLinks}</nav>
</div></header>
<div class="wrap"><main>
  <nav aria-label="Breadcrumb" class="muted" style="font-size:13px;margin-bottom:10px"><a href="/">Home</a> › ${esc(n.h1)}</nav>
  <h1>${esc(n.h1)}</h1>
  <p class="lead">${esc(n.lead)}</p>
  <p><a class="cta" href="/">Open Career Studio — it’s free</a></p>
  <p class="muted">${esc(n.body)}</p>

  <h2>Features</h2>
  <ul class="feat">${n.features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>

  <h2>How it works</h2>
  <ol class="steps">${n.steps.map((s) => `<li><strong>${esc(s.t)}.</strong> ${esc(s.d)}</li>`).join('')}</ol>

  <h2>Frequently asked questions</h2>
  <div class="faq">${n.faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}</div>

  <h2>More free career tools</h2>
  <div class="related">${related.map((r) => `<a href="/${r.slug}/">${esc(r.h1)}</a>`).join('')}</div>

  <p style="margin-top:26px"><a class="cta" href="/">Start building — free, private, no sign-up</a></p>
</main></div>
<footer class="site"><div class="wrap">
  <nav>${NICHES.map((x) => `<a href="/${x.slug}/">${esc(x.h1)}</a>`).join('')}</nav>
  <div>Career Studio is a free, privacy-first app by <a href="https://dhurta.org/" rel="noopener">Dhurta.Org</a>. Everything runs in your browser — no account, nothing uploaded. © ${new Date().getFullYear()} Dhurta.Org.</div>
</div></footer>
</body>
</html>
`;
}

// --- Write pages ----------------------------------------------------------
let count = 0;
for (const n of NICHES) {
  const dir = resolve(PUBLIC, n.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, 'index.html'), page(n), 'utf8');
  count++;
}

// --- sitemap.xml ----------------------------------------------------------
const urls = [
  { loc: `${BASE}/`, pr: '1.0', cf: 'weekly' },
  ...NICHES.map((n) => ({ loc: `${BASE}/${n.slug}/`, pr: '0.8', cf: 'monthly' })),
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Generated by scripts/gen-seo.mjs. The app itself is a hash-routed SPA (only "/" is the app);
     the per-niche pages below are real, static, crawlable landing pages. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <changefreq>${u.cf}</changefreq>\n    <priority>${u.pr}</priority>\n  </url>`).join('\n')}
</urlset>
`;
writeFileSync(resolve(PUBLIC, 'sitemap.xml'), sitemap, 'utf8');

// --- llms.txt (guide for AI crawlers / assistants) ------------------------
const llms = `# Career Studio

> Free, privacy-first web app to build resumes, CVs, cover letters, portfolios and personal websites entirely in the browser. No account, nothing uploaded, works offline (PWA). Exports PDF, Word (.docx), plain text and static websites. Made by Dhurta.Org.

Career Studio keeps professional content separate from design, so one reusable profile powers many tailored documents. All processing is local to the visitor's browser; no data is sent to any server.

## Key pages
${NICHES.map((n) => `- [${n.h1}](${BASE}/${n.slug}/): ${n.desc}`).join('\n')}

## Notable features
- 12 ATS-friendly resume/CV templates, live customization (fonts, colours, columns, spacing)
- Cover letter builder with deterministic review checks
- Job Match: paste a job description to see covered vs missing keywords (local, no AI)
- PDF Studio: merge, split, rotate, annotate, OCR, PDF-to-resume
- Portfolio and no-code personal website builder with static export
- Fully free, private, offline-capable; no sign-up

## Canonical
- Site: ${BASE}/
`;
writeFileSync(resolve(PUBLIC, 'llms.txt'), llms, 'utf8');

console.log(`gen-seo: wrote ${count} niche pages + sitemap.xml + llms.txt`);
