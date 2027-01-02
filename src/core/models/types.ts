// ---------------------------------------------------------------------------
// Universal Career Studio — shared data model
//
// Design principle: professional CONTENT is kept separate from document DESIGN.
// A CareerProfile is the master source of truth. Each ResumeProject holds its
// own editable copy of content (so tailoring one resume never mutates another)
// plus a template id and design tokens. Every list entry has a stable id so
// reordering, editing and (future) version comparison stay reliable.
// ---------------------------------------------------------------------------

export const SCHEMA_VERSION = 3;

export type ID = string;

export interface Link {
  id: ID;
  label: string;
  url: string;
}

export interface ExperienceEntry {
  id: ID;
  role: string;
  company: string;
  location: string;
  start: string;
  end: string;
  current: boolean;
  bullets: string[];
}

export interface EducationEntry {
  id: ID;
  degree: string;
  institution: string;
  location: string;
  start: string;
  end: string;
  details: string;
}

export interface SkillGroup {
  id: ID;
  name: string;
  skills: string[];
}

export interface ProjectEntry {
  id: ID;
  name: string;
  description: string;
  link: string;
  tech: string[];
}

export interface CertificationEntry {
  id: ID;
  name: string;
  issuer: string;
  date: string;
}

export interface CustomItem {
  id: ID;
  heading: string;
  subheading: string;
  date: string;
  bullets: string[];
}

export interface CustomSection {
  id: ID;
  title: string;
  items: CustomItem[];
}

/** The editable content shared in shape between the Career Profile and a resume. */
export interface ResumeContent {
  fullName: string;
  title: string;
  /** Optional profile photo as a data URL (shown when the design enables it). */
  photo?: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  links: Link[];
  summary: string;
  experience: ExperienceEntry[];
  education: EducationEntry[];
  skills: SkillGroup[];
  projects: ProjectEntry[];
  certifications: CertificationEntry[];
  customSections: CustomSection[];
}

/** A portfolio/case-study project, reusable across sites. */
export interface PortfolioProject {
  id: ID;
  title: string;
  summary: string;
  description: string;
  role: string;
  tech: string[];
  link: string;
  repo: string;
  demo: string;
  date: string;
  /** Optional cover image as a data URL (kept small; embedded in exports). */
  image: string;
  /** Extra screenshots/images as data URLs, shown as a gallery below the cover. */
  gallery?: string[];
}

/** A saved variant of the profile's content — e.g. a "Backend" or "Leadership"
 * persona — that can be loaded back over the live profile at any time. */
export interface PersonaKit {
  id: ID;
  name: string;
  savedAt: number;
  content: ResumeContent;
}

/** The master reusable profile. Structurally a superset of ResumeContent. */
export interface CareerProfile extends ResumeContent {
  id: ID;
  objective: string;
  portfolioProjects: PortfolioProject[];
  /** Optional shared brand identity, synced across all documents on demand. */
  brand?: BrandKit;
  /** Optional saved content variants the user can switch between. */
  personas?: PersonaKit[];
  /** Optional STAR interview stories, reusable across applications. */
  stories?: StarStory[];
  updatedAt: number;
}

// --- Design -------------------------------------------------------------

export type HeadingStyle = 'underline' | 'bar' | 'plain' | 'uppercase';

export interface ResumeDesign {
  accent: string;
  fontFamily: FontKey; // body font
  headingFont?: FontKey; // heading/name font (falls back to fontFamily)
  fontScale: number; // 0.85 – 1.15
  lineHeight: number; // 1.2 – 1.7
  sectionSpacing: number; // px between sections
  headingStyle: HeadingStyle;
  pageSize: 'a4' | 'letter';
  /** Layout override: 'single' column or 'two' columns (sidebar + main). */
  columns?: 'single' | 'two';
  /** Which section keys live in the sidebar when two-column. */
  sidebarSections?: string[];
  /** Side the sidebar sits on when two-column. */
  sidebarSide?: 'left' | 'right';
  // --- Per-element overrides (optional; fall back to sensible defaults) ---
  nameColor?: string;
  headingColor?: string; // section-title colour (defaults to accent)
  textColor?: string; // body text colour
  nameScale?: number; // 0.8 – 1.4
  headingScale?: number; // 0.8 – 1.3
  // --- Photo & dividers ---
  showPhoto?: boolean;
  photoShape?: 'circle' | 'rounded' | 'square';
  /** Photo box size in px (default ~92). */
  photoSize?: number;
  /** Which part of the photo shows, 0–100 on each axis (object-position). */
  photoPosX?: number;
  photoPosY?: number;
  /** Show a thin border/ring around the photo (default true). */
  photoBorder?: boolean;
  divider?: 'none' | 'line';
  /** Coloured band behind the header (single-column). */
  headerBand?: boolean;
}

export type FontKey =
  | 'inter' | 'plusJakarta' | 'arial' | 'verdana' | 'poppins' | 'montserrat' | 'sourceSans'
  | 'georgia' | 'times' | 'garamond' | 'lora' | 'merriweather' | 'robotoSlab'
  | 'playfair' | 'jetbrains' | 'noto';

/**
 * A small, shared brand identity (the "ThemeTokens" concept) that can be
 * defined once and synced across a user's resume, cover letter, portfolio and
 * website. It carries only cross-document brand attributes — colour, fonts,
 * page size and photo preferences — never content or per-document layout.
 */
