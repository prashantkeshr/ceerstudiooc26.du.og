// Single source of truth for personal-website templates. `layout` drives the
// page structure in generate.ts (standard nav+hero, fixed sidebar, or minimal);
// the id selects a `.site-<id>` CSS skin. Adding a template = one entry here
// plus its CSS block in generate.ts buildCss().

export type WebLayout = 'standard' | 'sidebar' | 'minimal';

export interface WebTemplateDef {
  id: string;
  name: string;
  desc: string;
  layout: WebLayout;
  /** Rich templates use the full-width, two-column hero and the stat / service
   * / process / testimonial sections (a complete portfolio landing page). */
  rich?: boolean;
  /** Rich templates default to a dark or light canvas. */
  dark?: boolean;
  /** A signature accent that suits the skin (applied on creation). */
  accent?: string;
}

export const WEB_TEMPLATES: WebTemplateDef[] = [
  { id: 'standard', name: 'Standard', desc: 'Top nav, centered content.', layout: 'standard' },
  { id: 'sidebar', name: 'Sidebar', desc: 'Fixed left sidebar with nav.', layout: 'sidebar' },
  { id: 'minimal', name: 'Minimal', desc: 'Lots of whitespace, quiet headings.', layout: 'minimal' },
  { id: 'aurora', name: 'Aurora', desc: 'Bold gradient hero banner, modern.', layout: 'standard' },
  { id: 'cards', name: 'Cards', desc: 'Every section as an elevated card.', layout: 'standard' },
  { id: 'terminal', name: 'Terminal', desc: 'Dark, monospace — a developer look.', layout: 'standard' },
  { id: 'editorial', name: 'Editorial', desc: 'Serif magazine styling with rules.', layout: 'standard' },
  { id: 'aside', name: 'Dark Sidebar', desc: 'Fixed dark sidebar with light type.', layout: 'sidebar' },
  // Rich portfolio landing pages (full-width hero, stats + services + process + quotes).
  { id: 'devfolio', name: 'Devfolio', desc: 'Dark violet developer landing with a code card.', layout: 'standard', rich: true, dark: true, accent: '#7c6cff' },
  { id: 'nebula', name: 'Nebula', desc: 'Deep-teal, card-based, glowing panels.', layout: 'standard', rich: true, dark: true, accent: '#22d3ee' },
  { id: 'cosmos', name: 'Cosmos', desc: 'Purple space gradient, playful and bold.', layout: 'standard', rich: true, dark: true, accent: '#a855f7' },
  { id: 'lumen', name: 'Lumen', desc: 'Light glassmorphism, soft and premium.', layout: 'standard', rich: true, dark: false, accent: '#6366f1' },
  { id: 'onyx', name: 'Onyx', desc: 'Minimal near-black with one bold accent.', layout: 'standard', rich: true, dark: true, accent: '#3b82f6' },
];

const byId = new Map(WEB_TEMPLATES.map((t) => [t.id, t]));

export function webLayout(templateId: string): WebLayout {
  return byId.get(templateId)?.layout ?? 'standard';
}

export function webTemplate(templateId: string): WebTemplateDef | undefined {
  return byId.get(templateId);
}

export function isRichTemplate(templateId: string): boolean {
  return !!byId.get(templateId)?.rich;
}
