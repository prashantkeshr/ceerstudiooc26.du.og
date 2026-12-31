import { useState } from 'react';
import type { CareerProfile } from '../../core/models/types';
import { useStore } from '../../state/store';
import { Icon } from '../../components/ui/Icon';
import { savePersona, updatePersona, deletePersona, renamePersona, applyPersona } from '../../services/persona/persona';

function ago(ts: number): string {
  const d = Math.round((Date.now() - ts) / 86400000);
  if (d <= 0) return 'today';
  if (d === 1) return 'yesterday';
  return `${d}d ago`;
}

export function PersonaPanel() {
  const { profile, updateProfile } = useStore();
  const personas = profile.personas ?? [];
  const [newName, setNewName] = useState('');
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');

  const save = () => {
    const name = newName.trim();
    if (!name) return;
    updateProfile((p: CareerProfile) => savePersona(p, name));
    setNewName('');
  };
  const load = (id: string, name: string) => {
    if (!window.confirm(`Load the “${name}” persona? This replaces your profile’s current content (your brand, portfolio and other personas are kept). Save your current content as a persona first if you want to keep it.`)) return;
    updateProfile((p: CareerProfile) => applyPersona(p, id));
  };
  const overwrite = (id: string, name: string) => {
    if (!window.confirm(`Update “${name}” to match your current profile content?`)) return;
    updateProfile((p: CareerProfile) => updatePersona(p, id));
  };
  const remove = (id: string, name: string) => {
    if (!window.confirm(`Delete the “${name}” persona? This can’t be undone.`)) return;
    updateProfile((p: CareerProfile) => deletePersona(p, id));
  };
  const commitRename = (id: string) => {
    updateProfile((p: CareerProfile) => renamePersona(p, id, renameVal));
    setRenaming(null);
  };

  return (
    <div className="card" style={{ maxWidth: 720, margin: '0 auto 18px' }}>
      <div className="panel-head">Persona Kits <span className="spacer" /><span className="faint" style={{ fontSize: 12 }}>One profile, many tailored versions</span></div>
      <div className="panel-pad">
        <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>
          Save your current profile content as a named persona (e.g. “Backend”, “Leadership”), then switch between them. Loading a persona replaces your profile content only — your brand, portfolio and the other personas stay put.
        </p>

        <div className="row" style={{ gap: 8, marginBottom: personas.length ? 14 : 0 }}>
          <input className="input" style={{ flex: 1 }} placeholder="Name this persona (e.g. Backend-focused)" value={newName}
            onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') save(); }} />
          <button className="btn btn-primary" onClick={save} disabled={!newName.trim()}><Icon name="plus" size={15} /> Save current</button>
        </div>

        {personas.length > 0 && (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {personas.map((p) => (
              <li key={p.id} className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8, border: '1px solid var(--border)', borderRadius: 8, padding: '8px 10px' }}>
                {renaming === p.id ? (
                  <input className="input" style={{ flex: 1 }} autoFocus value={renameVal} onChange={(e) => setRenameVal(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') commitRename(p.id); if (e.key === 'Escape') setRenaming(null); }} onBlur={() => commitRename(p.id)} />
                ) : (
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</div>
                    <div className="faint" style={{ fontSize: 12 }}>saved {ago(p.savedAt)}</div>
                  </div>
                )}
                <div className="row" style={{ gap: 4, flexShrink: 0 }}>
                  <button className="btn btn-sm btn-primary" onClick={() => load(p.id, p.name)} title="Load this persona over your profile">Load</button>
                  <button className="btn btn-sm btn-ghost" onClick={() => overwrite(p.id, p.name)} title="Update to current content">Update</button>
                  <button className="btn btn-sm btn-ghost btn-icon" onClick={() => { setRenaming(p.id); setRenameVal(p.name); }} aria-label="Rename"><Icon name="file" size={14} /></button>
                  <button className="btn btn-sm btn-ghost btn-icon" onClick={() => remove(p.id, p.name)} aria-label="Delete"><Icon name="trash" size={14} /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
