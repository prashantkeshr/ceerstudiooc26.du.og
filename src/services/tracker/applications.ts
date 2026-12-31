import type { ApplicationStatus, JobApplication } from '../../core/models/types';

// Local, deterministic job-application tracker helpers. Applications live in
// IndexedDB (see core/storage/db.ts); nothing leaves the browser.

export const STATUSES: { key: ApplicationStatus; label: string; color: string }[] = [
  { key: 'saved', label: 'Saved', color: '#64748b' },
  { key: 'applied', label: 'Applied', color: '#2563eb' },
  { key: 'interview', label: 'Interviewing', color: '#7c3aed' },
  { key: 'offer', label: 'Offer', color: '#15803d' },
  { key: 'rejected', label: 'Closed', color: '#b91c1c' },
];

export const STATUS_LABEL: Record<ApplicationStatus, string> = Object.fromEntries(
  STATUSES.map((s) => [s.key, s.label]),
) as Record<ApplicationStatus, string>;

export function statusColor(status: ApplicationStatus): string {
  return STATUSES.find((s) => s.key === status)?.color ?? '#64748b';
}

export function newApplication(init: Partial<JobApplication> = {}): JobApplication {
  const now = Date.now();
  return {
    id: `app_${now.toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    company: '', role: '', status: 'saved', link: '', location: '', ctc: '',
    appliedOn: '', notes: '', createdAt: now, updatedAt: now,
    ...init,
  };
}

export interface TrackerStats {
  total: number;
  byStatus: Record<ApplicationStatus, number>;
  active: number; // not closed
  offers: number;
  responseRate: number; // interviews+offers among those applied
}

export function trackerStats(apps: JobApplication[]): TrackerStats {
  const byStatus = { saved: 0, applied: 0, interview: 0, offer: 0, rejected: 0 } as Record<ApplicationStatus, number>;
  for (const a of apps) byStatus[a.status]++;
  const appliedOrFurther = byStatus.applied + byStatus.interview + byStatus.offer + byStatus.rejected;
  const responded = byStatus.interview + byStatus.offer;
  return {
    total: apps.length,
    byStatus,
    active: apps.length - byStatus.rejected,
    offers: byStatus.offer,
    responseRate: appliedOrFurther ? Math.round((responded / appliedOrFurther) * 100) : 0,
  };
}

/** Group applications by status, preserving the canonical status order. */
export function groupByStatus(apps: JobApplication[]): { status: ApplicationStatus; label: string; color: string; items: JobApplication[] }[] {
  return STATUSES.map((s) => ({ status: s.key, label: s.label, color: s.color, items: apps.filter((a) => a.status === s.key) }));
}
