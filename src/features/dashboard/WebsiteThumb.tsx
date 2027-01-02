import { memo, useEffect, useRef, useState } from 'react';
import type { CareerProfile, WebsiteData } from '../../core/models/types';
import { newWebsiteProject } from '../../core/models/factory';
import { renderPreviewHtml } from '../../services/website/generate';

/** A brand accent per theme so the gallery reads as a varied set, not one site. */
const THEME_ACCENT: Record<string, string> = {
  standard: '#2563eb', sidebar: '#0f766e', minimal: '#334155', aurora: '#7c3aed',
  cards: '#db2777', terminal: '#22c55e', editorial: '#b45309', aside: '#0ea5e9',
};

function themeData(templateId: string, profile: CareerProfile): WebsiteData {
  const data = newWebsiteProject({ title: 'preview', templateId, profile }).data;
  data.theme = { ...data.theme, accent: THEME_ACCENT[templateId] ?? data.theme.accent, dark: templateId === 'terminal' || templateId === 'aside', motion: 'none' };
  return data;
}

/**
 * A real, scaled-down preview of a personal-site theme. The heavy generated HTML
 * is only built and mounted once the card scrolls into view, so eight live
 * previews never block first paint.
 */
export const WebsiteThumb = memo(function WebsiteThumb({ templateId, profile, data }: {
  templateId?: string;
  profile?: CareerProfile;
  /** Render this exact saved site instead of a fresh themed sample. */
  data?: WebsiteData;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || html) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        const site = data ?? (templateId && profile ? themeData(templateId, profile) : null);
        if (site) setHtml(renderPreviewHtml(site));
        io.disconnect();
      }
    }, { rootMargin: '200px' });
    io.observe(el);
    return () => io.disconnect();
  }, [templateId, profile, data, html]);

  return (
    <div className="dash-site-frame" ref={ref}>
      {html
        ? <iframe title={`${templateId} theme preview`} srcDoc={html} loading="lazy" tabIndex={-1} aria-hidden />
        : <div className="dash-site-ph">Loading preview…</div>}
    </div>
  );
});
