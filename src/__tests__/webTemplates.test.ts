import { describe, it, expect } from 'vitest';
import { WEB_TEMPLATES, webLayout } from '../services/website/templates';
import { buildCss, buildScript, renderPreviewHtml, generateSiteFiles } from '../services/website/generate';
import { emptyProfile, newWebsiteProject } from '../core/models/factory';
import type { PortfolioProject } from '../core/models/types';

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
