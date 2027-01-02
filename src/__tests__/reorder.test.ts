import { describe, it, expect } from 'vitest';
import { moveBefore } from '../features/resume-studio/ResumePreview';

describe('moveBefore (drag-to-reorder sections)', () => {
  const base = ['summary', 'experience', 'education', 'skills', 'projects'];

  it('moves a later section to just before an earlier one', () => {
    expect(moveBefore(base, 'skills', 'experience')).toEqual(['summary', 'skills', 'experience', 'education', 'projects']);
  });

  it('moves an earlier section down to before a later one', () => {
    expect(moveBefore(base, 'summary', 'projects')).toEqual(['experience', 'education', 'skills', 'summary', 'projects']);
  });

  it('is a no-op when dropping onto itself', () => {
    expect(moveBefore(base, 'skills', 'skills')).toEqual(base);
  });

  it('keeps the list intact when the target is unknown', () => {
    expect(moveBefore(base, 'skills', 'nope')).toEqual(base);
  });

  it('preserves every key (no loss or duplication)', () => {
    const out = moveBefore(base, 'education', 'summary');
    expect([...out].sort()).toEqual([...base].sort());
  });
});
