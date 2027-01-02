import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import type { ProjectEnvelope, ResumeContent, ResumeData, ResumeProject, ResumeSnapshot } from '../../core/models/types';
import { BUILTIN_SECTIONS } from './sections';
import { useStore } from '../../state/store';
import * as dbApi from '../../core/storage/db';
import { ResumeEditor } from './ResumeEditor';
import { DesignPanel } from './DesignPanel';
import { ResumePreview } from './ResumePreview';
import { Icon } from '../../components/ui/Icon';
import { runResumeChecks, type Finding } from '../../services/quality/checks';
import { runWritingChecks, type WritingFinding } from '../../services/quality/writing';
import { analyzeJobMatch, resumeSearchText, type MatchTerm } from '../../services/quality/jobMatch';
import { atsReport } from '../../services/quality/atsReport';
import { resumeToText } from '../../services/exports/text';
import { buildBackup, download, safeFilename } from '../../services/exports/backup';
import { resumeToDocxBlob, downloadBlob } from '../../services/exports/docx';
import { resumeToStandaloneHtml } from '../../services/exports/standaloneHtml';
import { encodeShared, toShared, shareUrl } from '../../core/share/encode';
import { qrSvg } from '../../core/share/qr';
import { newResumeProject, uid } from '../../core/models/factory';
import { migrateProject } from '../../core/migrations/migrate';
import { diffContent } from '../../services/compare/diff';
import { useEscape } from '../../hooks/useEscape';

/** Keep sectionOrder/hiddenSections consistent and ensure v2 fields exist. */
function normalize(data: ResumeData): ResumeData {
  const customIds = data.content.customSections.map((s) => s.id);
  const valid = new Set<string>([...BUILTIN_SECTIONS, ...customIds]);
  const order = data.sectionOrder.filter((k) => valid.has(k));
  for (const id of customIds) if (!order.includes(id)) order.push(id);
  for (const b of BUILTIN_SECTIONS) if (!order.includes(b)) order.push(b);
  const hidden = data.hiddenSections.filter((k) => valid.has(k));
  // Backfill design fields added in the Canva-style upgrade.
  const design = {
    ...data.design,
    headingFont: data.design.headingFont ?? data.design.fontFamily,
    columns: data.design.columns ?? 'single',
    sidebarSections: (data.design.sidebarSections ?? []).filter((k) => valid.has(k)),
    sidebarSide: data.design.sidebarSide ?? 'left',
  };
  return { ...data, design, sectionOrder: order, hiddenSections: hidden, snapshots: data.snapshots ?? [] };
}

function normalizeProject(p: ResumeProject): ResumeProject {
  return { ...p, data: normalize(p.data) };
}

