import type {
  CareerProfile,
  CoverLetterData,
  CoverLetterProject,
  PortfolioProject,
  ResumeContent,
  ResumeData,
  ResumeDesign,
  ResumeProject,
  WebsiteData,
  WebsiteProject,
  WebsiteSectionCfg,
  WebsiteStat,
  WebsiteService,
  WebsiteProcessStep,
  WebsiteTestimonial,
  WebsiteSkillBar,
} from './types';
import { SCHEMA_VERSION } from './types';
import { webTemplate } from '../../services/website/templates';

/** Stable, collision-resistant id. Uses crypto.randomUUID when available. */
export function uid(prefix = 'id'): string {
  const g = globalThis.crypto;
  if (g && typeof g.randomUUID === 'function') return `${prefix}_${g.randomUUID()}`;
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function emptyContent(): ResumeContent {
  return {
    fullName: '',
    title: '',
    email: '',
    phone: '',
    location: '',
    website: '',
    links: [],
    summary: '',
    experience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
    customSections: [],
  };
}

export function emptyProfile(): CareerProfile {
  return {
    ...emptyContent(),
    id: 'primary',
    objective: '',
    portfolioProjects: [],
    updatedAt: Date.now(),
  };
}

export function emptyPortfolioProject(): PortfolioProject {
  return { id: uid('pf'), title: '', summary: '', description: '', role: '', tech: [], link: '', repo: '', demo: '', date: '', image: '' };
}

export function defaultDesign(): ResumeDesign {
  return {
    accent: '#2563eb',
    fontFamily: 'inter',
    headingFont: 'inter',
    fontScale: 1,
    lineHeight: 1.45,
    sectionSpacing: 20,
    headingStyle: 'bar',
    pageSize: 'a4',
    columns: 'single',
    sidebarSections: ['skills'],
    sidebarSide: 'left',
    showPhoto: false,
    photoShape: 'circle',
    divider: 'none',
  };
}

export const DEFAULT_SECTION_ORDER: string[] = [
  'summary',
  'experience',
  'education',
  'skills',
  'projects',
  'certifications',
];

/** Build resume content from a profile (a snapshot the resume then owns). */
export function contentFromProfile(profile: CareerProfile): ResumeContent {
  const {
    fullName, title, photo, email, phone, location, website, links, summary,
    experience, education, skills, projects, certifications, customSections,
  } = profile;
  // Deep clone so the resume cannot mutate the profile (or vice versa).
  return structuredClone({
    fullName, title, photo, email, phone, location, website, links, summary,
    experience, education, skills, projects, certifications, customSections,
  });
}

export const DEFAULT_WEBSITE_SECTIONS: WebsiteSectionCfg[] = [
  { key: 'about', visible: true },
  { key: 'skills', visible: true },
  { key: 'experience', visible: true },
  { key: 'projects', visible: true },
  { key: 'education', visible: true },
  { key: 'contact', visible: true },
];

/** Full portfolio-landing order for rich templates. */
export const RICH_WEBSITE_SECTIONS: WebsiteSectionCfg[] = [
  { key: 'about', visible: true },
  { key: 'stats', visible: true },
  { key: 'skills', visible: true },
  { key: 'services', visible: true },
  { key: 'projects', visible: true },
  { key: 'process', visible: true },
  { key: 'testimonials', visible: true },
  { key: 'experience', visible: true },
  { key: 'education', visible: true },
  { key: 'contact', visible: true },
];

/** Earliest 4-digit year found across experience start dates, as a span to now. */
function yearsOfExperience(profile: CareerProfile): number | null {
  const years = (profile.experience ?? [])
    .map((e) => { const m = /(19|20)\d{2}/.exec(e.start || ''); return m ? parseInt(m[0], 10) : NaN; })
    .filter((n) => Number.isFinite(n));
  if (!years.length) return null;
  const span = new Date().getFullYear() - Math.min(...years);
  return span > 0 ? span : null;
}

/** Sensible, fully-editable defaults for the rich sections. */
export function defaultWebsiteStats(profile: CareerProfile): WebsiteStat[] {
  const yrs = yearsOfExperience(profile);
  const projN = (profile.portfolioProjects ?? []).length;
  return [
    { value: yrs ? `${yrs}+` : '3+', label: 'Years Experience' },
    { value: projN ? `${projN}+` : '20+', label: 'Projects Completed' },
    { value: '30+', label: 'Happy Clients' },
    { value: '100%', label: 'Client Satisfaction' },
  ];
}
export function defaultWebsiteServices(): WebsiteService[] {
  return [
    { title: 'Web Development', desc: 'Fast, accessible, responsive websites and web apps built to last.' },
    { title: 'UI / UX Design', desc: 'Clean, user-friendly interfaces from wireframe to polished product.' },
    { title: 'Consulting', desc: 'Guidance on architecture, performance and engineering best practices.' },
  ];
}
export function defaultWebsiteProcess(): WebsiteProcessStep[] {
  return [
    { title: 'Discover', desc: 'Understand the goals, requirements and project scope.' },
    { title: 'Plan', desc: 'Architecture, tech stack and a clear delivery roadmap.' },
    { title: 'Design', desc: 'Wireframes and a polished, on-brand user interface.' },
    { title: 'Develop', desc: 'Clean, efficient and well-tested code.' },
    { title: 'Test', desc: 'Cross-browser, performance and accessibility checks.' },
    { title: 'Deploy', desc: 'Ship to production and monitor for a smooth launch.' },
  ];
}
export function defaultWebsiteTestimonials(): WebsiteTestimonial[] {
  return [
    { quote: 'A true professional — delivered high-quality work on time with outstanding attention to detail.', name: 'Client Name', role: 'Role · Company' },
  ];
}
export function defaultWebsiteSkillBars(content: ResumeContent): WebsiteSkillBar[] {
  const names = (content.skills ?? []).flatMap((g) => g.skills).filter(Boolean).slice(0, 8);
  if (names.length) return names.map((name) => ({ name, level: 85 }));
  return [
    { name: 'HTML & CSS', level: 92 }, { name: 'JavaScript', level: 88 },
    { name: 'React', level: 85 }, { name: 'TypeScript', level: 82 },
  ];
}

export function newWebsiteProject(opts: {
  title: string;
  templateId: string;
  profile: CareerProfile;
}): WebsiteProject {
  const now = Date.now();
  const content = contentFromProfile(opts.profile);
  const tpl = webTemplate(opts.templateId);
  const rich = !!tpl?.rich;
  const data: WebsiteData = {
    templateId: opts.templateId,
    theme: { accent: tpl?.accent ?? '#2563eb', font: 'inter', dark: tpl?.dark ?? false, motion: 'subtle', showPhoto: rich },
    hero: {
      headline: opts.profile.fullName ? `Hi, I’m ${opts.profile.fullName.split(' ')[0]}.` : 'Hi, I’m …',
      tagline: opts.profile.title || 'Your professional tagline',
      eyebrow: opts.profile.title || 'Available for work',
    },
    about: opts.profile.summary || '',
    sections: structuredClone(rich ? RICH_WEBSITE_SECTIONS : DEFAULT_WEBSITE_SECTIONS),
    snapshot: content,
    projects: structuredClone(opts.profile.portfolioProjects ?? []),
    seo: {
      title: [opts.profile.fullName, opts.profile.title].filter(Boolean).join(' — ') || 'My personal website',
      description: (opts.profile.summary || '').slice(0, 155),
      ogImage: '',
      favicon: (opts.profile.fullName || '•').trim().charAt(0).toUpperCase() || '•',
    },
    stats: defaultWebsiteStats(opts.profile),
    services: defaultWebsiteServices(),
    process: defaultWebsiteProcess(),
    testimonials: defaultWebsiteTestimonials(),
    skillBars: defaultWebsiteSkillBars(content),
  };
  return {
    id: uid('web'),
    type: 'website',
    schemaVersion: SCHEMA_VERSION,
    title: opts.title || 'Untitled website',
    createdAt: now,
    updatedAt: now,
    archived: false,
    data,
  };
}

export function newCoverLetterProject(opts: { title: string; profile: CareerProfile }): CoverLetterProject {
  const now = Date.now();
  const p = opts.profile;
  const data: CoverLetterData = {
    design: { accent: '#2563eb', fontFamily: 'georgia', fontScale: 1, lineHeight: 1.5, pageSize: 'a4' },
    sender: { name: p.fullName, title: p.title, email: p.email, phone: p.phone, location: p.location, website: p.website },
    recipient: { name: '', title: 'Hiring Manager', company: '', address: '' },
    date: new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }),
    subject: '',
    salutation: 'Dear Hiring Manager,',
    body: [
      'I am writing to express my interest in the [role] position at [company].',
      '',
      '',
    ],
    closing: 'Sincerely,',
    signature: p.fullName,
  };
  return {
    id: uid('cl'),
    type: 'cover-letter',
    schemaVersion: SCHEMA_VERSION,
    title: opts.title || 'Untitled cover letter',
    createdAt: now,
    updatedAt: now,
    archived: false,
    data,
  };
}

export function newResumeProject(opts: {
  title: string;
  templateId: string;
  content?: ResumeContent;
}): ResumeProject {
  const now = Date.now();
  const data: ResumeData = {
    content: opts.content ?? emptyContent(),
    templateId: opts.templateId,
    design: defaultDesign(),
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    hiddenSections: [],
    snapshots: [],
  };
  return {
    id: uid('prj'),
    type: 'resume',
    schemaVersion: SCHEMA_VERSION,
    title: opts.title || 'Untitled resume',
    createdAt: now,
    updatedAt: now,
    archived: false,
    data,
  };
}
