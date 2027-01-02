import { describe, it, expect } from 'vitest';
import { emptyProfile } from '../core/models/factory';
import { newStory, addStory, updateStory, deleteStory, storyToBullet, storySummary } from '../services/star/star';

describe('STAR story bank', () => {
  it('adds, updates and deletes stories immutably on the profile', () => {
    const p0 = emptyProfile();
    const s = newStory({ title: 'Cut load time' });
    const p1 = addStory(p0, s);
    expect(p0.stories ?? []).toHaveLength(0); // original untouched
    expect(p1.stories).toHaveLength(1);

    const p2 = updateStory(p1, s.id, { result: 'cut load time 70%' });
    expect(p2.stories![0].result).toBe('cut load time 70%');
    expect(p2.stories![0].id).toBe(s.id);

    const p3 = deleteStory(p2, s.id);
    expect(p3.stories).toHaveLength(0);
  });

  it('synthesises a results-first bullet from action + result', () => {
    const s = newStory({ action: 'led the dashboard rebuild', result: 'cutting load time 70%.' });
    expect(storyToBullet(s)).toBe('Led the dashboard rebuild, cutting load time 70%.');
  });

  it('falls back gracefully when a field is missing', () => {
    expect(storyToBullet(newStory({ action: 'shipped the API' }))).toBe('Shipped the API.');
    expect(storyToBullet(newStory({ result: 'revenue doubled' }))).toBe('Revenue doubled.');
    expect(storyToBullet(newStory())).toBe('');
  });

  it('builds a short summary from situation and task', () => {
    const s = newStory({ situation: 'Legacy app was slow', task: 'Own the rewrite' });
    expect(storySummary(s)).toBe('Legacy app was slow — Own the rewrite');
  });
});
