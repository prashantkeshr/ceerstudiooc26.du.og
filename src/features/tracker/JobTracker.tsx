import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ApplicationStatus, JobApplication } from '../../core/models/types';
import { listApplications, saveApplication, deleteApplication } from '../../core/storage/db';
import { STATUSES, statusColor, newApplication, trackerStats, groupByStatus } from '../../services/tracker/applications';
import { estimateInHand, hikePct, DEFAULT_INHAND, type InHandOptions } from '../../services/tracker/salary';
import { download, safeFilename } from '../../services/exports/backup';
import { Icon } from '../../components/ui/Icon';

const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');

function SalaryTools() {
  const [ctc, setCtc] = useState(1500000);
  const [opts, setOpts] = useState<InHandOptions>(DEFAULT_INHAND);
  const [curr, setCurr] = useState(1500000);
  const [next, setNext] = useState(1950000);
  const r = useMemo(() => estimateInHand(ctc, opts), [ctc, opts]);
  const hike = useMemo(() => hikePct(curr, next), [curr, next]);
  const row = (label: string, value: number, sign = '') => (
    <div className="row" style={{ justifyContent: 'space-between', fontSize: 13, padding: '3px 0' }}>
      <span className="faint">{label}</span><span>{sign}{inr(value)}</span>
    </div>
  );
  return (
    <details className="card" style={{ padding: 0, marginBottom: 18 }}>
      <summary style={{ padding: '12px 14px', cursor: 'pointer', fontWeight: 600, fontSize: 14 }}>Salary &amp; CTC tools <span className="faint" style={{ fontWeight: 400, fontSize: 12 }}>— estimate take-home &amp; compare hikes</span></summary>
      <div className="panel-pad" style={{ padding: 14, borderTop: '1px solid var(--border)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 18 }}>
        <div>
          <div className="field"><label>Annual CTC (₹)</label><input className="input" type="number" value={ctc} onChange={(e) => setCtc(+e.target.value)} /></div>
          <div className="field"><label>Basic as % of CTC: {Math.round(opts.basicPct * 100)}%</label>
            <input type="range" min={25} max={60} value={Math.round(opts.basicPct * 100)} onChange={(e) => setOpts({ ...opts, basicPct: +e.target.value / 100 })} style={{ width: '100%' }} />
          </div>
          <div className="field"><label>Income tax estimate</label>
            <select className="select" value={opts.taxMode} onChange={(e) => setOpts({ ...opts, taxMode: e.target.value as InHandOptions['taxMode'] })}>
              <option value="new-regime">India new regime (FY 2025-26)</option>
              <option value="custom">Custom effective rate</option>
              <option value="none">Don’t estimate tax</option>
            </select>
          </div>
          {opts.taxMode === 'custom' && (
            <div className="field"><label>Effective tax rate: {Math.round((opts.customTaxRate ?? 0) * 100)}%</label>
              <input type="range" min={0} max={35} value={Math.round((opts.customTaxRate ?? 0) * 100)} onChange={(e) => setOpts({ ...opts, customTaxRate: +e.target.value / 100 })} style={{ width: '100%' }} />
            </div>
          )}
          <label className="row" style={{ gap: 8, fontSize: 13, marginTop: 4 }}>
            <input type="checkbox" checked={opts.employerPfInCtc} onChange={(e) => setOpts({ ...opts, employerPfInCtc: e.target.checked })} /> Employer PF is included in the CTC
          </label>
        </div>
        <div>
          <div style={{ fontSize: 12 }} className="faint">Estimated monthly in-hand</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent)' }}>{inr(r.monthlyInHand)}</div>
          <div className="faint" style={{ fontSize: 12, marginBottom: 8 }}>{inr(r.annualInHand)} a year</div>
          {row('Basic', r.basic)}
          {row('Employer PF (in CTC)', r.employerPf, '−')}
          {row('Gratuity accrual', r.gratuity, '−')}
          <div style={{ borderTop: '1px solid var(--border)', margin: '4px 0' }} />
          {row('Gross', r.gross)}
          {row('Employee PF', r.employeePf, '−')}
          {row('Income tax (est.)', r.incomeTax, '−')}
          {row('Professional tax', r.professionalTax, '−')}
          <p className="faint" style={{ fontSize: 11, marginTop: 8, lineHeight: 1.4 }}>Rough estimate — actual pay depends on your exact structure, city, and declarations. Always verify against your offer letter or payslip.</p>
        </div>
        <div>
          <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 6 }}>Hike calculator</div>
          <div className="field"><label>Current CTC (₹)</label><input className="input" type="number" value={curr} onChange={(e) => setCurr(+e.target.value)} /></div>
          <div className="field"><label>New / offered CTC (₹)</label><input className="input" type="number" value={next} onChange={(e) => setNext(+e.target.value)} /></div>
          <div style={{ fontSize: 12 }} className="faint">Increase</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: hike >= 0 ? 'var(--ok, #15803d)' : 'var(--danger, #b91c1c)' }}>{hike >= 0 ? '+' : ''}{hike}%</div>
          <div className="faint" style={{ fontSize: 12 }}>{inr(next - curr)} more per year</div>
        </div>
      </div>
    </details>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div className="field"><label>{label}</label>{children}</div>;
}

