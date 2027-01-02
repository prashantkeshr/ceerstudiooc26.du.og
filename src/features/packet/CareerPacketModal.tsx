import { useMemo, useState } from 'react';
import type { CoverLetterProject, ProjectEnvelope, ResumeProject, WebsiteProject } from '../../core/models/types';
import { Icon } from '../../components/ui/Icon';
import { downloadBlob } from '../../services/exports/docx';
import { safeFilename } from '../../services/exports/backup';
import { buildPacketZip, packetBase, type PacketFormats } from '../../services/packet/packet';

/**
 * Bundle a résumé + cover letter + website into one recruiter-ready .zip,
 * entirely in the browser. Nothing is uploaded.
 */
export function CareerPacketModal({ projects, defaultName, onClose }: {
  projects: ProjectEnvelope[];
  defaultName: string;
  onClose: () => void;
}) {
  const resumes = useMemo(() => projects.filter((p): p is ResumeProject => p.type === 'resume' && !p.archived), [projects]);
  const letters = useMemo(() => projects.filter((p): p is CoverLetterProject => p.type === 'cover-letter' && !p.archived), [projects]);
  const sites = useMemo(() => projects.filter((p): p is WebsiteProject => p.type === 'website' && !p.archived), [projects]);

  const [resumeId, setResumeId] = useState(resumes[0]?.id ?? '');
  const [letterId, setLetterId] = useState(letters[0]?.id ?? '');
  const [siteId, setSiteId] = useState('');
  const [role, setRole] = useState('');
  const [formats, setFormats] = useState<PacketFormats>({ pdf: true, docx: true, txt: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const anyDoc = resumeId || letterId || siteId;
  const anyFormat = formats.pdf || formats.docx || formats.txt;
  const canBuild = !!anyDoc && (!!siteId || anyFormat) && !busy;

  const setFmt = (k: keyof PacketFormats) => setFormats((f) => ({ ...f, [k]: !f[k] }));

  const build = async () => {
    setBusy(true);
    setError(null);
    try {
      const blob = await buildPacketZip({
        applicantName: defaultName || 'Applicant',
        role: role.trim() || undefined,
        resume: resumes.find((p) => p.id === resumeId),
        coverLetter: letters.find((p) => p.id === letterId),
        website: sites.find((p) => p.id === siteId),
        formats,
      });
      const name = safeFilename(`${packetBase(defaultName || 'Applicant', role.trim() || undefined)}_Career_Packet`, 'zip');
      downloadBlob(name, blob);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not build the packet.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Career packet" onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', display: 'grid', placeItems: 'center', zIndex: 100, padding: 16 }}>
      <div className="card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520, width: '100%', padding: 20, maxHeight: '86vh', overflow: 'auto' }}>
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
          <h3 style={{ margin: 0 }}>Career packet</h3>
          <button className="btn btn-sm btn-ghost btn-icon" aria-label="Close" onClick={onClose}><Icon name="x" /></button>
        </div>
        <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>One recruiter-ready .zip with ATS-friendly filenames — built in your browser, never uploaded.</p>

        <div className="field">
          <label>Résumé</label>
          <select className="input" value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
            <option value="">— none —</option>
            {resumes.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Cover letter</label>
          <select className="input" value={letterId} onChange={(e) => setLetterId(e.target.value)}>
            <option value="">— none —</option>
            {letters.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Website <span className="faint" style={{ fontWeight: 400 }}>(added as a website/ folder)</span></label>
          <select className="input" value={siteId} onChange={(e) => setSiteId(e.target.value)}>
            <option value="">— none —</option>
            {sites.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Target role <span className="faint" style={{ fontWeight: 400 }}>(optional, used in filenames)</span></label>
          <input className="input" value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Senior Software Engineer" />
        </div>

        <div className="field">
          <label>Document formats</label>
          <div className="row" style={{ gap: 16, flexWrap: 'wrap' }}>
            <label className="row" style={{ gap: 6, fontSize: 14 }}><input type="checkbox" checked={formats.pdf} onChange={() => setFmt('pdf')} /> PDF</label>
            <label className="row" style={{ gap: 6, fontSize: 14 }}><input type="checkbox" checked={formats.docx} onChange={() => setFmt('docx')} /> Word (.docx)</label>
            <label className="row" style={{ gap: 6, fontSize: 14 }}><input type="checkbox" checked={formats.txt} onChange={() => setFmt('txt')} /> Plain text</label>
          </div>
        </div>

        {error && <p style={{ color: 'var(--danger, #dc2626)', fontSize: 13 }}>{error}</p>}
        <div className="row" style={{ gap: 8, marginTop: 8 }}>
          <button className="btn btn-primary" disabled={!canBuild} onClick={build}>
            <Icon name="download" size={16} /> {busy ? 'Building…' : 'Download packet (.zip)'}
          </button>
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
