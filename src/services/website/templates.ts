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
];

const byId = new Map(WEB_TEMPLATES.map((t) => [t.id, t]));

export function webLayout(templateId: string): WebLayout {
  return byId.get(templateId)?.layout ?? 'standard';
}
