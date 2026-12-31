import { describe, it, expect } from 'vitest';
import { emptyProfile, newWebsiteProject } from '../core/models/factory';
import { buildCss, buildScript, buildBody } from '../services/website/generate';

function site() {
  return newWebsiteProject({ title: 'Site', templateId: 'standard', profile: emptyProfile() }).data;
}

describe('website motion', () => {
  it('emits reveal CSS for subtle (default) but not for none', () => {
    const d = site();
    expect(buildCss(d)).toContain('[data-reveal].is-visible');
    d.theme.motion = 'none';
    expect(buildCss(d)).not.toContain('is-visible');
  });

  it('adds hero keyframes only for the dynamic preset', () => {
    const d = site();
    d.theme.motion = 'dynamic';
    expect(buildCss(d)).toContain('@keyframes cs-rise');
  });

  it('gates all motion behind prefers-reduced-motion and the js class', () => {
    const d = site();
    const css = buildCss(d);
    expect(css).toContain('@media(prefers-reduced-motion:no-preference)');
    expect(css).toContain('.js [data-reveal]');
  });

  it('script enables js class and an IntersectionObserver', () => {
    const s = buildScript();
    expect(s).toContain("classList.add('js')");
    expect(s).toContain('IntersectionObserver');
  });

  it('marks the hero and sections with data-reveal', () => {
    const d = site();
    d.about = 'Hello there.';
    const body = buildBody(d, () => '');
    expect(body).toContain('class="hero" data-reveal');
    expect(body).toContain('<section data-reveal');
  });
});
