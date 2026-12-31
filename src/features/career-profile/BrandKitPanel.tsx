import { useMemo, useState, type CSSProperties } from 'react';
import type { CareerProfile, FontKey } from '../../core/models/types';
import { useStore } from '../../state/store';
import { fontsByCategory } from '../resume-studio/fonts';
import { brandOf, applyBrandToProject, isBrandable } from '../../services/brand/brand';
import { Icon } from '../../components/ui/Icon';

const ACCENTS = ['#2563eb', '#1d4ed8', '#0d9488', '#7c3aed', '#db2777', '#dc2626', '#ea580c', '#9a3412', '#1f2937', '#334155'];

function FontSelect({ label, value, onChange }: { label: string; value: FontKey; onChange: (v: FontKey) => void }) {
  return (
    <div className="field">
      <label>{label}</label>
      <select className="select" value={value} onChange={(e) => onChange(e.target.value as FontKey)}>
        {fontsByCategory().map(([cat, fonts]) => (
          <optgroup key={cat} label={cat}>
            {fonts.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
          </optgroup>
        ))}
      </select>
    </div>
  );
}

export function BrandKitPanel() {
  const { profile, updateProfile, projects, saveProjectRecord } = useStore();
  const brand = useMemo(() => brandOf(profile), [profile]);
  const [synced, setSynced] = useState<number | null>(null);

  const set = (patch: Partial<typeof brand>) => {
    updateProfile((p: CareerProfile) => ({ ...p, brand: { ...brandOf(p), ...patch } }));
    setSynced(null);
  };

  const brandable = projects.filter((p) => !p.archived && isBrandable(p));
  const syncAll = async () => {
    if (brandable.length === 0) return;
    const n = brandable.length;
    if (!window.confirm(`Apply your brand (colour + fonts + page size + photo) to all ${n} document${n > 1 ? 's' : ''}? This changes only their look — never your content.`)) return;
    for (const p of brandable) await saveProjectRecord(applyBrandToProject(p, brand));
    setSynced(n);
  };

  const twoCol: CSSProperties = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 };

  return (
    <div className="card" style={{ maxWidth: 720, margin: '0 auto 18px' }}>
      <div className="panel-head">Brand Kit <span className="spacer" /><span className="faint" style={{ fontSize: 12 }}>One identity across every document</span></div>
      <div className="panel-pad">
        <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>
          Set your accent colour and fonts once. New documents start on-brand automatically, and you can push these to every existing document with one click. Only the look changes — never your content or a template’s layout.
        </p>

        <label style={{ display: 'block', fontSize: 13, fontWeight: 600, margin: '4px 0 6px' }}>Accent colour</label>
        <div className="swatches" style={{ marginBottom: 14, alignItems: 'center' }}>
          {ACCENTS.map((a) => (
            <button key={a} className={`swatch ${a.toLowerCase() === brand.accent.toLowerCase() ? 'active' : ''}`} style={{ background: a }} aria-label={`Accent ${a}`} onClick={() => set({ accent: a })} />
          ))}
          <input type="color" value={brand.accent} onChange={(e) => set({ accent: e.target.value })} aria-label="Custom accent colour" title="Custom colour"
            style={{ width: 30, height: 30, padding: 0, border: '1px solid var(--border)', borderRadius: 7, background: 'none', cursor: 'pointer' }} />
        </div>

        <div style={twoCol}>
          <FontSelect label="Heading font" value={brand.headingFont} onChange={(v) => set({ headingFont: v })} />
          <FontSelect label="Body font" value={brand.bodyFont} onChange={(v) => set({ bodyFont: v })} />
        </div>

        <div style={twoCol}>
          <div className="field">
            <label>Page size</label>
            <select className="select" value={brand.pageSize} onChange={(e) => set({ pageSize: e.target.value as 'a4' | 'letter' })}>
              <option value="a4">A4 (International)</option>
              <option value="letter">US Letter (North America)</option>
            </select>
          </div>
          <div className="field">
            <label>Photo shape</label>
            <select className="select" value={brand.photoShape} onChange={(e) => set({ photoShape: e.target.value as 'circle' | 'rounded' | 'square' })}>
              <option value="circle">Circle</option>
              <option value="rounded">Rounded</option>
              <option value="square">Square</option>
            </select>
          </div>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '2px 0 16px' }}>
          <input type="checkbox" checked={brand.showPhoto} onChange={(e) => set({ showPhoto: e.target.checked })} />
          <span style={{ fontSize: 13.5 }}>Show profile photo on documents</span>
        </label>

        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="faint" style={{ fontSize: 12 }}>
            {brandable.length === 0 ? 'No documents yet — new ones will use this brand.' : `${brandable.length} document${brandable.length > 1 ? 's' : ''} can be synced.`}
          </span>
          <button className="btn btn-primary" onClick={syncAll} disabled={brandable.length === 0}>
            <Icon name="check" size={15} /> Sync to all documents
          </button>
        </div>
        {synced !== null && (
          <p className="faint" style={{ fontSize: 12.5, color: 'var(--success, #15803d)', margin: '10px 0 0' }}>
            Brand applied to {synced} document{synced > 1 ? 's' : ''}. Open any to see it.
          </p>
        )}
      </div>
    </div>
  );
}
