import type { CareerProfile, PersonaKit, ResumeContent } from '../../core/models/types';
import { contentFromProfile } from '../../core/models/factory';

// ---------------------------------------------------------------------------
// Persona Kits — saved variants of the profile's *content* (one master profile,
// many tailored personas: e.g. "Backend", "Leadership", "Frontend"). Only the
// résumé-content fields are captured; brand, portfolio and the persona list
// itself are never touched, so switching personas is non-destructive to them.
// ---------------------------------------------------------------------------

function uid(): string {
  return `persona_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Add a new persona capturing the profile's current content. */
export function savePersona(profile: CareerProfile, name: string): CareerProfile {
  const persona: PersonaKit = { id: uid(), name: name.trim() || 'Untitled persona', savedAt: Date.now(), content: contentFromProfile(profile) };
  return { ...profile, personas: [...(profile.personas ?? []), persona] };
}

/** Overwrite an existing persona with the profile's current content. */
export function updatePersona(profile: CareerProfile, id: string): CareerProfile {
  const content = contentFromProfile(profile);
  return { ...profile, personas: (profile.personas ?? []).map((p) => (p.id === id ? { ...p, content, savedAt: Date.now() } : p)) };
}

export function renamePersona(profile: CareerProfile, id: string, name: string): CareerProfile {
  return { ...profile, personas: (profile.personas ?? []).map((p) => (p.id === id ? { ...p, name: name.trim() || p.name } : p)) };
}

export function deletePersona(profile: CareerProfile, id: string): CareerProfile {
  return { ...profile, personas: (profile.personas ?? []).filter((p) => p.id !== id) };
}

/** Load a persona's content over the live profile (content fields only). */
export function applyPersona(profile: CareerProfile, id: string): CareerProfile {
  const persona = (profile.personas ?? []).find((p) => p.id === id);
  if (!persona) return profile;
  const content: ResumeContent = structuredClone(persona.content);
  // Spread the content fields over the profile; keep id/objective/portfolio/brand/personas.
  return { ...profile, ...content };
}
