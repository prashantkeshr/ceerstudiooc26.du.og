import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { ResumeData } from '../../core/models/types';
import { decodeShared, type SharedResume } from '../../core/share/encode';
import { ResumePreview } from './ResumePreview';
import { Icon } from '../../components/ui/Icon';

function sharedToData(s: SharedResume): ResumeData {
  return {
    content: s.content,
    templateId: s.templateId,
    design: s.design,
    sectionOrder: s.sectionOrder,
    hiddenSections: s.hiddenSections,
    snapshots: [],
  };
}

/** Full-page, read-only viewer for a resume encoded in the URL. No shell, no store. */
export function SharedResumeView() {
  const [params] = useSearchParams();
  const token = params.get('r') ?? '';
  const [state, setState] = useState<'loading' | 'ok' | 'bad'>('loading');
  const [shared, setShared] = useState<SharedResume | null>(null);

  useEffect(() => {
    let alive = true;
    if (!token) { setState('bad'); return; }
    decodeShared(token).then((s) => {
      if (!alive) return;
      if (s) { setShared(s); setState('ok'); } else { setState('bad'); }
    });
    return () => { alive = false; };
  }, [token]);

  const data = useMemo(() => (shared ? sharedToData(shared) : null), [shared]);

  useEffect(() => {
    if (shared?.title) document.title = `${shared.title} — Resume`;
  }, [shared]);

  return (
    <div className="shared-view">
      <header className="shared-bar no-print">
        <Link to="/" className="shared-brand"><img className="shared-logo" src={`${import.meta.env.BASE_URL}brand-mark.png`} alt="" width={26} height={26} /> Career Studio</Link>
        <span className="spacer" />
        {state === 'ok' && (
          <button className="btn btn-sm" onClick={() => window.print()}><Icon name="print" size={14} /> Print / Save as PDF</button>
        )}
        <Link to="/" className="btn btn-sm btn-primary">Create your own — free</Link>
      </header>

      {state === 'loading' && <div className="shared-msg"><p className="muted">Opening shared resume…</p></div>}

      {state === 'bad' && (
        <div className="shared-msg">
          <h2>This link couldn’t be opened</h2>
          <p className="muted">The share link is incomplete or was damaged in transit. Ask the sender for a fresh link, or build your own.</p>
          <Link to="/" className="btn btn-primary">Open Career Studio</Link>
        </div>
      )}

      {state === 'ok' && data && (
        <>
          <div className="preview-wrap shared-paper">
            <ResumePreview data={data} />
          </div>
          <p className="shared-foot no-print muted">
            Shared privately — this resume lives entirely inside the link, nothing was uploaded.
          </p>
        </>
      )}
    </div>
  );
}
