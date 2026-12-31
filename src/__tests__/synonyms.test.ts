import { describe, it, expect } from 'vitest';
import { synonymsOf, hasSynonyms } from '../services/quality/synonyms';
import { analyzeJobMatch } from '../services/quality/jobMatch';

describe('synonyms', () => {
  it('expands a term to its equivalents', () => {
    expect(synonymsOf('js').sort()).toEqual(['ecmascript', 'javascript', 'js']);
    expect(synonymsOf('kubernetes')).toContain('k8s');
  });
  it('reports terms with no synonyms plainly', () => {
    expect(synonymsOf('widgetry')).toEqual(['widgetry']);
    expect(hasSynonyms('widgetry')).toBe(false);
    expect(hasSynonyms('ml')).toBe(true);
  });
});

describe('job match with synonyms', () => {
  it('credits a résumé term via a job-description synonym', () => {
    const resume = 'Built scalable services in JavaScript and deployed on Kubernetes.';
    const jd = 'We need JS experience. JS is essential. Experience with k8s. k8s a must.';
    const r = analyzeJobMatch(resume, jd);
    const js = r.terms.find((t) => t.term === 'js');
    expect(js?.matched).toBe(true);
    expect(js?.via).toBe('javascript');
    const k8s = r.terms.find((t) => t.term === 'k8s');
    expect(k8s?.matched).toBe(true);
    expect(k8s?.via).toBe('kubernetes');
  });
});
