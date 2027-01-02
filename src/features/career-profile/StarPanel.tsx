import { useState } from 'react';
import type { CareerProfile, StarStory } from '../../core/models/types';
import { useStore } from '../../state/store';
import { Icon } from '../../components/ui/Icon';
import { newStory, addStory, updateStory, deleteStory, storyToBullet, storySummary } from '../../services/star/star';

function Field({ label, value, onChange, rows = 2, placeholder }: { label: string; value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  return (
    <div className="field">
      <label>{label}</label>
      <textarea className="textarea" rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function StarPanel() {
  const { profile, updateProfile } = useStore();
  const stories = profile.stories ?? [];
  const [openId, setOpenId] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const add = () => {
    const s = newStory({ title: 'New story' });
    updateProfile((p: CareerProfile) => addStory(p, s));
    setOpenId(s.id);
  };
  const patch = (id: string, field: keyof StarStory, v: string) => updateProfile((p: CareerProfile) => updateStory(p, id, { [field]: v }));
  const remove = (s: StarStory) => { if (!window.confirm(`Delete the “${s.title || 'untitled'}” story? This can’t be undone.`)) return; updateProfile((p: CareerProfile) => deleteStory(p, s.id)); };
  const copyBullet = async (s: StarStory) => {
    const bullet = storyToBullet(s);
    if (!bullet) return;
    try { await navigator.clipboard.writeText(bullet); setCopied(s.id); setTimeout(() => setCopied((c) => (c === s.id ? null : c)), 1500); } catch { /* clipboard blocked */ }
  };

  return (
    <div className="card" style={{ maxWidth: 720, margin: '0 auto 18px' }}>
      <div className="panel-head">STAR story bank <span className="spacer" /><span className="faint" style={{ fontSize: 12 }}>Interview-ready examples</span></div>
      <div className="panel-pad">
        <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>
          Keep a bank of Situation · Task · Action · Result stories to reuse in interviews and applications. Turn any one into a results-first résumé bullet with one click. Stored locally on your profile.
        </p>

        <div className="row" style={{ marginBottom: stories.length ? 12 : 0 }}>
          <button className="btn btn-primary" onClick={add}><Icon name="plus" size={15} /> Add a story</button>
        </div>

        {stories.length > 0 && (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {stories.map((s) => {
              const open = openId === s.id;
              return (
                <li key={s.id} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: open ? 12 : '8px 10px' }}>
                  <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <button className="btn-reset" onClick={() => setOpenId(open ? null : s.id)} style={{ textAlign: 'left', minWidth: 0, flex: 1, cursor: 'pointer', background: 'none', border: 'none', color: 'inherit' }}>
                      <div style={{ fontWeight: 600, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.title || 'Untitled story'}</div>
                      {!open && <div className="faint" style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{storySummary(s) || 'Empty — click to fill in'}</div>}
                    </button>
                    <div className="row" style={{ gap: 4, flexShrink: 0 }}>
                      <button className="btn btn-sm btn-ghost" onClick={() => copyBullet(s)} disabled={!storyToBullet(s)} title="Copy as a résumé bullet">{copied === s.id ? <><Icon name="check" size={13} /> Copied</> : <><Icon name="copy" size={13} /> Bullet</>}</button>
                      <button className="btn btn-sm btn-ghost btn-icon" onClick={() => remove(s)} aria-label="Delete"><Icon name="trash" size={14} /></button>
                      <button className="btn btn-sm btn-ghost btn-icon" onClick={() => setOpenId(open ? null : s.id)} aria-label={open ? 'Collapse' : 'Expand'}><Icon name={open ? 'chevron-up' : 'chevron-down'} size={14} /></button>
                    </div>
                  </div>
                  {open && (
                    <div style={{ marginTop: 10 }}>
                      <div className="field"><label>Title</label><input className="input" value={s.title} placeholder="e.g. Cut dashboard load time" onChange={(e) => patch(s.id, 'title', e.target.value)} /></div>
                      <Field label="Situation" value={s.situation} onChange={(v) => patch(s.id, 'situation', v)} placeholder="The context / challenge you faced" />
                      <Field label="Task" value={s.task} onChange={(v) => patch(s.id, 'task', v)} placeholder="What you were responsible for" />
                      <Field label="Action" value={s.action} onChange={(v) => patch(s.id, 'action', v)} placeholder="What you actually did (start with a strong verb)" />
                      <Field label="Result" value={s.result} onChange={(v) => patch(s.id, 'result', v)} placeholder="The measurable outcome (numbers help)" />
                      <div className="field"><label>Tags</label><input className="input" value={s.tags} placeholder="leadership, performance, react" onChange={(e) => patch(s.id, 'tags', e.target.value)} /></div>
                      {storyToBullet(s) && (
                        <div className="card" style={{ padding: 10, background: 'var(--surface)', fontSize: 13 }}>
                          <div className="faint" style={{ fontSize: 11, marginBottom: 3 }}>Résumé bullet preview</div>
                          • {storyToBullet(s)}
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
