import { memo, useEffect, useRef, useState } from 'react';
import type { CareerProfile, WebsiteData } from '../../core/models/types';
import { newWebsiteProject } from '../../core/models/factory';
import { renderPreviewHtml } from '../../services/website/generate';

function siteFor(templateId: string, accent: string, profile: CareerProfile): WebsiteData {
  const data = newWebsiteProject({ title: 'showcase', templateId, profile }).data;
  data.theme = { ...data.theme, accent, motion: 'none' };
  return data;
}

/** A lazily-mounted live iframe of a generated site, scaled to its frame. */
function LiveFrame({ site, className }: { site: WebsiteData; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [html, setHtml] = useState<string | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || html) return;
    const io = new IntersectionObserver((e) => {
      if (e.some((x) => x.isIntersecting)) { setHtml(renderPreviewHtml(site)); io.disconnect(); }
    }, { rootMargin: '300px' });
    io.observe(el);
    return () => io.disconnect();
  }, [site, html]);
  return (
    <div className={className} ref={ref}>
      {html && <iframe title="Live site preview" srcDoc={html} loading="lazy" tabIndex={-1} aria-hidden />}
    </div>
  );
}

/**
 * "Looks right on every screen" — the same generated site shown live on a
 * laptop and a phone, so the output, not a mockup, makes the point.
 */
export const DeviceShowcase = memo(function DeviceShowcase({ profile }: { profile: CareerProfile }) {
  const laptop = siteFor('aurora', '#7c3aed', profile);
  const phone = siteFor('standard', '#0ea5e9', profile);
  return (
    <div className="dash-devices">
      <div className="dash-devices-glow" aria-hidden />
      <div className="dash-devices-copy">
        <h2>Looks right on every screen.</h2>
        <p>Your personal site is a real, responsive, static website — it reshapes itself for a recruiter on a laptop and a hiring manager on their phone, with no extra work from you.</p>
      </div>
      <div className="dash-devices-stage" aria-hidden>
        <div className="dash-laptop">
          <div className="dash-laptop-screen"><LiveFrame site={laptop} className="dash-laptop-frame" /></div>
          <div className="dash-laptop-base" />
        </div>
        <div className="dash-phone">
          <div className="dash-phone-notch" />
          <LiveFrame site={phone} className="dash-phone-frame" />
        </div>
      </div>
    </div>
  );
});
