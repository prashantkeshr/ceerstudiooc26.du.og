import { describe, it, expect } from 'vitest';
import type { ResumeData } from '../core/models/types';
import { newResumeProject } from '../core/models/factory';
import { atsReport, reviewBullet } from '../services/quality/atsReport';

function sample(): ResumeData {
  const data = newResumeProject({ title: 'T', templateId: 'modern' }).data;
  Object.assign(data.content, { fullName: 'Ada Lovelace', title: 'Engineer', email: 'ada@example.com', phone: '555', location: 'London', summary: 'Reliable systems engineer with eight years shipping resilient web platforms end to end.' });
  data.content.experience = [{ id: 'e1', role: 'Engineer', company: 'X', location: 'Remote', start: '2020', end: '2024', current: false,
    bullets: ['Led a rebuild that cut load time from 4.1s to 1.3s.', 'Responsible for maintaining the dashboard'] }];
  data.content.skills = [{ id: 's1', name: 'Lang', skills: ['TypeScript'] }];
  return data;
}

describe('reviewBullet', () => {
  it('passes a strong, quantified, action-led bullet', () => {
    expect(reviewBullet('Led a rebuild that cut load time from 4.1s to 1.3s.')).toEqual([]);
  });
  it('flags a duty-phrase bullet with no metric', () => {
    const issues = reviewBullet('Responsible for maintaining the dashboard');
    expect(issues.some((i) => /duty phrase/i.test(i))).toBe(true);
    expect(issues.some((i) => /metric/i.test(i))).toBe(true);
  });
  it('flags first-person and weak verbs', () => {
    const issues = reviewBullet('I worked on various tasks');
    expect(issues.some((i) => /first-person/i.test(i))).toBe(true);
  });
});

describe('atsReport', () => {
  it('scores the 6-second check and counts quantified bullets', () => {
    const r = atsReport(sample());
    expect(r.heat.score).toBeGreaterThanOrEqual(80);
    expect(r.bulletStats.total).toBe(2);
    expect(r.bulletStats.quantified).toBe(1);
    expect(r.bullets).toHaveLength(1); // only the weak one is reported
    expect(r.xray.find((f) => /Email/.test(f.label))?.status).toBe('pass');
  });
  it('warns on two-column + photo layouts', () => {
    const data = sample();
    data.design.columns = 'two';
    data.design.showPhoto = true;
    const labels = atsReport(data).xray.filter((f) => f.status === 'warn').map((f) => f.label).join(' ');
    expect(labels).toMatch(/column/i);
    expect(labels).toMatch(/photo/i);
  });
});