export interface BrandKit {
  accent: string;
  headingFont: FontKey;
  bodyFont: FontKey;
  pageSize: 'a4' | 'letter';
  showPhoto: boolean;
  photoShape: 'circle' | 'rounded' | 'square';
}

// Built-in, reorderable sections. Custom sections are referenced by their id.
export type BuiltInSectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications';

/** A named, restorable snapshot of a resume's content + design at a point in time. */
export interface ResumeSnapshot {
  id: ID;
  name: string;
  createdAt: number;
  content: ResumeContent;
  templateId: string;
  design: ResumeDesign;
  sectionOrder: string[];
  hiddenSections: string[];
}

export interface ResumeData {
  content: ResumeContent;
  templateId: string;
  design: ResumeDesign;
  /** Order of section keys (built-in keys and custom-section ids). */
  sectionOrder: string[];
  /** Section keys/ids that are hidden from the rendered document. */
  hiddenSections: string[];
  /** Named version snapshots (schema v2+). */
  snapshots: ResumeSnapshot[];
  /** Pasted target job description, used by the local Job Match analyzer (optional). */
  jobTarget?: string;
}

// --- Project envelope ---------------------------------------------------

export type ProjectType = 'resume' | 'cover-letter' | 'portfolio' | 'website';

// --- Website builder ----------------------------------------------------

export type WebsiteSectionKey = 'about' | 'skills' | 'experience' | 'education' | 'projects' | 'contact' | 'stats' | 'services' | 'process' | 'testimonials';

/** A headline number shown in a stat strip, e.g. "4+" / "Years Experience". */
export interface WebsiteStat { value: string; label: string }
/** A service/offering card, e.g. "UI/UX Design" + a one-line description. */
export interface WebsiteService { title: string; desc: string }
/** A step in the "how I work" timeline. */
export interface WebsiteProcessStep { title: string; desc: string }
/** A client quote with attribution. */
export interface WebsiteTestimonial { quote: string; name: string; role: string }
/** A skill with a 0–100 proficiency level, rendered as a bar. */
export interface WebsiteSkillBar { name: string; level: number }

export interface WebsiteSectionCfg {
  key: WebsiteSectionKey;
  visible: boolean;
}

export interface WebsiteSEO {
  title: string;
  description: string;
  ogImage: string;
  favicon: string; // emoji or short text used to generate a favicon
}

export interface WebsiteData {
  templateId: string;
  theme: { accent: string; font: FontKey; dark: boolean; showPhoto?: boolean; motion?: 'none' | 'subtle' | 'dynamic' };
  hero: { headline: string; tagline: string; eyebrow?: string };
  about: string;
  sections: WebsiteSectionCfg[];
  /** Self-contained snapshot of the reusable content at creation (editable). */
  snapshot: ResumeContent;
  projects: PortfolioProject[];
  seo: WebsiteSEO;
  /** Optional rich-template content (stat strip, services, process, quotes,
   * skill bars). All editable; seeded with sensible defaults on creation. */
  stats?: WebsiteStat[];
  services?: WebsiteService[];
  process?: WebsiteProcessStep[];
  testimonials?: WebsiteTestimonial[];
  skillBars?: WebsiteSkillBar[];
}

export type WebsiteProject = ProjectEnvelope<WebsiteData> & { type: 'website' };

// --- STAR story bank ----------------------------------------------------

export interface StarStory {
  id: ID;
  title: string;
  situation: string;
  task: string;
  action: string;
  result: string;
  /** Comma-separated tags (role, competency…). */
  tags: string;
  updatedAt: number;
}

// --- Job application tracker --------------------------------------------

export type ApplicationStatus = 'saved' | 'applied' | 'interview' | 'offer' | 'rejected';

export interface JobApplication {
  id: ID;
  company: string;
  role: string;
  status: ApplicationStatus;
  link: string;
  location: string;
  /** Free-text salary / CTC note (e.g. "₹18 LPA", "$120k + equity"). */
  ctc: string;
  /** Date applied / target date, as a plain string. */
  appliedOn: string;
  notes: string;
  createdAt: number;
  updatedAt: number;
}

// --- Cover letters ------------------------------------------------------

export interface CoverLetterDesign {
  accent: string;
  fontFamily: FontKey;
  fontScale: number;
  lineHeight: number;
  pageSize: 'a4' | 'letter';
}

export interface CoverLetterData {
  design: CoverLetterDesign;
  sender: { name: string; title: string; email: string; phone: string; location: string; website: string };
  recipient: { name: string; title: string; company: string; address: string };
  date: string;
  subject: string;
  salutation: string;
  body: string[];
  closing: string;
  signature: string;
}

export type CoverLetterProject = ProjectEnvelope<CoverLetterData> & { type: 'cover-letter' };

// --- Image assets -------------------------------------------------------

export interface StoredAsset {
  id: ID;
  name: string;
  dataUrl: string;
  width: number;
  height: number;
  size: number; // bytes (approx, from the data URL)
  alt: string;
  createdAt: number;
}

export interface ProjectEnvelope<T = unknown> {
  id: ID;
  type: ProjectType;
  schemaVersion: number;
  title: string;
  createdAt: number;
  updatedAt: number;
  archived: boolean;
  data: T;
}

export type ResumeProject = ProjectEnvelope<ResumeData> & { type: 'resume' };

/** A full backup package the user can download and restore. */
export interface BackupPackage {
  kind: 'career-studio-backup';
  schemaVersion: number;
  exportedAt: number;
  profile: CareerProfile | null;
  projects: ProjectEnvelope[];
}
