import { describe, it, expect } from 'vitest';
import type { BrandKit, ProjectEnvelope, ResumeData, CoverLetterData, WebsiteData } from '../core/models/types';
import { applyBrandToProject, brandOf, isBrandable, DEFAULT_BRAND } from '../services/brand/brand';

const brand: BrandKit = {
  accent: '#db2777', headingFont: 'playfair', bodyFont: 'lora',
  pageSize: 'letter', showPhoto: true, photoShape: 'square',
};

function resume(): ProjectEnvelope {
  const data = {
    content: { fullName: 'Ada Lovelace', summary: 'Pioneer', experience: [], education: [], skills: [], projects: [], certifications: [], customSections: [], title: '', email: '', phone: '', location: '', website: '', links: [], photo: '' },
    templateId: 'modern',
    design: { accent: '#2563eb', fontFamily: 'inter', headingFont: 'inter', fontScale: 1, lineHeight: 1.45, sectionSpacing: 16, headingStyle: 'bar', pageSize: 'a4', showPhoto: false, photoShape: 'circle' },
    sectionOrder: ['summary'], hiddenSections: [], snapshots: [],
  } as unknown as ResumeData;
  return { id: 'r1', type: 'resume', schemaVersion: 3, title: 'R', createdAt: 0, updatedAt: 0, archived: false, data } as ProjectEnvelope;
}

describe('brand kit', () => {
  it('brandOf falls back to defaults when no brand set', () => {
    expect(brandOf({ brand: undefined } as never)).toEqual(DEFAULT_BRAND);
  });

  it('applies brand to a resume design without touching content', () => {
    const p = resume();
    const before = JSON.stringify((p.data as ResumeData).content);
    const out = applyBrandToProject(p, brand).data as ResumeData;
    expect(out.design.accent).toBe('#db2777');
    expect(out.design.fontFamily).toBe('lora');
    expect(out.design.headingFont).toBe('playfair');
    expect(out.design.pageSize).toBe('letter');
    expect(out.design.showPhoto).toBe(true);
    expect(out.design.photoShape).toBe('square');
    // Content is untouched, and the template/layout fields are preserved.
    expect(JSON.stringify(out.content)).toBe(before);
    expect(out.templateId).toBe('modern');
    expect(out.design.headingStyle).toBe('bar');
    expect(out.sectionOrder).toEqual(['summary']);
  });

  it('maps brand onto cover-letter and website shapes', () => {
    const cl = { id: 'c1', type: 'cover-letter', schemaVersion: 3, title: 'C', createdAt: 0, updatedAt: 0, archived: false,
      data: { design: { accent: '#000', fontFamily: 'georgia', fontScale: 1, lineHeight: 1.5, pageSize: 'a4' } } as CoverLetterData } as ProjectEnvelope;
    const web = { id: 'w1', type: 'website', schemaVersion: 3, title: 'W', createdAt: 0, updatedAt: 0, archived: false,
      data: { theme: { accent: '#000', font: 'inter', dark: true } } as unknown as WebsiteData } as ProjectEnvelope;

    const clOut = applyBrandToProject(cl, brand).data as CoverLetterData;
    expect(clOut.design.accent).toBe('#db2777');
    expect(clOut.design.fontFamily).toBe('lora');
    expect(clOut.design.pageSize).toBe('letter');

    const webOut = applyBrandToProject(web, brand).data as WebsiteData;
    expect(webOut.theme.accent).toBe('#db2777');
    expect(webOut.theme.font).toBe('lora');
    expect(webOut.theme.showPhoto).toBe(true);
    expect(webOut.theme.dark).toBe(true); // unrelated theme field preserved
  });

  it('isBrandable only matches document types with a design/theme', () => {
    expect(isBrandable(resume())).toBe(true);
    expect(isBrandable({ type: 'asset' } as never)).toBe(false);
  });
});
