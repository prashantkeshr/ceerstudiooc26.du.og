import type { CareerProfile, StarStory } from '../../core/models/types';

// Local STAR (Situation · Task · Action · Result) interview story bank. Stories
// live on the career profile; nothing leaves the browser. Pure helpers that take
// a profile and return a new profile, matching the persona/brand pattern.

function uid(): string {
  return `star_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function newStory(init: Partial<StarStory> = {}): StarStory {
  return { id: uid(), title: '', situation: '', task: '', action: '', result: '', tags: '', updatedAt: Date.now(), ...init };
}

export function addStory(profile: CareerProfile, story?: StarStory): CareerProfile {
  const s = story ?? newStory();
  return { ...profile, stories: [...(profile.stories ?? []), s], updatedAt: Date.now() };
}

export function updateStory(profile: CareerProfile, id: string, patch: Partial<StarStory>): CareerProfile {
  return {
    ...profile,
    stories: (profile.stories ?? []).map((s) => (s.id === id ? { ...s, ...patch, id: s.id, updatedAt: Date.now() } : s)),
    updatedAt: Date.now(),
  };
}

export function deleteStory(profile: CareerProfile, id: string): CareerProfile {
  return { ...profile, stories: (profile.stories ?? []).filter((s) => s.id !== id), updatedAt: Date.now() };
}

const trimDot = (s: string) => s.trim().replace(/[.\s]+$/, '');
const lcFirst = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s);
const ucFirst = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/**
 * Synthesise a concise, results-first résumé bullet from a story's Action and
 * Result — deterministic, no AI. Falls back gracefully when a field is empty.
 */
export function storyToBullet(story: StarStory): string {
  const action = trimDot(story.action);
  const result = trimDot(story.result);
  if (action && result) return `${ucFirst(action)}, ${lcFirst(result)}.`;
  if (action) return `${ucFirst(action)}.`;
  if (result) return `${ucFirst(result)}.`;
  return '';
}

/** A one-line preview for list display. */
export function storySummary(story: StarStory): string {
  const bits = [story.situation, story.task].map((s) => s.trim()).filter(Boolean);
  return bits.join(' — ').slice(0, 120);
}