function AppForm({ initial, onSave, onClose }: { initial: JobApplication; onSave: (a: JobApplication) => void; onClose: () => void }) {
  const [a, setA] = useState<JobApplication>(initial);
  const set = (patch: Partial<JobApplication>) => setA((p) => ({ ...p, ...patch }));
  return (
    <div role="dialog" aria-modal="true" aria-label="Application" onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)', zIndex: 90, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '6vh 16px', overflow: 'auto' }}>
      <div className="card" onClick={(e) => e.stopPropagation()} style={{ width: 'min(560px, 100%)' }}>
        <div className="panel-head">{initial.company || initial.role ? 'Edit application' : 'New application'}<span className="spacer" /><button className="btn btn-sm btn-ghost btn-icon" aria-label="Close" onClick={onClose}><Icon name="x" /></button></div>
        <div className="panel-pad">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Company"><input className="input" value={a.company} onChange={(e) => set({ company: e.target.value })} autoFocus /></Field>
            <Field label="Role"><input className="input" value={a.role} onChange={(e) => set({ role: e.target.value })} /></Field>
            <Field label="Status">
              <select className="select" value={a.status} onChange={(e) => set({ status: e.target.value as ApplicationStatus })}>
                {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
            </Field>
            <Field label="Date applied"><input className="input" type="text" placeholder="e.g. 2027-01-05" value={a.appliedOn} onChange={(e) => set({ appliedOn: e.target.value })} /></Field>
            <Field label="Location"><input className="input" value={a.location} onChange={(e) => set({ location: e.target.value })} /></Field>
            <Field label="Salary / CTC"><input className="input" placeholder="e.g. ₹18 LPA" value={a.ctc} onChange={(e) => set({ ctc: e.target.value })} /></Field>
          </div>
          <Field label="Job link"><input className="input" value={a.link} onChange={(e) => set({ link: e.target.value })} placeholder="https://…" /></Field>
          <Field label="Notes (next steps, contacts, interview prep…)"><textarea className="textarea" rows={4} value={a.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
          <div className="row" style={{ justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
            <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={!a.company.trim() && !a.role.trim()} onClick={() => onSave({ ...a, updatedAt: Date.now() })}>Save</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function JobTracker() {
  const [apps, setApps] = useState<JobApplication[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState<JobApplication | null>(null);

  const load = async () => { try { setApps(await listApplications()); } catch { /* storage unavailable */ } finally { setLoaded(true); } };
  useEffect(() => { void load(); }, []);

  const stats = useMemo(() => trackerStats(apps), [apps]);
  const groups = useMemo(() => groupByStatus(apps), [apps]);

  const persist = async (a: JobApplication) => { await saveApplication(a); setEditing(null); await load(); };
  const setStatus = async (a: JobApplication, status: ApplicationStatus) => { await saveApplication({ ...a, status, updatedAt: Date.now() }); await load(); };
  const remove = async (a: JobApplication) => { if (!window.confirm(`Delete the ${a.company || 'this'} application? This can’t be undone.`)) return; await deleteApplication(a.id); await load(); };

  const exportJson = () => download(safeFilename('job-applications', 'json'), JSON.stringify(apps, null, 2));
  const importJson = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text());
      if (!Array.isArray(parsed)) return;
      for (const raw of parsed) await saveApplication(newApplication(raw));
      await load();
    } catch { /* ignore malformed */ }
  };

  return (
    <div className="content">
      <div className="page-head">
        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h1>Job Tracker</h1>
            <p>Track every application through the pipeline — all stored locally in your browser.</p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer' }}>
              <Icon name="upload" size={15} /> Import
              <input type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importJson(f); e.target.value = ''; }} />
            </label>
            <button className="btn btn-ghost btn-sm" onClick={exportJson} disabled={!apps.length}><Icon name="download" size={15} /> Export</button>
            <button className="btn btn-primary btn-sm" onClick={() => setEditing(newApplication())}><Icon name="plus" size={15} /> Add application</button>
          </div>
        </div>
      </div>

      <SalaryTools />

      {apps.length > 0 && (
        <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
          {STATUSES.map((s) => (
            <div key={s.key} className="card" style={{ padding: '10px 14px', minWidth: 110 }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{stats.byStatus[s.key]}</div>
              <div className="faint" style={{ fontSize: 12 }}>{s.label}</div>
            </div>
          ))}
          <div className="card" style={{ padding: '10px 14px', minWidth: 110 }}>
            <div style={{ fontSize: 22, fontWeight: 700 }}>{stats.responseRate}%</div>
            <div className="faint" style={{ fontSize: 12 }}>Response rate</div>
          </div>
        </div>
      )}

      {loaded && apps.length === 0 && (
        <div className="card" style={{ padding: 32, textAlign: 'center' }}>
          <p className="muted" style={{ marginTop: 0 }}>No applications yet.</p>
          <button className="btn btn-primary" onClick={() => setEditing(newApplication())}><Icon name="plus" size={15} /> Add your first application</button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14, alignItems: 'start' }}>
        {groups.filter((g) => g.items.length).map((g) => (
          <div key={g.status}>
            <div className="row" style={{ alignItems: 'center', gap: 8, margin: '0 0 8px' }}>
              <span style={{ width: 9, height: 9, borderRadius: 999, background: g.color }} />
              <strong style={{ fontSize: 14 }}>{g.label}</strong>
              <span className="faint" style={{ fontSize: 12 }}>{g.items.length}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {g.items.map((a) => (
                <div key={a.id} className="card" style={{ padding: 12, borderLeft: `3px solid ${statusColor(a.status)}` }}>
                  <div className="row" style={{ justifyContent: 'space-between', gap: 6 }}>
                    <strong style={{ fontSize: 14 }}>{a.company || 'Untitled'}</strong>
                    <div className="row" style={{ gap: 2 }}>
                      <button className="btn btn-sm btn-ghost btn-icon" aria-label="Edit" onClick={() => setEditing(a)}><Icon name="file" size={13} /></button>
                      <button className="btn btn-sm btn-ghost btn-icon" aria-label="Delete" onClick={() => void remove(a)}><Icon name="trash" size={13} /></button>
                    </div>
                  </div>
                  {a.role && <div style={{ fontSize: 13 }}>{a.role}</div>}
                  <div className="faint" style={{ fontSize: 12, margin: '2px 0' }}>{[a.location, a.ctc, a.appliedOn].filter(Boolean).join(' · ')}</div>
                  {a.link && <a href={a.link} target="_blank" rel="noreferrer" style={{ fontSize: 12.5 }}>Open posting ↗</a>}
                  {a.notes && <p style={{ fontSize: 12.5, margin: '6px 0 0', color: 'var(--text-soft, #555)', whiteSpace: 'pre-wrap' }}>{a.notes}</p>}
                  <select className="select" style={{ marginTop: 8, fontSize: 12.5, padding: '4px 8px' }} value={a.status} onChange={(e) => void setStatus(a, e.target.value as ApplicationStatus)} aria-label="Change status">
                    {STATUSES.map((s) => <option key={s.key} value={s.key}>Move to: {s.label}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {editing && <AppForm initial={editing} onSave={(a) => void persist(a)} onClose={() => setEditing(null)} />}
    </div>
  );
}
