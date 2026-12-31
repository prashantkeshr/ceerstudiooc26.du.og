import { describe, it, expect } from 'vitest';
import { isLikelyLinkedIn, buildLinkedInBlocks } from '../services/imports/linkedinImport';
import { buildContentFromExtraction, buildDocFromBlocks } from '../services/imports/docxImport';

describe('isLikelyLinkedIn', () => {
  it('detects a LinkedIn export by its profile URL', () => {
    expect(isLikelyLinkedIn('… www.linkedin.com/in/ada-lovelace …')).toBe(true);
    expect(isLikelyLinkedIn('a normal resume with no markers')).toBe(false);
  });
});

describe('buildLinkedInBlocks', () => {
  const main = [
    'Ada Lovelace',
    'Senior Software Engineer at Analytical Engines',
    'Summary',
    'Engineer with a focus on reliable systems.',
    'Experience',
    'Senior Software Engineer',
    'Analytical Engines',
    'January 2020 - Present (5 years)',
    'London, United Kingdom',
    'Led a rebuild cutting load time 70%.',
    'Education',
    'University of Cambridge',
    'BSc, Computer Science',
  ];
  const side = [
    'Contact',
    'ada@example.com',
    '+44 20 7946 0000 (Mobile)',
    'www.linkedin.com/in/ada-lovelace',
    'Top Skills',
    'TypeScript',
    'Distributed Systems',
    'Rust',
    'Languages',
    'English',
    'French',
  ];

  it('separates columns into clean, labeled blocks', () => {
    const { blocks } = buildLinkedInBlocks(main, side);
    const headings = blocks.filter((b) => b.kind === 'heading').map((b) => b.text);
    expect(headings).toContain('Summary');
    expect(headings).toContain('Experience');
    expect(headings).toContain('Education');
    expect(headings).toContain('Skills');
    expect(headings).toContain('Languages');
    // First blocks carry the name, headline and a contact line from the sidebar.
    expect(blocks[0]).toEqual({ kind: 'para', text: 'Ada Lovelace' });
    const contact = blocks.find((b) => b.text.includes('ada@example.com'));
    expect(contact?.text).toContain('+44 20 7946 0000');
    expect(contact?.text).toContain('linkedin.com/in/ada-lovelace');
  });

  it('reconstructs into a usable résumé via the shared pipeline', () => {
    const { blocks, warnings } = buildLinkedInBlocks(main, side);
    const content = buildContentFromExtraction(buildDocFromBlocks(blocks, warnings));
    expect(content.fullName).toBe('Ada Lovelace');
    expect(content.email).toBe('ada@example.com');
    expect(content.summary.toLowerCase()).toContain('reliable systems');
    expect(content.skills.flatMap((g) => g.skills).join(' ')).toContain('TypeScript');
  });
});