function relTime(ts: number): string {
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

type Pane = 'content' | 'preview' | 'design';

function escapeReLocal(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Render the pasted job description with its key terms highlighted — green for
 * terms already covered by the resume, accent for terms still missing. */
function JdHighlight({ text, terms }: { text: string; terms: MatchTerm[] }) {
  const nodes = useMemo(() => {
    if (!text.trim() || !terms.length) return [text];
    const matchedOf = new Map(terms.map((t) => [t.term.toLowerCase(), t.matched]));
    const sorted = [...terms].sort((a, b) => b.term.length - a.term.length).map((t) => t.term);
    const re = new RegExp(`(?<![a-z0-9#+.])(${sorted.map(escapeReLocal).join('|')})(?![a-z0-9#+])`, 'gi');
    const out: ReactNode[] = [];
    let last = 0, m: RegExpExecArray | null, i = 0;
    while ((m = re.exec(text))) {
      if (m.index > last) out.push(text.slice(last, m.index));
      const ok = matchedOf.get(m[0].toLowerCase());
      out.push(<mark key={i++} style={{ background: ok ? 'rgba(21,128,61,0.16)' : 'var(--accent-soft)', color: ok ? 'var(--success, #15803d)' : 'var(--accent)', borderRadius: 3, padding: '0 2px' }}>{m[0]}</mark>);
      last = m.index + m[0].length;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
  }, [text, terms]);
  return <div style={{ fontSize: 12.5, lineHeight: 1.65, whiteSpace: 'pre-wrap', maxHeight: 240, overflow: 'auto', border: '1px solid var(--border)', borderRadius: 8, padding: 10 }}>{nodes}</div>;
}

export function ResumeStudio() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { profile, refreshProjects } = useStore();

  const [project, setProject] = useState<ResumeProject | null>(null);
  const [missing, setMissing] = useState(false);
  const [save, setSave] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [pane, setPane] = useState<Pane>('content');
  const [showChecks, setShowChecks] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [showWriting, setShowWriting] = useState(false);
  const [showJobMatch, setShowJobMatch] = useState(false);
  const [showAts, setShowAts] = useState(false);
  const [jobText, setJobText] = useState('');
  const [compareSnap, setCompareSnap] = useState<ResumeSnapshot | null>(null);
  const [share, setShare] = useState<{ url: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState<{ svg: string; modules: number } | null>(null);
  const [qrState, setQrState] = useState<'loading' | 'ok' | 'toolong'>('loading');
  const [editing, setEditing] = useState(false);
  const [rearrange, setRearrange] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [pageInfo, setPageInfo] = useState<{ pages: number; overflow: boolean }>({ pages: 1, overflow: false });
  const previewRef = useRef<HTMLDivElement>(null);

  // Undo / redo history (resume data snapshots).
  const past = useRef<ResumeData[]>([]);
  const future = useRef<ResumeData[]>([]);
  const [, forceRerender] = useState(0);

  // Load.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const rec = (await dbApi.getProject(id)) as ProjectEnvelope | null;
      if (cancelled) return;
      if (!rec || rec.type !== 'resume') { setMissing(true); return; }
      const { project: migrated } = migrateProject(rec);
      setProject(normalizeProject(migrated as ResumeProject));
      past.current = [];
      future.current = [];
    })();
    return () => { cancelled = true; };
  }, [id]);

  const saveTimer = useRef<number | undefined>(undefined);
  const persist = useCallback((next: ResumeProject) => {
    setSave('saving');
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      try {
        await dbApi.saveProject(next);
        setSave('saved');
        refreshProjects();
      } catch {
        setSave('error');
      }
    }, 600);
  }, [refreshProjects]);

  const commit = useCallback((mutate: (d: ResumeData) => ResumeData, recordHistory = true) => {
    setProject((prev) => {
      if (!prev) return prev;
      if (recordHistory) {
        past.current.push(prev.data);
        if (past.current.length > 80) past.current.shift();
        future.current = [];
      }
      const data = normalize(mutate(prev.data));
      const next: ResumeProject = { ...prev, data, updatedAt: Date.now() };
      persist(next);
      return next;
    });
  }, [persist]);

  const patchContent = useCallback((fn: (c: ResumeContent) => ResumeContent) => {
    commit((d) => ({ ...d, content: fn(d.content) }));
  }, [commit]);

  const patchData = useCallback((fn: (d: ResumeData) => ResumeData) => {
    commit(fn);
  }, [commit]);

  const undo = useCallback(() => {
    if (!project || past.current.length === 0) return;
    future.current.push(project.data);
    const prevData = past.current.pop()!;
    setProject((p) => (p ? { ...p, data: prevData, updatedAt: Date.now() } : p));
    persist({ ...project, data: prevData });
    forceRerender((n) => n + 1);
  }, [project, persist]);

  const redo = useCallback(() => {
    if (!project || future.current.length === 0) return;
    past.current.push(project.data);
    const nextData = future.current.pop()!;
    setProject((p) => (p ? { ...p, data: nextData, updatedAt: Date.now() } : p));
    persist({ ...project, data: nextData });
    forceRerender((n) => n + 1);
  }, [project, persist]);

  // Keyboard shortcuts for undo/redo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  const anyOverlay = showChecks || showWriting || showJobMatch || showAts || showVersions || showExport || compareSnap !== null || share !== null;
  useEscape(anyOverlay, () => { setShowChecks(false); setShowWriting(false); setShowJobMatch(false); setShowAts(false); setShowVersions(false); setShowExport(false); setCompareSnap(null); setShare(null); });

  const findings: Finding[] = useMemo(() => (project ? runResumeChecks(project.data) : []), [project]);
  const ats = useMemo(() => (project ? atsReport(project.data) : null), [project]);
  const issueCount = findings.filter((f) => f.id !== 'ok').length;
  const writingFindings: WritingFinding[] = useMemo(() => (project ? runWritingChecks(project.data) : []), [project]);
  const writingCount = writingFindings.filter((f) => f.id !== 'ok').length;

  // Load the saved target job description when a resume opens.
  useEffect(() => { if (project) setJobText(project.data.jobTarget ?? ''); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [project?.id]);
  const saveJobText = useCallback((v: string) => { setJobText(v); commit((d) => ({ ...d, jobTarget: v }), false); }, [commit]);
  const jobMatch = useMemo(
    () => analyzeJobMatch(project ? resumeSearchText(project.data.content) : '', jobText),
    [project, jobText],
  );

  // --- Page-fit meter: measure the rendered paper vs one page's height ---
  const pageHeightPx = project?.data.design.pageSize === 'letter' ? 1056 : 1123;
  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    const measure = () => {
      const paper = el.querySelector('.paper') as HTMLElement | null;
      if (!paper) return;
      const h = paper.scrollHeight;
      if (h === 0) return; // hidden pane — skip until it has layout
      setPageInfo({ pages: Math.max(1, Math.ceil(h / pageHeightPx - 0.015)), overflow: h > pageHeightPx + 2 });
    };
    measure(); // synchronous reflow read — works even when rAF is throttled
    const t = window.setTimeout(measure, 120);
    const ro = new ResizeObserver(measure);
    const paper = el.querySelector('.paper');
    if (paper) ro.observe(paper);
    return () => { window.clearTimeout(t); ro.disconnect(); };
  }, [project, pageHeightPx, pane]);

  // Build a QR code for the active share link (local, nothing uploaded).
  useEffect(() => {
    if (!share) { setQr(null); setQrState('loading'); return; }
    let alive = true;
    setQrState('loading');
    qrSvg(share.url, 240).then((res) => {
      if (!alive) return;
      if (res) { setQr(res); setQrState('ok'); } else { setQr(null); setQrState('toolong'); }
    }).catch(() => { if (alive) { setQr(null); setQrState('toolong'); } });
    return () => { alive = false; };
  }, [share]);

  const downloadQr = () => {
    if (!qr || !project) return;
    download(safeFilename(`${project.title}-qr`, 'svg'), qr.svg, 'image/svg+xml');
  };

  const fitToPage = () => {
    const paper = previewRef.current?.querySelector('.paper') as HTMLElement | null;
    if (!paper) return;
    const h = paper.scrollHeight;
    if (h <= pageHeightPx) return;
    patchData((d) => {
      const target = Math.max(0.8, Math.min(1.15, d.design.fontScale * (pageHeightPx / h) * 0.97));
      return { ...d, design: { ...d.design, fontScale: target, sectionSpacing: Math.max(10, Math.round(d.design.sectionSpacing * 0.9)) } };
    });
  };

  const setTitle = (title: string) => setProject((p) => {
    if (!p) return p;
    const next = { ...p, title, updatedAt: Date.now() };
    persist(next);
    return next;
  });

  const duplicate = async () => {
    if (!project) return;
    const copy = newResumeProject({ title: `${project.title} (copy)`, templateId: project.data.templateId, content: structuredClone(project.data.content) });
    copy.data = structuredClone({ ...project.data });
    await dbApi.saveProject(copy);
    await refreshProjects();
    navigate(`/resume/${copy.id}`);
  };

  const importFromProfile = () => {
    if (!confirm('Replace this resume’s content with your Career Profile? This affects only this resume.')) return;
    patchContent(() => structuredClone({
      fullName: profile.fullName, title: profile.title, email: profile.email, phone: profile.phone,
      location: profile.location, website: profile.website, links: profile.links, summary: profile.summary,
      experience: profile.experience, education: profile.education, skills: profile.skills,
      projects: profile.projects, certifications: profile.certifications, customSections: profile.customSections,
    }));
  };

  const doShare = async () => {
    if (!project) return;
    setShowExport(false);
    setBusy('Building link…');
    try {
      const token = await encodeShared(toShared(project.data, project.title));
      setShare({ url: shareUrl(token) });
      setCopied(false);
    } catch {
      alert('Sorry — could not build a share link for this resume.');
    } finally {
      setBusy(null);
    }
  };
  const copyShare = async () => {
    if (!share) return;
    try { await navigator.clipboard.writeText(share.url); setCopied(true); setTimeout(() => setCopied(false), 2500); }
    catch { /* clipboard blocked — the field is selectable as a fallback */ }
  };

  const doPrint = () => { setShowExport(false); setTimeout(() => window.print(), 50); };
  const exportTxt = () => { if (project) download(safeFilename(project.title, 'txt'), resumeToText(project.data), 'text/plain'); setShowExport(false); };
  const exportJson = () => {
    if (!project) return;
    download(safeFilename(project.title, 'json'), JSON.stringify(buildBackup(profile, [project as ProjectEnvelope]), null, 2));
    setShowExport(false);
  };
  const exportDocx = async () => {
    if (!project) return;
    setShowExport(false);
    setBusy('Generating DOCX…');
    try {
      const blob = await resumeToDocxBlob(project.data);
      downloadBlob(safeFilename(project.title, 'docx'), blob);
    } catch {
      alert('Sorry — DOCX export failed for this content.');
    } finally {
      setBusy(null);
    }
  };
  const exportPdf = async () => {
    if (!project) return;
    setShowExport(false);
    setBusy('Generating PDF…');
    try {
      const { resumeToPdf } = await import('../../services/exports/pdf');
      const { bytes, droppedNonLatin } = await resumeToPdf(project.data);
      downloadBlob(safeFilename(project.title, 'pdf'), new Blob([bytes as BlobPart], { type: 'application/pdf' }));
      if (droppedNonLatin) alert('Heads up: some non-Latin characters (e.g. Hindi) aren’t available in the standard PDF fonts, so they were left out of this vector PDF. Use “Print / Save as PDF” to keep those scripts exactly.');
    } catch (e) {
      console.error(e);
      alert('Sorry — vector PDF export failed. You can use “Print / Save as PDF” instead.');
    } finally {
      setBusy(null);
    }
  };
  const exportHtml = async () => {
    if (!project) return;
    setShowExport(false);
    setBusy('Building HTML…');
    try {
      const html = await resumeToStandaloneHtml(project.data, project.title);
      download(safeFilename(project.title, 'html'), html, 'text/html');
    } catch {
      alert('Sorry — standalone HTML export failed.');
    } finally {
      setBusy(null);
    }
  };

  // --- Version snapshots ---
  const saveVersion = () => {
    if (!project) return;
    const n = project.data.snapshots.length + 1;
    const name = window.prompt('Name this version', `Version ${n}`);
    if (name === null) return;
    const d = project.data;
    const snap: ResumeSnapshot = {
      id: uid('ver'), name: name.trim() || `Version ${n}`, createdAt: Date.now(),
      content: structuredClone(d.content), templateId: d.templateId, design: structuredClone(d.design),
      sectionOrder: [...d.sectionOrder], hiddenSections: [...d.hiddenSections],
    };
    commit((prev) => ({ ...prev, snapshots: [snap, ...prev.snapshots] }), false);
  };
  const restoreVersion = (snap: ResumeSnapshot) => {
    commit((prev) => ({
      ...prev,
      content: structuredClone(snap.content), templateId: snap.templateId, design: structuredClone(snap.design),
      sectionOrder: [...snap.sectionOrder], hiddenSections: [...snap.hiddenSections],
    }), true);
    setShowVersions(false);
  };
  const deleteVersion = (sid: string) =>
    commit((prev) => ({ ...prev, snapshots: prev.snapshots.filter((s) => s.id !== sid) }), false);

  if (missing) {
    return (
      <div className="content" style={{ textAlign: 'center', paddingTop: 50 }}>
        <h2>Resume not found</h2>
        <p className="muted">It may have been deleted, or this device has different local data.</p>
        <Link className="btn btn-primary" to="/">Back to dashboard</Link>
      </div>
    );
  }
  if (!project) return <div className="content" style={{ paddingTop: 50, textAlign: 'center' }}><p className="muted">Loading resume…</p></div>;

  const saveText = save === 'saving' ? 'Saving…' : save === 'saved' ? 'Saved locally' : save === 'error' ? 'Save failed' : '';

  return (
    <div>
      {/* Toolbar */}
      <div className="panel-head no-print" style={{ position: 'sticky', top: 53, gap: 10, zIndex: 40 }}>
        <Link className="btn btn-sm btn-ghost btn-icon" to="/" aria-label="Back to dashboard"><Icon name="home" /></Link>
        <input
          className="input"
          style={{ maxWidth: 320, fontWeight: 600 }}
          value={project.title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="Resume title"
        />
        <span className="save-pill" role="status" aria-live="polite"><span className={`save-dot ${save}`} />{busy ?? saveText}</span>
        <span className="spacer" />
        <button className={`btn btn-sm ${editing ? 'btn-primary' : ''}`} onClick={() => { setEditing((v) => !v); setRearrange(false); setPane('preview'); }} aria-pressed={editing} title="Edit text directly on the page">
          <Icon name={editing ? 'check' : 'file'} size={15} /> {editing ? 'Editing' : 'Edit on page'}
        </button>
        <button className={`btn btn-sm ${rearrange ? 'btn-primary' : ''}`} onClick={() => { setRearrange((v) => !v); setEditing(false); setPane('preview'); }} aria-pressed={rearrange} title="Drag sections on the preview to reorder them">
          <Icon name={rearrange ? 'check' : 'drag'} size={15} /> {rearrange ? 'Done' : 'Rearrange'}
        </button>
        <button className="btn btn-sm btn-ghost btn-icon" onClick={undo} disabled={past.current.length === 0} aria-label="Undo" title="Undo (Ctrl+Z)"><Icon name="chevron-up" style={{ transform: 'rotate(-90deg)' }} /></button>
        <button className="btn btn-sm btn-ghost btn-icon" onClick={redo} disabled={future.current.length === 0} aria-label="Redo" title="Redo (Ctrl+Shift+Z)"><Icon name="chevron-down" style={{ transform: 'rotate(-90deg)' }} /></button>
        <button className="btn btn-sm" onClick={() => setShowChecks(true)}>
          <Icon name={issueCount ? 'alert' : 'check'} size={15} /> Checks{issueCount ? ` (${issueCount})` : ''}
        </button>
        <button className="btn btn-sm" onClick={() => setShowWriting(true)} title="Rule-based writing suggestions">
          <Icon name="file" size={15} /> Writing{writingCount ? ` (${writingCount})` : ''}
        </button>
        <button className="btn btn-sm" onClick={() => setShowJobMatch(true)} title="Match your resume against a job description">
          <Icon name="check" size={15} /> Job Match{jobText.trim() ? ` (${jobMatch.score}%)` : ''}
        </button>
        <button className="btn btn-sm" onClick={() => setShowAts(true)} title="ATS X-Ray, 6-second recruiter check & bullet coach">
          <Icon name="file" size={15} /> ATS X-Ray{ats ? ` (${ats.heat.score}%)` : ''}
        </button>
        <button className="btn btn-sm btn-ghost" onClick={() => setShowVersions(true)} title="Version snapshots">
          <Icon name="copy" size={15} /> Versions{project.data.snapshots.length ? ` (${project.data.snapshots.length})` : ''}
        </button>
        <button className="btn btn-sm btn-ghost" onClick={duplicate} title="Duplicate as a separate resume">Duplicate</button>
        <span className="save-pill" title="Estimated printed page count" style={{ color: pageInfo.overflow ? 'var(--warning)' : 'var(--text-faint)' }}>
          <Icon name="file" size={13} /> {pageInfo.pages} page{pageInfo.pages > 1 ? 's' : ''}
        </span>
        {pageInfo.overflow && <button className="btn btn-sm" onClick={fitToPage} title="Scale the resume down to fit one page">Fit to page</button>}
        <div style={{ position: 'relative' }}>
          <button className="btn btn-sm btn-primary" onClick={() => setShowExport((s) => !s)}><Icon name="download" size={15} /> Export</button>
          {showExport && (
            <div className="card" style={{ position: 'absolute', right: 0, top: '110%', zIndex: 60, padding: 6, minWidth: 230 }} onMouseLeave={() => setShowExport(false)}>
              <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={doShare}><Icon name="share" size={15} /> Share a read-only link</button>
              <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={exportPdf}><Icon name="download" size={15} /> PDF — selectable &amp; ATS-friendly (.pdf)</button>
              <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={doPrint}><Icon name="print" size={15} /> Print / Save as PDF (exact design)</button>
              <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={exportHtml}><Icon name="file" size={15} /> Standalone web page (.html)</button>
              <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={exportDocx}><Icon name="file" size={15} /> Word document (.docx)</button>
              <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={exportTxt}><Icon name="file" size={15} /> Plain text (.txt)</button>
              <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={exportJson}><Icon name="download" size={15} /> Backup this resume (.json)</button>
              <p className="muted" style={{ fontSize: 11.5, margin: '6px 8px 2px' }}>The <strong>.pdf</strong> export is real selectable text (great for ATS), single-column, generated right here. <strong>Print / Save as PDF</strong> reproduces the exact template design (turn OFF headers/footers). DOCX is a clean single-column layout.</p>
            </div>
          )}
        </div>
      </div>

      {/* Mobile pane tabs */}
      <div className="studio-tabs no-print">
        <button className={pane === 'content' ? 'active' : ''} onClick={() => setPane('content')}>Content</button>
        <button className={pane === 'preview' ? 'active' : ''} onClick={() => setPane('preview')}>Preview</button>
        <button className={pane === 'design' ? 'active' : ''} onClick={() => setPane('design')}>Design</button>
      </div>

      <div className="studio">
        <div className={`studio-panel studio-pane ${pane === 'content' ? 'active' : ''}`}>
          <div className="panel-head no-print">Content
            <span className="spacer" />
            <button className="btn btn-sm btn-ghost" onClick={importFromProfile} title="Pull content from your Career Profile">From Profile</button>
          </div>
          <ResumeEditor content={project.data.content} patch={patchContent} />
        </div>

        <div className={`studio-center studio-pane ${pane === 'preview' ? 'active' : ''}`}>
          {editing && (
            <div className="no-print" style={{ background: 'var(--accent-soft)', color: 'var(--accent)', padding: '8px 16px', fontSize: 13, fontWeight: 600, textAlign: 'center' }}>
              Editing on the page — click any dashed field to change it. Enter saves, Esc cancels. This edits the same data as the Content panel.
            </div>
          )}
          <div className="preview-wrap" ref={previewRef}>
            <ResumePreview data={project.data} editing={editing} commit={patchContent} rearrange={rearrange}
              onReorder={(order, sidebar) => patchData((d) => ({ ...d, sectionOrder: order, design: sidebar ? { ...d.design, sidebarSections: sidebar } : d.design }))} />
          </div>
        </div>

        <div className={`studio-panel studio-pane ${pane === 'design' ? 'active' : ''}`}>
          <div className="panel-head no-print">Design</div>
          <DesignPanel data={project.data} patchData={patchData} />
        </div>
      </div>

      {/* Checks drawer */}
      {showChecks && (
        <div role="dialog" aria-modal="true" aria-label="Resume checks" className="no-print" onClick={() => setShowChecks(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)', zIndex: 90, display: 'flex', justifyContent: 'flex-end' }}>
          <div className="card" onClick={(e) => e.stopPropagation()} style={{ width: 'min(420px, 100%)', height: '100%', borderRadius: 0, overflow: 'auto' }}>
            <div className="panel-head">Resume checks <span className="spacer" /><button className="btn btn-sm btn-ghost btn-icon" aria-label="Close" onClick={() => setShowChecks(false)}><Icon name="x" /></button></div>
            <div className="panel-pad">
              <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>Deterministic checks run locally. They are guidance only and never a guarantee of any outcome.</p>
              {findings.map((f) => (
                <div key={f.id} className="entry" style={{ display: 'flex', gap: 10 }}>
                  <span className={`sev-${f.severity}`} style={{ marginTop: 1 }}>
                    <Icon name={f.severity === 'error' ? 'alert' : f.severity === 'warning' ? 'alert' : f.id === 'ok' ? 'check' : 'info'} size={17} />
                  </span>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>{f.message}</div>
                    {f.hint && <div className="muted" style={{ fontSize: 12.5 }}>{f.hint}</div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Writing assistant drawer */}
      {showWriting && (
        <div role="dialog" aria-modal="true" aria-label="Writing suggestions" className="no-print" onClick={() => setShowWriting(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)', zIndex: 90, display: 'flex', justifyContent: 'flex-end' }}>
          <div className="card" onClick={(e) => e.stopPropagation()} style={{ width: 'min(440px, 100%)', height: '100%', borderRadius: 0, overflow: 'auto' }}>
            <div className="panel-head">Writing assistant <span className="spacer" /><button className="btn btn-sm btn-ghost btn-icon" aria-label="Close" onClick={() => setShowWriting(false)}><Icon name="x" /></button></div>
            <div className="panel-pad">
              <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>Rule-based suggestions, computed locally — no AI, nothing is sent anywhere. Guidance only; it never rewrites your words or invents facts.</p>
              {writingFindings.map((f) => (
                <div key={f.id} className="entry" style={{ display: 'flex', gap: 10 }}>
                  <span className={`sev-${f.severity}`} style={{ marginTop: 1 }}><Icon name={f.severity === 'warning' ? 'alert' : f.id === 'ok' ? 'check' : 'info'} size={16} /></span>
                  <div>
                    {f.where && <div className="faint" style={{ fontSize: 11.5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{f.where}</div>}
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>{f.message}</div>
                    {f.hint && <div className="muted" style={{ fontSize: 12.5 }}>{f.hint}</div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Job match drawer */}
      {showJobMatch && (
        <div role="dialog" aria-modal="true" aria-label="Job match" className="no-print" onClick={() => setShowJobMatch(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)', zIndex: 90, display: 'flex', justifyContent: 'flex-end' }}>
          <div className="card" onClick={(e) => e.stopPropagation()} style={{ width: 'min(460px, 100%)', height: '100%', borderRadius: 0, overflow: 'auto' }}>
            <div className="panel-head">Job match <span className="spacer" /><button className="btn btn-sm btn-ghost btn-icon" aria-label="Close" onClick={() => setShowJobMatch(false)}><Icon name="x" /></button></div>
            <div className="panel-pad">
              <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>Paste a job description. Everything runs locally — nothing is sent anywhere. The score reflects how many of the role’s key terms already appear in your resume. It’s a tailoring guide, not a guarantee; only add terms that are genuinely true of you.</p>
              <textarea className="textarea" rows={6} placeholder="Paste the job description here…" value={jobText} onChange={(e) => saveJobText(e.target.value)} style={{ width: '100%' }} />
              {jobText.trim() && (jobMatch.total > 0 ? (
                <>
                  <div className="row" style={{ alignItems: 'center', gap: 10, margin: '12px 0 4px' }}>
                    <strong style={{ fontSize: 22, color: jobMatch.score >= 60 ? 'var(--success, #15803d)' : jobMatch.score >= 35 ? 'var(--warning)' : 'var(--danger, #b91c1c)' }}>{jobMatch.score}%</strong>
                    <span className="muted" style={{ fontSize: 13 }}>{jobMatch.matchedCount} of {jobMatch.total} key terms covered</span>
                  </div>
                  <div style={{ height: 8, borderRadius: 5, background: 'var(--border)', overflow: 'hidden', marginBottom: 14 }}>
                    <div style={{ width: `${jobMatch.score}%`, height: '100%', background: jobMatch.score >= 60 ? 'var(--success, #15803d)' : jobMatch.score >= 35 ? 'var(--warning)' : 'var(--danger, #b91c1c)' }} />
                  </div>
                  {jobMatch.terms.some((t) => !t.matched) && (
                    <>
                      <h4 style={{ margin: '0 0 6px' }}>Missing from your resume</h4>
                      <p className="faint" style={{ fontSize: 12, marginTop: 0 }}>Consider weaving in any that truly apply to you.</p>
                      <div className="chips" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
                        {jobMatch.terms.filter((t) => !t.matched).map((t) => (
                          <span key={t.term} style={{ fontSize: 12.5, padding: '3px 9px', borderRadius: 999, background: 'var(--accent-soft)', color: 'var(--accent)', border: '1px solid var(--border)' }}>{t.term}{t.count > 1 ? <span style={{ opacity: 0.6 }}> ×{t.count}</span> : null}</span>
                        ))}
                      </div>
                    </>
                  )}
                  {jobMatch.terms.some((t) => t.matched) && (
                    <>
                      <h4 style={{ margin: '0 0 6px' }}>Already covered</h4>
                      <div className="chips" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {jobMatch.terms.filter((t) => t.matched).map((t) => (
                          <span key={t.term} title={t.via ? `matched via "${t.via}"` : undefined} style={{ fontSize: 12.5, padding: '3px 9px', borderRadius: 999, background: 'var(--bg-soft, rgba(21,128,61,0.12))', color: 'var(--success, #15803d)', border: '1px solid var(--border)' }}>✓ {t.term}{t.via ? <span style={{ opacity: 0.7 }}> (as “{t.via}”)</span> : null}</span>
                        ))}
                      </div>
                    </>
                  )}
                  <details style={{ marginTop: 16 }}>
                    <summary style={{ cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Highlight terms in the job description</summary>
                    <p className="faint" style={{ fontSize: 12, margin: '8px 0' }}><span style={{ color: 'var(--success, #15803d)' }}>■</span> covered · <span style={{ color: 'var(--accent)' }}>■</span> still missing. Synonyms (JS ↔ JavaScript) count as covered.</p>
                    <JdHighlight text={jobText} terms={jobMatch.terms} />
                  </details>
                </>
              ) : (
                <p className="faint" style={{ fontSize: 13, textAlign: 'center', marginTop: 16 }}>No clear key terms found — try pasting a fuller description.</p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ATS X-Ray drawer */}
      {showAts && ats && (
        <div role="dialog" aria-modal="true" aria-label="ATS X-Ray" className="no-print" onClick={() => setShowAts(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)', zIndex: 90, display: 'flex', justifyContent: 'flex-end' }}>
          <div className="card" onClick={(e) => e.stopPropagation()} style={{ width: 'min(480px, 100%)', height: '100%', borderRadius: 0, overflow: 'auto' }}>
            <div className="panel-head">ATS X-Ray <span className="spacer" /><button className="btn btn-sm btn-ghost btn-icon" aria-label="Close" onClick={() => setShowAts(false)}><Icon name="x" /></button></div>
            <div className="panel-pad">
              <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>A local, deterministic read on how recruiters and tracking systems will see this resume. Nothing is sent anywhere — it’s guidance, not a guarantee.</p>

              <div className="row" style={{ alignItems: 'center', gap: 10, margin: '6px 0 2px' }}>
                <strong style={{ fontSize: 22, color: ats.heat.score >= 80 ? 'var(--success, #15803d)' : ats.heat.score >= 50 ? 'var(--warning)' : 'var(--danger, #b91c1c)' }}>{ats.heat.score}%</strong>
                <span className="muted" style={{ fontSize: 13 }}>6-second recruiter impression</span>
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: '8px 0 16px' }}>
                {ats.heat.items.map((i) => (
                  <li key={i.label} style={{ display: 'flex', gap: 8, alignItems: 'baseline', fontSize: 13, padding: '3px 0' }}>
                    <span style={{ color: i.ok ? 'var(--success, #15803d)' : 'var(--text-faint)' }}>{i.ok ? '✓' : '○'}</span>
                    <span>{i.label}{i.detail ? <span className="faint"> — {i.detail}</span> : null}</span>
                  </li>
                ))}
              </ul>

              <h4 style={{ margin: '0 0 6px' }}>ATS X-Ray</h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 16px' }}>
                {ats.xray.map((f) => (
                  <li key={f.label} style={{ display: 'flex', gap: 8, alignItems: 'baseline', fontSize: 13, padding: '3px 0' }}>
                    <span style={{ color: f.status === 'pass' ? 'var(--success, #15803d)' : f.status === 'warn' ? 'var(--warning)' : 'var(--danger, #b91c1c)' }}>{f.status === 'pass' ? '✓' : f.status === 'warn' ? '!' : '✕'}</span>
                    <span>{f.label}{f.detail ? <span className="faint"> — {f.detail}</span> : null}</span>
                  </li>
                ))}
              </ul>

              <h4 style={{ margin: '0 0 2px' }}>Bullet coach (XYZ)</h4>
              <p className="faint" style={{ fontSize: 12, marginTop: 0 }}>{ats.bulletStats.quantified} of {ats.bulletStats.total} bullets show a metric. Aim for “Accomplished <strong>X</strong>, measured by <strong>Y</strong>, by doing <strong>Z</strong>.”</p>
              {ats.bullets.length === 0 ? (
                <p className="faint" style={{ fontSize: 13 }}>{ats.bulletStats.total ? 'Every bullet looks strong — nice work.' : 'Add some experience bullets to get coaching.'}</p>
              ) : ats.bullets.map((b, idx) => (
                <div key={idx} style={{ borderLeft: '2px solid var(--warning)', paddingLeft: 10, margin: '0 0 12px' }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-faint)' }}>{b.where}</div>
                  <div style={{ fontSize: 13, margin: '2px 0 4px' }}>{b.text}</div>
                  <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12.5, color: 'var(--text-soft, #555)' }}>
                    {b.issues.map((is, j) => <li key={j}>{is}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Versions drawer */}
      {showVersions && (
        <div role="dialog" aria-modal="true" aria-label="Versions" className="no-print" onClick={() => setShowVersions(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)', zIndex: 90, display: 'flex', justifyContent: 'flex-end' }}>
          <div className="card" onClick={(e) => e.stopPropagation()} style={{ width: 'min(420px, 100%)', height: '100%', borderRadius: 0, overflow: 'auto' }}>
            <div className="panel-head">Version snapshots <span className="spacer" /><button className="btn btn-sm btn-ghost btn-icon" aria-label="Close" onClick={() => setShowVersions(false)}><Icon name="x" /></button></div>
            <div className="panel-pad">
              <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>Save a named snapshot of this resume’s content and design, then restore it later. Snapshots live inside this resume.</p>
              <button className="btn btn-primary" style={{ width: '100%' }} onClick={saveVersion}><Icon name="plus" size={15} /> Save current as version</button>
              {project.data.snapshots.length === 0 ? (
                <p className="faint" style={{ fontSize: 13, textAlign: 'center', marginTop: 16 }}>No versions saved yet.</p>
              ) : (
                <div className="stack" style={{ gap: 8, marginTop: 12 }}>
                  {project.data.snapshots.map((s) => (
                    <div key={s.id} className="entry" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</div>
                        <div className="faint" style={{ fontSize: 12 }}>{s.templateId} · saved {relTime(s.createdAt)}</div>
                      </div>
                      <button className="btn btn-sm btn-ghost" onClick={() => setCompareSnap(s)} title="Compare with current">Compare</button>
                      <button className="btn btn-sm" onClick={() => restoreVersion(s)}>Restore</button>
                      <button className="btn btn-sm btn-ghost btn-icon btn-danger" aria-label="Delete version" onClick={() => deleteVersion(s.id)}><Icon name="trash" size={15} /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Version comparison */}
      {compareSnap && (() => {
        const diff = diffContent(compareSnap.content, project.data.content);
        return (
          <div role="dialog" aria-modal="true" aria-label="Compare versions" className="no-print" onClick={() => setCompareSnap(null)}
            style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 95, display: 'grid', placeItems: 'center', padding: 16 }}>
            <div className="card" onClick={(e) => e.stopPropagation()} style={{ width: 'min(640px, 100%)', maxHeight: '86vh', overflow: 'auto', padding: 20 }}>
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                <h3>Compare</h3>
                <button className="btn btn-sm btn-ghost btn-icon" aria-label="Close" onClick={() => setCompareSnap(null)}><Icon name="x" /></button>
              </div>
              <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>“{compareSnap.name}” → current. Content differences only.</p>
              {!diff.changed ? (
                <p className="faint" style={{ textAlign: 'center', padding: '20px 0' }}>No content differences — the current resume matches this version.</p>
              ) : (
                <>
                  {diff.fields.length > 0 && (
                    <div className="entry">
                      <strong style={{ fontSize: 13 }}>Changed fields</strong>
                      {diff.fields.map((f) => (
                        <div key={f.label} style={{ fontSize: 13, marginTop: 6 }}>
                          <div style={{ fontWeight: 600 }}>{f.label}</div>
                          <div className="sev-error" style={{ textDecoration: 'line-through', opacity: 0.8 }}>{f.from || '(empty)'}</div>
                          <div className="sev-info" style={{ color: 'var(--ok)' }}>{f.to || '(empty)'}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {diff.lists.map((l) => (
                    <div className="entry" key={l.section}>
                      <strong style={{ fontSize: 13 }}>{l.section}</strong>
                      {l.added.map((x, i) => <div key={`a${i}`} style={{ fontSize: 13, color: 'var(--ok)' }}>+ added: {x}</div>)}
                      {l.removed.map((x, i) => <div key={`r${i}`} className="sev-error" style={{ fontSize: 13 }}>− removed: {x}</div>)}
                      {l.modified.map((x, i) => <div key={`m${i}`} className="sev-warning" style={{ fontSize: 13 }}>~ changed: {x}</div>)}
                    </div>
                  ))}
                </>
              )}
              <div className="row" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
                <button className="btn btn-ghost" onClick={() => setCompareSnap(null)}>Close</button>
                <button className="btn btn-primary" onClick={() => { restoreVersion(compareSnap); setCompareSnap(null); }}>Restore this version</button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Share link modal */}
      {share && (
        <div role="dialog" aria-modal="true" aria-label="Share resume" className="no-print" onClick={() => setShare(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 95, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div className="card" onClick={(e) => e.stopPropagation()} style={{ width: 'min(560px, 100%)', padding: 20 }}>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
              <h3 style={{ margin: 0 }}>Share a read-only link</h3>
              <button className="btn btn-sm btn-ghost btn-icon" aria-label="Close" onClick={() => setShare(null)}><Icon name="x" /></button>
            </div>
            <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>
              The whole resume is encoded inside this link — nothing is uploaded and there is no account. Anyone who opens it sees a clean, read-only copy they can print or save as PDF.
            </p>
            <div className="field">
              <input className="input" readOnly value={share.url} onFocus={(e) => e.currentTarget.select()} aria-label="Share link" />
            </div>

            {/* QR code for the link */}
            <div className="share-qr">
              {qrState === 'loading' && <p className="faint" style={{ fontSize: 13 }}>Generating QR code…</p>}
              {qrState === 'ok' && qr && (
                <>
                  <div className="share-qr-img" aria-label="QR code for the share link" dangerouslySetInnerHTML={{ __html: qr.svg }} />
                  <div className="share-qr-side">
                    <p className="faint" style={{ fontSize: 12, margin: '0 0 8px' }}>
                      Scan to open the read-only resume on a phone.{qr.modules >= 120 ? ' This code is dense (the resume is large) — show or print it big, and keep the camera close.' : ''} Removing the photo in Design makes it smaller and easier to scan.
                    </p>
                    <button className="btn btn-sm btn-ghost" onClick={downloadQr}><Icon name="download" size={14} /> Download QR (SVG)</button>
                  </div>
                </>
              )}
              {qrState === 'toolong' && (
                <p className="faint" style={{ fontSize: 12.5, margin: 0 }}>
                  This link is too long to turn into a QR code — it carries the whole resume (likely including a photo). Remove the photo in Design, or just share the link above.
                </p>
              )}
            </div>

            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
              <span className="faint" style={{ fontSize: 11.5 }}>
                {share.url.length > 8000 ? 'This link is long (it includes a photo) — some chat apps may truncate it. Remove the photo in Design for a shorter link.' : `${share.url.length.toLocaleString()} characters`}
              </span>
              <div className="row" style={{ gap: 6 }}>
                <a className="btn btn-sm btn-ghost" href={share.url} target="_blank" rel="noopener noreferrer">Open</a>
                <button className="btn btn-sm btn-primary" onClick={copyShare}>{copied ? 'Copied!' : 'Copy link'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
