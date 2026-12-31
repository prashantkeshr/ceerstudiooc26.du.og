import { describe, it, expect } from 'vitest';
import { emptyProfile } from '../core/models/factory';
import { savePersona, updatePersona, deletePersona, renamePersona, applyPersona } from '../services/persona/persona';

describe('persona kits', () => {
  it('saves the current content as a named persona', () => {
    let p = emptyProfile();
    p.fullName = 'Ada';
    p.summary = 'Backend engineer';
    p = savePersona(p, 'Backend');
    expect(p.personas).toHaveLength(1);
    expect(p.personas![0].name).toBe('Backend');
    expect(p.personas![0].content.summary).toBe('Backend engineer');
  });

  it('loads a persona over the live content but keeps brand/portfolio/personas', () => {
    let p = emptyProfile();
    p.summary = 'A';
    p.brand = { accent: '#111', headingFont: 'inter', bodyFont: 'inter', pageSize: 'a4', showPhoto: false, photoShape: 'circle' };
    p = savePersona(p, 'First');          // persona content = summary 'A'
    p.summary = 'B';                       // live content changes
    p = applyPersona(p, p.personas![0].id); // load 'First' → summary back to 'A'
    expect(p.summary).toBe('A');
    expect(p.brand?.accent).toBe('#111');  // brand preserved
    expect(p.personas).toHaveLength(1);    // persona list preserved
  });

  it('updates, renames and deletes personas', () => {
    let p = savePersona(emptyProfile(), 'X');
    const id = p.personas![0].id;
    p.summary = 'updated';
    p = updatePersona(p, id);
    expect(p.personas![0].content.summary).toBe('updated');
    p = renamePersona(p, id, 'Y');
    expect(p.personas![0].name).toBe('Y');
    p = deletePersona(p, id);
    expect(p.personas).toHaveLength(0);
  });
});
