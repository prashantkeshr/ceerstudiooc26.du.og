import { describe, it, expect } from 'vitest';
import { WEB_TEMPLATES, webLayout } from '../services/website/templates';
import { buildCss, renderPreviewHtml } from '../services/website/generate';
import { emptyProfile, newWebsiteProject } from '../core/models/factory';

describe('website templates', () => {
  it('offers at least 8 templates with unique ids', () => {
    expect(WEB_TEMPLATES.length).toBeGreaterThanOrEqual(8);
    const ids = WEB_TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('maps ids to a known layout and falls back to standard', () => {
    expect(webLayout('aside')).toBe('sidebar');
    expect(webLayout('aurora')).toBe('standard');
    expect(webLayout('nope')).toBe('standard');
  });

  it('emits CSS skins for the new templates', () => {
    const css = buildCss(newWebsiteProject({ title: 'S', templateId: 'standard', profile: emptyProfile() }).data);
    expect(css).toContain('.site-aurora');
    expect(css).toContain('.site-terminal');
  });

  it('gives a sidebar-layout template the shared layout class', () => {
    const d = newWebsiteProject({ title: 'S', templateId: 'aside', profile: emptyProfile() }).data;
    expect(renderPreviewHtml(d)).toContain('class="site-aside lay-sidebar"');
  });
});
