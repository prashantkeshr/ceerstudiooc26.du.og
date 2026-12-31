import { describe, it, expect } from 'vitest';
import { newApplication, trackerStats, groupByStatus, STATUSES } from '../services/tracker/applications';

describe('job application tracker', () => {
  it('creates an application with sane defaults and a unique id', () => {
    const a = newApplication({ company: 'Acme' });
    const b = newApplication({ company: 'Beta' });
    expect(a.company).toBe('Acme');
    expect(a.status).toBe('saved');
    expect(a.id).not.toBe(b.id);
    expect(a.createdAt).toBeGreaterThan(0);
  });

  it('computes pipeline stats and response rate', () => {
    const apps = [
      newApplication({ status: 'applied' }),
      newApplication({ status: 'applied' }),
      newApplication({ status: 'interview' }),
      newApplication({ status: 'offer' }),
      newApplication({ status: 'rejected' }),
      newApplication({ status: 'saved' }),
    ];
    const s = trackerStats(apps);
    expect(s.total).toBe(6);
    expect(s.byStatus.applied).toBe(2);
    expect(s.offers).toBe(1);
    expect(s.active).toBe(5); // all but the one rejected
    // responded (interview+offer=2) / appliedOrFurther (applied2+interview1+offer1+rejected1=5) = 40%
    expect(s.responseRate).toBe(40);
  });

  it('groups by status in canonical order', () => {
    const groups = groupByStatus([newApplication({ status: 'offer' }), newApplication({ status: 'saved' })]);
    expect(groups.map((g) => g.status)).toEqual(STATUSES.map((s) => s.key));
    expect(groups.find((g) => g.status === 'offer')!.items).toHaveLength(1);
    expect(groups.find((g) => g.status === 'saved')!.items).toHaveLength(1);
  });

  it('reports a zero response rate with nothing applied', () => {
    expect(trackerStats([newApplication({ status: 'saved' })]).responseRate).toBe(0);
  });
});
