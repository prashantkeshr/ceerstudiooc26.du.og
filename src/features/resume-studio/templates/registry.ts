import type { FontKey, HeadingStyle } from '../../../core/models/types';

export type TemplateLayout = 'single' | 'sidebar';

export interface TemplateDef {
  id: string;
  name: string;
  category: string;
  description: string;
  layout: TemplateLayout;
  /**
   * Optional CSS style family to reuse (an existing template id). When set, the
   * resume renders with `.tpl-<base>` while keeping this template's own id,
   * name, thumbnail and starting design — so curated variants (different accent,
   * font, column side, header band) are cheap and still look distinct.
   */
  base?: string;
  /** Sensible starting design for this template (user can override everything). */
  defaults: {
    font: FontKey;
    headingFont?: FontKey;
    heading: HeadingStyle;
    accent: string;
    /** For two-column layouts: which side the sidebar sits on. */
    side?: 'left' | 'right';
    /** Coloured band behind the name (single-column). */
    band?: boolean;
    /** Rule between sections. */
    divider?: 'none' | 'line';
    /** Show the profile photo by default. */
    photo?: boolean;
  };
  /** Thumbnail background used in the picker (pure CSS, no image assets). */
  thumb: string;
}

export const TEMPLATES: TemplateDef[] = [
  {
    id: 'classic',
    name: 'Classic Professional',
    category: 'Professional',
    description: 'Centered serif header, timeless and ATS-friendly.',
    layout: 'single',
    defaults: { font: 'georgia', heading: 'underline', accent: '#1f2937' },
    thumb: 'linear-gradient(#fff 0 32%, #e5e7eb 32% 34%, #fff 34%)',
  },
  {
    id: 'modern',
    name: 'Modern Corporate',
    category: 'Professional',
    description: 'Clean sans-serif with an accent bar on headings.',
    layout: 'single',
    defaults: { font: 'inter', heading: 'bar', accent: '#2563eb' },
    thumb: 'linear-gradient(90deg, #2563eb 0 5px, #fff 5px)',
  },
  {
    id: 'minimal',
    name: 'Minimalist',
    category: 'Professional',
    description: 'Light weight, generous whitespace, understated.',
    layout: 'single',
    defaults: { font: 'inter', heading: 'uppercase', accent: '#111827' },
    thumb: 'linear-gradient(#fff, #fafafa)',
  },
  {
    id: 'executive',
    name: 'Executive',
    category: 'Professional',
    description: 'Bold name, strong accent rule, leadership-focused.',
    layout: 'single',
    defaults: { font: 'georgia', heading: 'bar', accent: '#7c3aed' },
    thumb: 'linear-gradient(#fff 0 26%, #7c3aed 26% 29%, #fff 29%)',
  },
  {
    id: 'academic',
    name: 'Academic CV',
    category: 'Academic',
    description: 'Small-caps headings, dense, good for long CVs.',
    layout: 'single',
    defaults: { font: 'times', heading: 'plain', accent: '#334155' },
    thumb: 'linear-gradient(#fff 0 20%, #cbd5e1 20% 21%, #fff 21%)',
  },
  {
    id: 'technical',
    name: 'Technical (two-column)',
    category: 'Technical',
    description: 'Left sidebar for contact & skills, main column for experience.',
    layout: 'sidebar',
    defaults: { font: 'inter', heading: 'plain', accent: '#0d9488' },
    thumb: 'linear-gradient(90deg, #ccfbf1 0 34%, #fff 34%)',
  },
  {
    id: 'elegant',
    name: 'Elegant',
    category: 'Creative',
    description: 'Centered Playfair display headings with refined serif body.',
    layout: 'single',
    defaults: { font: 'garamond', headingFont: 'playfair', heading: 'uppercase', accent: '#9a3412' },
    thumb: 'linear-gradient(#fff 0 30%, #fde68a 30% 31%, #fff 31%)',
  },
  {
    id: 'creative',
    name: 'Creative (colour sidebar)',
    category: 'Creative',
    description: 'Bold coloured sidebar for contact & skills; modern sans headings.',
    layout: 'sidebar',
    defaults: { font: 'inter', headingFont: 'montserrat', heading: 'plain', accent: '#7c3aed' },
    thumb: 'linear-gradient(90deg, #7c3aed 0 34%, #fff 34%)',
  },
  {
    id: 'compact',
    name: 'Compact',
    category: 'Professional',
    description: 'Dense single column — fits more content on one page.',
    layout: 'single',
    defaults: { font: 'inter', headingFont: 'inter', heading: 'bar', accent: '#0f766e' },
    thumb: 'repeating-linear-gradient(#fff 0 6px, #e5e7eb 6px 7px)',
  },
  {
    id: 'corporate',
    name: 'Corporate (two-column)',
    category: 'Professional',
    description: 'Right sidebar, strong accent rule — polished and businesslike.',
    layout: 'sidebar',
    defaults: { font: 'georgia', headingFont: 'montserrat', heading: 'bar', accent: '#1d4ed8' },
    thumb: 'linear-gradient(90deg, #fff 0 66%, #dbeafe 66%)',
  },
  {
    id: 'slate',
    name: 'Slate',
    category: 'Modern',
    description: 'Dark header band behind your name; confident and contemporary.',
    layout: 'single',
    defaults: { font: 'inter', headingFont: 'montserrat', heading: 'plain', accent: '#0f172a' },
    thumb: 'linear-gradient(#0f172a 0 26%, #fff 26%)',
  },
  {
    id: 'editorial',
    name: 'Editorial',
    category: 'Creative',
    description: 'Magazine-style serif with a large name and fine rules.',
    layout: 'single',
    defaults: { font: 'lora', headingFont: 'playfair', heading: 'underline', accent: '#b91c1c' },
    thumb: 'linear-gradient(#fff 0 40%, #111 40% 41%, #fff 41%)',
  },

  // --- Curated variants (reuse a proven visual base, distinct personality) ---
  {
    id: 'consultant', name: 'Consultant', category: 'Professional', base: 'executive', layout: 'single',
    description: 'Navy executive look with a strong rule — advisory & management.',
    defaults: { font: 'georgia', headingFont: 'montserrat', heading: 'bar', accent: '#1e3a8a', divider: 'line' },
    thumb: 'linear-gradient(#fff 0 26%, #1e3a8a 26% 29%, #fff 29%)',
  },
  {
    id: 'startup', name: 'Startup', category: 'Modern', base: 'modern', layout: 'single',
    description: 'Friendly indigo sans with accent bars — product & growth roles.',
    defaults: { font: 'inter', headingFont: 'plusJakarta', heading: 'bar', accent: '#4f46e5' },
    thumb: 'linear-gradient(90deg, #4f46e5 0 5px, #fff 5px)',
  },
  {
    id: 'designer', name: 'Designer', category: 'Creative', base: 'creative', layout: 'sidebar',
    description: 'Magenta colour sidebar on the right — portfolios & visual roles.',
    defaults: { font: 'inter', headingFont: 'montserrat', heading: 'plain', accent: '#db2777', side: 'right', photo: true },
    thumb: 'linear-gradient(90deg, #fff 0 66%, #db2777 66%)',
  },
  {
    id: 'engineer', name: 'Engineer', category: 'Technical', base: 'technical', layout: 'sidebar',
    description: 'Slate-blue technical sheet with skill chips — dev & data roles.',
    defaults: { font: 'inter', headingFont: 'inter', heading: 'plain', accent: '#1d4ed8', side: 'right' },
    thumb: 'linear-gradient(90deg, #fff 0 66%, #dbeafe 66%)',
  },
  {
    id: 'finance', name: 'Finance', category: 'Professional', base: 'corporate', layout: 'sidebar',
    description: 'Deep-green two-column — banking, audit & finance.',
    defaults: { font: 'georgia', headingFont: 'montserrat', heading: 'bar', accent: '#166534', side: 'right' },
    thumb: 'linear-gradient(90deg, #fff 0 66%, #dcfce7 66%)',
  },
  {
    id: 'marketing', name: 'Marketing', category: 'Modern', base: 'slate', layout: 'single',
    description: 'Warm dark header band — marketing, sales & comms.',
    defaults: { font: 'inter', headingFont: 'poppins', heading: 'plain', accent: '#c2410c' },
    thumb: 'linear-gradient(#7c2d12 0 26%, #fff 26%)',
  },
  {
    id: 'researcher', name: 'Researcher', category: 'Academic', base: 'academic', layout: 'single',
    description: 'Small-caps burgundy headings — long research & academic CVs.',
    defaults: { font: 'times', headingFont: 'times', heading: 'plain', accent: '#7f1d1d' },
    thumb: 'linear-gradient(#fff 0 20%, #7f1d1d 20% 21%, #fff 21%)',
  },
  {
    id: 'monochrome', name: 'Monochrome', category: 'Modern', base: 'minimal', layout: 'single',
    description: 'Understated monospace accents — a quietly technical minimal.',
    defaults: { font: 'jetbrains', headingFont: 'jetbrains', heading: 'uppercase', accent: '#111827' },
    thumb: 'linear-gradient(#fff, #f3f4f6)',
  },
  {
    id: 'serifpro', name: 'Serif Pro', category: 'Professional', base: 'classic', layout: 'single',
    description: 'Centered serif header in indigo — a refined classic.',
    defaults: { font: 'lora', headingFont: 'lora', heading: 'underline', accent: '#3730a3' },
    thumb: 'linear-gradient(#fff 0 32%, #c7d2fe 32% 34%, #fff 34%)',
  },
  {
    id: 'warm', name: 'Warm Editorial', category: 'Creative', base: 'editorial', layout: 'single',
    description: 'Editorial serif in teal — approachable and distinctive.',
    defaults: { font: 'lora', headingFont: 'playfair', heading: 'underline', accent: '#0f766e' },
    thumb: 'linear-gradient(#fff 0 40%, #0f766e 40% 41%, #fff 41%)',
  },
  {
    id: 'bold', name: 'Bold', category: 'Modern', base: 'executive', layout: 'single',
    description: 'Heavy name, red accent rule — make a strong first impression.',
    defaults: { font: 'inter', headingFont: 'montserrat', heading: 'bar', accent: '#dc2626' },
    thumb: 'linear-gradient(#fff 0 26%, #dc2626 26% 30%, #fff 30%)',
  },
  {
    id: 'azure', name: 'Azure', category: 'Professional', base: 'corporate', layout: 'sidebar',
    description: 'Sky-blue left sidebar — clean, friendly and businesslike.',
    defaults: { font: 'inter', headingFont: 'inter', heading: 'bar', accent: '#0284c7', side: 'left' },
    thumb: 'linear-gradient(90deg, #e0f2fe 0 34%, #fff 34%)',
  },

  // --- New structural looks (own CSS) ---
  {
    id: 'cobalt', name: 'Cobalt Rail', category: 'Modern', layout: 'single',
    description: 'A coloured accent rail down the left edge with bold section labels.',
    defaults: { font: 'inter', headingFont: 'poppins', heading: 'plain', accent: '#2563eb' },
    thumb: 'linear-gradient(90deg, #2563eb 0 7px, #fff 7px)',
  },
  {
    id: 'midnight', name: 'Midnight', category: 'Modern', layout: 'sidebar',
    description: 'Dark sidebar with light type — a confident, contemporary two-column.',
    defaults: { font: 'inter', headingFont: 'montserrat', heading: 'plain', accent: '#38bdf8', side: 'left', photo: true },
    thumb: 'linear-gradient(90deg, #0f172a 0 34%, #fff 34%)',
  },
  {
    id: 'journey', name: 'Timeline', category: 'Creative', layout: 'single',
    description: 'Experience laid out as a vertical timeline with dotted markers.',
    defaults: { font: 'inter', headingFont: 'poppins', heading: 'bar', accent: '#9333ea' },
    thumb: 'linear-gradient(90deg, #fff 0 14px, #9333ea 14px 16px, #fff 16px)',
  },
  {
    id: 'spotlight', name: 'Spotlight', category: 'Modern', layout: 'single',
    description: 'Full-width accent banner behind your name in white — high impact.',
    defaults: { font: 'inter', headingFont: 'poppins', heading: 'plain', accent: '#0d9488' },
    thumb: 'linear-gradient(#0d9488 0 30%, #fff 30%)',
  },
];

const byId = new Map(TEMPLATES.map((t) => [t.id, t]));

export function getTemplate(id: string): TemplateDef {
  return byId.get(id) ?? TEMPLATES[1];
}
