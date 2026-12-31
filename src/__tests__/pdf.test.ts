import { describe, it, expect } from 'vitest';
import type { ResumeData } from '../core/models/types';
import { newResumeProject } from '../core/models/factory';
import { resumeToPdf } from '../services/exports/pdf';

function sample(summary: string): ResumeData {
  const data = newResumeProject({ title: 'Test', templateId: 'modern' }).data;
  data.content.fullName = 'Ada Lovelace';
  data.content.title = 'Software Engineer';
  data.content.email = 'ada@example.com';
  data.content.summary = summary;
  data.content.experience = [{
    id: 'e1', role: 'Senior Engineer', company: 'Analytical Engines',
    location: 'London', start: '2019', end: '2024', current: false,
    bullets: ['Shipped a **bold** feature used by thousands.', 'Mentored *several* engineers.'],
  }];
  data.content.skills = [{ id: 's1', name: 'Languages', skills: ['TypeScript', 'Rust'] }];
  data.sectionOrder = ['summary', 'experience', 'skills'];
  data.hiddenSections = [];
  return data;
}

const head = (b: Uint8Array) => new TextDecoder().decode(b.slice(0, 5));

describe('vector PDF export', () => {
  it('produces a valid, non-trivial PDF from Latin content', async () => {
    const { bytes, droppedNonLatin } = await resumeToPdf(sample('Reliable systems, end to end.'));
    expect(head(bytes)).toBe('%PDF-');
    expect(bytes.length).toBeGreaterThan(1000);
    expect(droppedNonLatin).toBe(false);
  });

  it('flags dropped characters for non-Latin (e.g. Hindi) content', async () => {
    const { bytes, droppedNonLatin } = await resumeToPdf(sample('करियर स्टूडियो — résumé'));
    expect(head(bytes)).toBe('%PDF-'); // still generates (Latin parts kept)
    expect(droppedNonLatin).toBe(true);
  });

  it('honours Letter page size', async () => {
    const data = sample('Hello');
    data.design.pageSize = 'letter';
    const { bytes } = await resumeToPdf(data);
    expect(head(bytes)).toBe('%PDF-');
  });
});
