import { useEffect, useMemo, useRef, useState } from 'react';
import { waitingKind } from '../../connect/diya';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../state/store';
import { TEMPLATES } from '../resume-studio/templates/registry';
import { newResumeProject, newWebsiteProject, newCoverLetterProject, contentFromProfile } from '../../core/models/factory';
import { applyBrandToResumeDesign, applyBrandToCoverLetterDesign, applyBrandToWebsiteTheme } from '../../services/brand/brand';
import { TemplateThumb, thumbContent } from '../resume-studio/TemplateThumb';
import { WEB_TEMPLATES } from '../../services/website/templates';
import { WebsiteThumb } from './WebsiteThumb';
import { ProjectThumb } from './ProjectThumb';
import { DeviceShowcase } from './DeviceShowcase';
import { sampleProfile, sampleResume } from '../../core/sampleData';
import * as dbApi from '../../core/storage/db';
import { buildBackup, parseBackup, download, safeFilename } from '../../services/exports/backup';
import { FEATURES } from '../../core/feature-registry/registry';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Confirm } from '../../components/ui/Confirm';
import { Icon } from '../../components/ui/Icon';
import { ImportModal } from '../import/ImportModal';
import { CareerPacketModal } from '../packet/CareerPacketModal';
import type { ProjectEnvelope } from '../../core/models/types';

function relTime(ts: number): string {
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return `${d}d ago`;
}

