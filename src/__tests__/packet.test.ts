import { describe, it, expect } from 'vitest';
import { packetBase } from '../services/packet/packet';

describe('packetBase (ATS-friendly filename stem)', () => {
  it('joins name and role with underscores, no spaces', () => {
    expect(packetBase('Avery Sample', 'Senior Software Engineer')).toBe('Avery_Sample_Senior_Software_Engineer');
  });

  it('uses the name alone when no role is given', () => {
    expect(packetBase('Avery Sample')).toBe('Avery_Sample');
  });

  it('strips unsafe characters', () => {
    expect(packetBase('Jo/hn D@e', 'C++ Dev')).toBe('Jo_hn_D_e_C_Dev');
  });

  it('falls back when empty', () => {
    expect(packetBase('')).toBe('Career');
  });
});
