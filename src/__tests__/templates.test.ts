import { describe, it, expect } from 'vitest';
import { TEMPLATES, getTemplate } from '../features/resume-studio/templates/registry';

describe('resume template registry', () => {
  it('offers at least 28 templates with unique ids', () => {
    expect(TEMPLATES.length).toBeGreaterThanOrEqual(28);
    const ids = TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every template has the fields the renderer needs', () => {
    for (const t of TEMPLATES) {
      expect(t.name.length).toBeGreaterThan(0);
      expect(t.description.length).toBeGreaterThan(0);
      expect(['single', 'sidebar']).toContain(t.layout);
      expect(t.defaults.accent).toMatch(/^#[0-9a-f]{3,8}$/i);
      expect(t.defaults.font.length).toBeGreaterThan(0);
    }
  });

  it('every base reference points at a real template id', () => {
    const ids = new Set(TEMPLATES.map((t) => t.id));
    for (const t of TEMPLATES) {
      if (t.base) expect(ids.has(t.base)).toBe(true);
    }
  });

  it('getTemplate falls back gracefully for an unknown id', () => {
    expect(getTemplate('does-not-exist')).toBeTruthy();
    expect(getTemplate('spotlight').id).toBe('spotlight');
  });
});