export function Dashboard() {
  const { projects, profile, refreshProjects, saveProjectRecord, deleteProjectRecord, storageOk } = useStore();
  const navigate = useNavigate();
  const [pickOpen, setPickOpen] = useState(false);
  const [importDocx, setImportDocx] = useState(false);
  const [importPdf, setImportPdf] = useState(false);
  const [packetOpen, setPacketOpen] = useState(false);

  // A file handed over by Diya opens the matching import window
  useEffect(() => {
    const open = () => {
      const kind = waitingKind();
      if (kind === 'docx') setImportDocx(true);
      if (kind === 'pdf') setImportPdf(true);
    };
    open();
    window.addEventListener('diya-resume', open);
    return () => window.removeEventListener('diya-resume', open);
  }, []);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [restoreMsg, setRestoreMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const hasProfile = profile.fullName.trim().length > 0;
  // Galleries always look real — fall back to the sample so empty profiles still showcase well.
  const showcaseProfile = useMemo(() => (hasProfile ? profile : sampleProfile()), [hasProfile, profile]);
  const showcaseC = useMemo(() => thumbContent(contentFromProfile(showcaseProfile)), [showcaseProfile]);
  // Four visually distinct templates fan out in the hero.
  const heroIds = useMemo(() => {
    const want = ['spotlight', 'midnight', 'classic', 'cobalt', 'creative', 'technical'];
    const have = new Set(TEMPLATES.map((t) => t.id));
    const picked = want.filter((id) => have.has(id)).slice(0, 4);
    while (picked.length < 4 && TEMPLATES[picked.length]) picked.push(TEMPLATES[picked.length].id);
    return picked;
  }, []);

  const createResume = async (templateId: string) => {
    const proj = newResumeProject({
      title: hasProfile ? `${profile.fullName} — Resume` : 'Untitled resume',
      templateId,
      content: hasProfile ? contentFromProfile(profile) : undefined,
    });
    const tpl = TEMPLATES.find((t) => t.id === templateId)!;
    const def = tpl.defaults;
    const isTwo = tpl.layout === 'sidebar';
    proj.data.design = {
      ...proj.data.design,
      accent: def.accent, fontFamily: def.font, headingFont: def.headingFont ?? def.font, headingStyle: def.heading,
      columns: isTwo ? 'two' : 'single',
      sidebarSections: isTwo ? ['skills'] : [],
      sidebarSide: def.side ?? 'left',
      headerBand: def.band ?? false,
      divider: def.divider ?? 'none',
      showPhoto: def.photo ?? false,
    };
    // A saved brand overrides the template's colour/fonts/page/photo (layout stays).
    if (profile.brand) proj.data.design = applyBrandToResumeDesign(proj.data.design, profile.brand);
    await saveProjectRecord(proj);
    setPickOpen(false);
    navigate(`/resume/${proj.id}`);
  };

  const createWebsite = async (templateId = 'standard') => {
    const proj = newWebsiteProject({ title: hasProfile ? `${profile.fullName} — Website` : 'My website', templateId, profile });
    if (profile.brand) proj.data.theme = applyBrandToWebsiteTheme(proj.data.theme, profile.brand);
    await saveProjectRecord(proj);
    navigate(`/website/${proj.id}`);
  };

  const createCoverLetter = async () => {
    const proj = newCoverLetterProject({ title: hasProfile ? `${profile.fullName} — Cover letter` : 'Cover letter', profile });
    if (profile.brand) proj.data.design = applyBrandToCoverLetterDesign(proj.data.design, profile.brand);
    await saveProjectRecord(proj);
    navigate(`/cover-letter/${proj.id}`);
  };

  const openProject = (p: ProjectEnvelope) => {
    if (p.type === 'website') navigate(`/website/${p.id}`);
    else if (p.type === 'cover-letter') navigate(`/cover-letter/${p.id}`);
    else navigate(`/resume/${p.id}`);
  };

  // Entry point for the ATS tools, which live inside the résumé studio.
  const openResume = () => { const r = projects.find((p) => p.type === 'resume'); if (r) openProject(r); else setPickOpen(true); };

  const loadSample = async () => {
    const p = sampleProfile();
    const r = sampleResume(p);
    await dbApi.saveProfile(p);
    await dbApi.saveProject(r);
    await refreshProjects();
    navigate(`/resume/${r.id}`);
  };

  const exportAll = () => {
    const pkg = buildBackup(hasProfile ? profile : null, projects);
    download(safeFilename('career-studio-backup', 'json'), JSON.stringify(pkg, null, 2));
  };

  const onRestoreFile = async (file: File) => {
    const text = await file.text();
    const res = parseBackup(text);
    if (!res.ok || !res.backup) {
      setRestoreMsg(res.error ?? 'Could not read that backup.');
      return;
    }
    await dbApi.replaceAll(res.backup.profile, res.backup.projects);
    await refreshProjects();
    // reload to refresh the in-memory profile from storage
    setRestoreMsg(`Restored ${res.backup.projects.length} project(s).${res.warnings.length ? ' ' + res.warnings.join(' ') : ''} Reloading…`);
    setTimeout(() => window.location.reload(), 900);
  };


  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const hasWork = projects.length > 0;

  const projectCards = (
    <div className="grid-cards dash-work">
      {projects.map((p: ProjectEnvelope) => (
        <div key={p.id} className="card dash-work-card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button className="dash-work-open" onClick={() => openProject(p)} aria-label={`Open ${p.title}`}>
            <ProjectThumb project={p} />
          </button>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <div style={{ fontWeight: 700, lineHeight: 1.3 }}>{p.title}</div>
            <span className="badge badge-coming-soon" style={{ textTransform: 'capitalize' }}>{p.type}</span>
          </div>
          <div className="faint" style={{ fontSize: 12.5 }}>
            {'templateId' in (p.data as object) ? `${(p.data as { templateId: string }).templateId} · ` : ''}edited {relTime(p.updatedAt)}
          </div>
          <div className="row" style={{ marginTop: 'auto', gap: 6 }}>
            <button className="btn btn-sm btn-primary" onClick={() => openProject(p)}>Open</button>
            <button className="btn btn-sm btn-ghost btn-danger" onClick={() => setConfirmDelete(p.id)}><Icon name="trash" size={14} /></button>
          </div>
        </div>
      ))}
    </div>
  );

  const toolsDrawer = (
    <div className="dash-actions">
      <button className="btn" onClick={createCoverLetter}><Icon name="file" size={16} /> New cover letter</button>
      <button className="btn" onClick={() => setImportDocx(true)}><Icon name="file" size={16} /> Import from Word</button>
      <button className="btn" onClick={() => setImportPdf(true)}><Icon name="file" size={16} /> Rebuild from PDF</button>
      <button className="btn" onClick={openResume}><Icon name="check" size={16} /> ATS X-ray</button>
      <button className="btn" onClick={() => navigate('/pdf')}><Icon name="print" size={16} /> PDF Studio</button>
      <button className="btn" onClick={() => navigate('/portfolio')}><Icon name="copy" size={16} /> Portfolio</button>
      <button className="btn" onClick={() => navigate('/tracker')}><Icon name="check" size={16} /> Job Tracker</button>
      <button className="btn" onClick={() => setPacketOpen(true)}><Icon name="download" size={16} /> Career packet</button>
      <button className="btn" onClick={() => navigate('/assets')}><Icon name="file" size={16} /> Assets</button>
      <button className="btn" onClick={() => navigate('/profile')}><Icon name="user" size={16} /> Career Profile</button>
      <button className="btn" onClick={exportAll} disabled={!hasWork && !hasProfile}><Icon name="download" size={16} /> Back up everything</button>
      <button className="btn" onClick={() => fileRef.current?.click()}><Icon name="upload" size={16} /> Restore backup</button>
      {!hasWork && <button className="btn btn-ghost" onClick={loadSample}>Load sample data</button>}
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onRestoreFile(f); e.target.value = ''; }} />
    </div>
  );

  return (
    <div className="content dash">
      {!storageOk && (
        <div className="card" style={{ padding: 14, marginBottom: 16, borderColor: 'var(--warning)' }}>
          <strong className="sev-warning"><Icon name="alert" size={15} /> Local storage is unavailable</strong>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
            You can still create and export documents this session, but they won’t be saved after you close the tab
            (this often happens in private-browsing mode). Export a backup before leaving.
          </p>
        </div>
      )}

      {/* Hero — the live documents are the star */}
      <header className="dash-hero">
        <div className="dash-hero-glow" aria-hidden />
        <div>
          <p className="dash-eyebrow"><span className="dot" /> Private workspace — nothing leaves your browser</p>
          <h1 className="dash-title">Make your work look as good as it is.</h1>
          <p className="dash-lead">Résumés, cover letters, a portfolio and a personal site — all from one profile, crafted right here in your browser. No account. No uploads.</p>
          <div className="dash-cta">
            <button className="dash-btn dash-btn-primary" onClick={() => setPickOpen(true)}><Icon name="plus" size={17} /> Start a résumé</button>
            <button className="dash-btn dash-btn-ghost" onClick={() => scrollTo('dash-templates')}>See all templates</button>
          </div>
          <div className="dash-trust">
            <span>No account</span><span>Works offline</span><span>Your data stays local</span><span>Export anytime</span>
          </div>
        </div>
        <div className="dash-stack" aria-hidden>
          {heroIds.map((id, i) => (
            <div key={id} className={`dash-paper dash-paper-${i}`}>
              <TemplateThumb templateId={id} content={showcaseC} pageSize="a4" />
            </div>
          ))}
        </div>
      </header>

      {restoreMsg && <div className="card" style={{ padding: 12, margin: '16px 0 0' }}><span className="muted" style={{ fontSize: 13 }}>{restoreMsg}</span></div>}

      {/* Your work first — returning users reach their documents and tools straight away */}
      {hasWork && (
        <section className="dash-section">
          <div className="dash-section-head">
            <h2>Your work <span className="dash-count">{projects.length}</span></h2>
            <button className="btn btn-sm" onClick={() => scrollTo('dash-templates')}>Start something new</button>
          </div>
          {projectCards}
          {toolsDrawer}
        </section>
      )}

      {/* Résumé templates — live gallery */}
      <section className="dash-section" id="dash-templates">
        <div className="dash-section-head">
          <h2>The templates <span className="dash-count">{TEMPLATES.length}</span></h2>
          <button className="btn btn-sm" onClick={() => setPickOpen(true)}><Icon name="plus" size={14} /> Start a résumé</button>
        </div>
        <p className="dash-section-sub">Real, ATS-safe documents — not mockups. Click any one to start editing it live.</p>
        <div className="dash-gallery">
          {TEMPLATES.map((t) => (
            <button key={t.id} className="dash-tile" onClick={() => createResume(t.id)} title={t.description}>
              <div className="dash-tile-paper"><TemplateThumb templateId={t.id} content={showcaseC} pageSize="a4" /></div>
              <div className="dash-tile-foot">
                <span className="dash-tile-name">{t.name}</span>
                <span className="dash-tile-go">Use →</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Personal-site themes — live previews */}
      <section className="dash-section">
        <div className="dash-section-head">
          <h2>Personal-site themes <span className="dash-count">{WEB_TEMPLATES.length}</span></h2>
          <button className="btn btn-sm" onClick={() => createWebsite()}><Icon name="home" size={14} /> Build a site</button>
        </div>
        <p className="dash-section-sub">Generate a personal website from the same profile — each theme is a full, static site you own and can host anywhere.</p>
        <div className="dash-sites">
          {WEB_TEMPLATES.map((t) => (
            <button key={t.id} className="dash-site" onClick={() => createWebsite(t.id)} title={t.desc}>
              <div className="dash-site-chrome" aria-hidden><i /><i /><i /></div>
              <WebsiteThumb templateId={t.id} profile={showcaseProfile} />
              <div className="dash-site-foot">
                <span className="dash-site-name">{t.name}</span>
                <span className="dash-site-desc">{t.desc}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Device showcase — the live site on laptop + phone */}
      <DeviceShowcase profile={showcaseProfile} />

      {/* Why it's different */}
      <section className="dash-section">
        <div className="dash-section-head"><h2>Why it’s different</h2></div>
        <div className="dash-why">
          <div className="dash-why-row"><div className="dash-why-k">Completely private</div><div className="dash-why-v">Everything runs in your browser. <b>No account, no servers, no uploads</b> — your career history never leaves your device.</div></div>
          <div className="dash-why-row"><div className="dash-why-k">Breadth, not filler</div><div className="dash-why-v"><b>{TEMPLATES.length} résumé templates</b> and <b>{WEB_TEMPLATES.length} site themes</b>, plus cover letters, a portfolio and PDF tools — one profile feeds them all.</div></div>
          <div className="dash-why-row"><div className="dash-why-k">Built to pass ATS</div><div className="dash-why-v">True text-selectable PDFs, an on-device <b>ATS X-ray</b> and keyword-gap checks — so a machine reads you as clearly as a person does.</div></div>
          <div className="dash-why-row"><div className="dash-why-k">Yours to keep</div><div className="dash-why-v">Export to PDF, Word, a one-file site or a single <b>career packet</b>. Back everything up as JSON and restore it on any device.</div></div>
          <div className="dash-why-row"><div className="dash-why-k">Works offline</div><div className="dash-why-v">Install it as an app and keep working with no connection — it’s a full offline PWA.</div></div>
        </div>
      </section>

      {/* New users explore the showroom first, then land here for tools */}
      {!hasWork && (
        <section className="dash-section">
          <div className="dash-section-head"><h2>Your work</h2></div>
          <div className="card" style={{ padding: 28, textAlign: 'center' }}>
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>Nothing here yet</div>
            <p className="muted" style={{ marginTop: 0 }}>Start from a template above, or load sample data to explore everything first.</p>
            <div className="row" style={{ justifyContent: 'center', marginTop: 8 }}>
              <button className="btn btn-primary" onClick={() => setPickOpen(true)}><Icon name="plus" size={15} /> Start a résumé</button>
              <button className="btn" onClick={loadSample}>Load sample data</button>
            </div>
          </div>
          {toolsDrawer}
        </section>
      )}

      {/* Feature availability */}
      <section className="dash-section">
        <div className="dash-section-head"><h2>What’s available</h2></div>
        <p className="dash-section-sub">Honest status for every planned capability. Nothing here pretends to work before it does.</p>
        <div className="card" style={{ padding: 6 }}>
          {FEATURES.map((f) => (
            <div key={f.id} className="row" style={{ justifyContent: 'space-between', padding: '9px 12px', borderBottom: '1px solid var(--border)', gap: 10 }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{f.name}</div>
                {f.note && <div className="faint" style={{ fontSize: 12 }}>{f.note}</div>}
              </div>
              <StatusBadge status={f.status} />
            </div>
          ))}
        </div>
      </section>

      {packetOpen && (
        <CareerPacketModal
          projects={projects}
          defaultName={profile.fullName}
          onClose={() => setPacketOpen(false)}
        />
      )}

      {/* Template picker — the same live showroom, in a dialog */}
      {pickOpen && (
        <div className="dash dash-modal-back" role="dialog" aria-modal="true" aria-label="Choose a template" onClick={() => setPickOpen(false)}>
          <div className="dash-modal" onClick={(e) => e.stopPropagation()}>
            <div className="dash-modal-head">
              <div>
                <h3>Choose a template</h3>
                <p className="dash-modal-sub">Every one is a real, ATS-safe document — pick a starting point, change it any time.</p>
              </div>
              <button className="btn btn-sm btn-ghost btn-icon" aria-label="Close" onClick={() => setPickOpen(false)}><Icon name="x" /></button>
            </div>
            {!hasProfile && <p className="muted" style={{ fontSize: 13, margin: '0 0 14px' }}>Tip: fill in your Career Profile first and new résumés start pre-filled. You can also start blank.</p>}
            <div className="dash-gallery">
              {TEMPLATES.map((t) => (
                <button key={t.id} className="dash-tile" onClick={() => createResume(t.id)} title={t.description}>
                  <div className="dash-tile-paper"><TemplateThumb templateId={t.id} content={showcaseC} pageSize="a4" /></div>
                  <div className="dash-tile-foot">
                    <span className="dash-tile-name">{t.name}</span>
                    <span className="dash-tile-go">Use →</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <ImportModal source="docx" open={importDocx} onClose={() => setImportDocx(false)} onCreated={(pid) => { setImportDocx(false); navigate(`/resume/${pid}`); }} />
      <ImportModal source="pdf" open={importPdf} onClose={() => setImportPdf(false)} onCreated={(pid) => { setImportPdf(false); navigate(`/resume/${pid}`); }} />

      <Confirm
        open={confirmDelete !== null}
        title="Delete this project?"
        body="This permanently removes it from local storage. Export a backup first if you might need it."
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => { if (confirmDelete) deleteProjectRecord(confirmDelete); setConfirmDelete(null); }}
      />
    </div>
  );
}
