import type { ResumeData, ResumeContent } from '../../core/models/types';
import { toPlainText } from '../../core/richtext/inline';

// Deterministic, 100% local résumé intelligence — no AI, nothing leaves the
// browser. Three lenses on a résumé:
//   • ATS X-Ray      — will an applicant tracking system parse it cleanly?
//   • 6-second check — what a recruiter grasps in a first glance.
//   • XYZ coach      — bullet-by-bullet: is each an "accomplished X (metric Y)
//                      by doing Z" statement, or a weak duty?
// Everything here is a guide for tailoring, never a guarantee of any outcome.

export type Status = 'pass' | 'warn' | 'fail';
export interface Finding { label: string; status: Status; detail?: string }
export interface BulletNote { where: string; text: string; issues: string[] }
export interface HeatItem { label: string; ok: boolean; detail?: string }
export interface AtsReport {
  xray: Finding[];
  heat: { score: number; items: HeatItem[] };
  bullets: BulletNote[];
  bulletStats: { total: number; quantified: number; weak: number };
}

const WEAK_OPENERS = [
  'responsible for', 'responsibilities included', 'duties included', 'worked on', 'worked with',
  'helped', 'assisted', 'participated in', 'involved in', 'tasked with', 'in charge of',
  'contributed to', 'handled', 'dealt with',
];

const STRONG_VERBS = new Set([
  'led', 'built', 'shipped', 'launched', 'designed', 'created', 'developed', 'implemented', 'drove',
  'increased', 'reduced', 'cut', 'grew', 'improved', 'delivered', 'owned', 'architected', 'automated',
  'migrated', 'scaled', 'optimized', 'optimised', 'launched', 'founded', 'managed', 'mentored', 'negotiated',
  'generated', 'saved', 'won', 'spearheaded', 'established', 'streamlined', 'accelerated', 'boosted',
  'eliminated', 'resolved', 'engineered', 'introduced', 'rebuilt', 'redesigned',
]);

const hasMetric = (t: string) => /\d|%|\$|€|£|₹|\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/i.test(t);
const firstWord = (t: string) => (t.trim().match(/^[a-z]+/i)?.[0] || '').toLowerCase();

function visibleSections(data: ResumeData): Set<string> {
  return new Set(data.sectionOrder.filter((k) => !data.hiddenSections.includes(k)));
}

/** Analyse one bullet; return the problems found (empty = a strong bullet). */
export function reviewBullet(raw: string): string[] {
  const t = toPlainText(raw).trim();
  const issues: string[] = [];
  if (!t) return issues;
  const lower = t.toLowerCase();
  if (WEAK_OPENERS.some((w) => lower.startsWith(w))) issues.push('Opens with a duty phrase — start with an action verb.');
  else if (!STRONG_VERBS.has(firstWord(t))) issues.push('Lead with a stronger action verb (Led, Built, Reduced…).');
  if (!hasMetric(t)) issues.push('Add a number or metric to show impact (%, $, time, scale).');
  const words = t.split(/\s+/).length;
  if (words > 34) issues.push('Long — tighten to one crisp line.');
  if (/\b(i|my|me)\b/i.test(t)) issues.push('Drop first-person ("I", "my") — résumé bullets are implied first-person.');
  return issues;
}

function atsXray(data: ResumeData, c: ResumeContent): Finding[] {
  const out: Finding[] = [];
  const vis = visibleSections(data);
  const email = c.email.trim();
  out.push(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)
    ? { label: 'Email is present and parseable', status: 'pass' }
    : { label: 'Add a valid email address', status: email ? 'warn' : 'fail', detail: email ? `"${email}" may not parse` : 'No email found' });
  out.push(c.phone.trim()
    ? { label: 'Phone number present', status: 'pass' }
    : { label: 'Add a phone number', status: 'warn' });
  for (const key of ['experience', 'education', 'skills'] as const) {
    const has = vis.has(key) && (c[key] as unknown[]).length > 0;
    out.push(has
      ? { label: `${key[0].toUpperCase()}${key.slice(1)} section present`, status: 'pass' }
      : { label: `Add a ${key} section`, status: key === 'skills' ? 'warn' : 'fail', detail: 'ATS looks for standard headings' });
  }
  out.push(data.design.columns === 'two'
    ? { label: 'Two-column layout', status: 'warn', detail: 'Some ATS read columns out of order. The .pdf / .docx exports are single-column and safe.' }
    : { label: 'Single-column layout (ATS-safe reading order)', status: 'pass' });
  out.push(data.design.showPhoto
    ? { label: 'Profile photo enabled', status: 'warn', detail: 'Photos can confuse some parsers and invite bias screening in the US/UK.' }
    : { label: 'No photo (safest for ATS & many markets)', status: 'pass' });
  const missingDates = c.experience.filter((e) => !e.start.trim()).length;
  if (c.experience.length) out.push(missingDates
    ? { label: `${missingDates} role(s) missing a start date`, status: 'warn' }
    : { label: 'All roles have dates', status: 'pass' });
  return out;
}

function heatCheck(c: ResumeContent): { score: number; items: HeatItem[] } {
  const topBullet = c.experience[0]?.bullets.find((b) => b.trim());
  const sumWords = toPlainText(c.summary).trim().split(/\s+/).filter(Boolean).length;
  const items: HeatItem[] = [
    { label: 'Name stands out', ok: !!c.fullName.trim() },
    { label: 'Clear target title', ok: !!c.title.trim(), detail: c.title.trim() ? undefined : 'Add a headline role (e.g. "Senior Data Analyst")' },
    { label: 'Punchy summary (15–60 words)', ok: sumWords >= 15 && sumWords <= 60, detail: sumWords === 0 ? 'No summary' : `${sumWords} words` },
    { label: 'First bullet shows measurable impact', ok: !!topBullet && hasMetric(topBullet), detail: topBullet ? undefined : 'No experience bullets yet' },
    { label: 'Contactable at a glance', ok: !!c.email.trim() && (!!c.phone.trim() || !!c.location.trim()) },
    { label: 'Has a skills section', ok: c.skills.length > 0 },
  ];
  const score = Math.round((items.filter((i) => i.ok).length / items.length) * 100);
  return { score, items };
}

export function atsReport(data: ResumeData): AtsReport {
  const c = data.content;
  const bullets: BulletNote[] = [];
  let total = 0, quantified = 0, weak = 0;
  const scan = (where: string, list: string[]) => {
    for (const b of list) {
      const t = toPlainText(b).trim();
      if (!t) continue;
      total++;
      if (hasMetric(t)) quantified++;
      const issues = reviewBullet(b);
      if (issues.length) { weak++; bullets.push({ where, text: t, issues }); }
    }
  };
  for (const e of c.experience) scan(e.role || e.company || 'Experience', e.bullets);
  for (const cs of c.customSections) for (const it of cs.items) scan(it.heading || cs.title, it.bullets);

  return { xray: atsXray(data, c), heat: heatCheck(c), bullets, bulletStats: { total, quantified, weak } };
}
