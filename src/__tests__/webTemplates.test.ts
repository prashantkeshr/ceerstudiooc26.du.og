import { describe, it, expect } from 'vitest';
import { WEB_TEMPLATES, webLayout, isRichTemplate } from '../services/website/templates';
import { buildCss, buildScript, renderPreviewHtml, generateSiteFiles } from '../services/website/generate';
import { emptyProfile, newWebsiteProject } from '../core/models/factory';
import type { PortfolioProject } from '../core/models/types';

describe('website templates', () => {
  it('offers at least 13 templates with unique ids', () => {
    expect(WEB_TEMPLATES.length).toBeGreaterThanOrEqual(13);
    const ids = WEB_TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('flags the rich portfolio templates and applies their signature theme', () => {
    expect(isRichTemplate('devfolio')).toBe(true);
    expect(isRichTemplate('lumen')).toBe(true);
    expect(isRichTemplate('standard')).toBe(false);
    const dark = newWebsiteProject({ title: 'S', templateId: 'devfolio', profile: emptyProfile() }).data;
    expect(dark.theme.dark).toBe(true);
    expect(dark.theme.accent).toBe('#7c6cff');
    const light = newWebsiteProject({ title: 'S', templateId: 'lumen', profile: emptyProfile() }).data;
    expect(light.theme.dark).toBe(false);
  });

  it('seeds editable rich sections and renders them', () => {
    const d = newWebsiteProject({ title: 'S', templateId: 'cosmos', profile: emptyProfile() }).data;
    expect(d.stats?.length).toBeGreaterThan(0);
    expect(d.services?.length).toBeGreaterThan(0);
    expect(d.process?.length).toBeGreaterThan(0);
    expect(d.testimonials?.length).toBeGreaterThan(0);
    expect(d.skillBars?.length).toBeGreaterThan(0);
    expect(d.sections.some((s) => s.key === 'stats')).toBe(true);
    const html = renderPreviewHtml(d);
    expect(html).toContain('hero rhero');           // two-column hero
    expect(html).toContain('class="stat-strip"');  // stats
    expect(html).toContain('class="bars"');         // skill bars
    expect(html).toContain('class="svc-grid"');     // services
    expect(html).toContain('class="proc"');         // process timeline
    expect(html).toContain('class="quote-grid"');   // testimonials
    expect(html).toContain('rich');                 // body carries the rich flag
  });

  it('emits a colour skin for every rich template', () => {
    const css = buildCss(newWebsiteProject({ title: 'S', templateId: 'devfolio', profile: emptyProfile() }).data);
    for (const id of ['devfolio', 'nebula', 'cosmos', 'lumen', 'onyx']) {
      expect(css).toContain(`.site-${id}`);
    }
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

  it('renders a project image gallery and exports each image as an asset', () => {
    const d = newWebsiteProject({ title: 'S', templateId: 'standard', profile: emptyProfile() }).data;
    const cover = 'data:image/png;base64,Y292ZXI=';
    const g1 = 'data:image/png;base64,Zw==';
    const g2 = 'data:image/jpeg;base64,Zz0=';
    const project: PortfolioProject = {
      id: 'pf_test', title: 'Demo', summary: 's', description: 'd', role: 'r',
      tech: [], link: '', repo: '', demo: '', date: '', image: cover, gallery: [g1, g2],
    };
    d.projects = [project];
    d.sections = [{ key: 'projects', visible: true } as typeof d.sections[number]];

    const preview = renderPreviewHtml(d);
    expect(preview).toContain('class="gallery"');
    expect(preview).toContain(g1);
    expect(preview).toContain(g2);

    const files = generateSiteFiles(d, 'demo-site');
    const paths = files.map((f) => f.path);
    expect(paths).toContain('assets/project-pf_test.png');       // cover
    expect(paths).toContain('assets/project-pf_test-g1.png');    // gallery[0]
    expect(paths).toContain('assets/project-pf_test-g2.jpg');    // gallery[1] (jpeg→jpg)
    // The exported HTML links the asset files, not the data URLs.
    const html = files.find((f) => f.path === 'index.html')?.text ?? '';
    expect(html).toContain('assets/project-pf_test-g1.png');
    expect(html).not.toContain(g1);
  });

  it('ships a gallery lightbox (valid script + styles)', () => {
    const css = buildCss(newWebsiteProject({ title: 'S', templateId: 'standard', profile: emptyProfile() }).data);
    expect(css).toContain('.lb{');
    expect(css).toContain('.js .card .gallery img');

    const script = buildScript();
    expect(script).toContain("className='lb'");
    expect(script).toContain('.gallery img');
    // The emitted script must be syntactically valid JavaScript.
    expect(() => new Function(script)).not.toThrow();
  });
});
