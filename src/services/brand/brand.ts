import type {
  BrandKit, CareerProfile, CoverLetterData, ProjectEnvelope, ResumeData, WebsiteData,
} from '../../core/models/types';

// ---------------------------------------------------------------------------
// Brand Kit ("sync brand style across all documents"). A single brand identity
// — accent colour, heading/body fonts, page size, photo preferences — that can
// be applied to every document type. It touches only design/theme fields, never
// content or per-document layout (columns, section order, headingStyle), so
// syncing can never lose a user's words or wreck a template's structure.
// ---------------------------------------------------------------------------

export const DEFAULT_BRAND: BrandKit = {
  accent: '#2563eb',
  headingFont: 'plusJakarta',
  bodyFont: 'inter',
  pageSize: 'a4',
  showPhoto: false,
  photoShape: 'circle',
};

/** Seed a brand from a profile's existing brand, or sensible defaults. */
export function brandOf(profile: CareerProfile): BrandKit {
  return { ...DEFAULT_BRAND, ...(profile.brand ?? {}) };
}

export function applyBrandToResumeDesign(design: ResumeData['design'], b: BrandKit): ResumeData['design'] {
  return {
    ...design,
    accent: b.accent,
    fontFamily: b.bodyFont,
    headingFont: b.headingFont,
    pageSize: b.pageSize,
    showPhoto: b.showPhoto,
    photoShape: b.photoShape,
  };
}

export function applyBrandToCoverLetterDesign(design: CoverLetterData['design'], b: BrandKit): CoverLetterData['design'] {
  return { ...design, accent: b.accent, fontFamily: b.bodyFont, pageSize: b.pageSize };
}

export function applyBrandToWebsiteTheme(theme: WebsiteData['theme'], b: BrandKit): WebsiteData['theme'] {
  return { ...theme, accent: b.accent, font: b.bodyFont, showPhoto: b.showPhoto };
}

/**
 * Return a copy of a project with the brand applied to its design/theme.
 * Resume/cover-letter/website only; any other type is returned unchanged.
 */
export function applyBrandToProject(p: ProjectEnvelope, b: BrandKit): ProjectEnvelope {
  if (p.type === 'resume') {
    const data = p.data as ResumeData;
    return { ...p, data: { ...data, design: applyBrandToResumeDesign(data.design, b) }, updatedAt: Date.now() };
  }
  if (p.type === 'cover-letter') {
    const data = p.data as CoverLetterData;
    return { ...p, data: { ...data, design: applyBrandToCoverLetterDesign(data.design, b) }, updatedAt: Date.now() };
  }
  if (p.type === 'website') {
    const data = p.data as WebsiteData;
    return { ...p, data: { ...data, theme: applyBrandToWebsiteTheme(data.theme, b) }, updatedAt: Date.now() };
  }
  return p;
}

/** Document types the brand can be applied to. */
export function isBrandable(p: ProjectEnvelope): boolean {
  return p.type === 'resume' || p.type === 'cover-letter' || p.type === 'website';
}
