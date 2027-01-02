import { memo, type CSSProperties } from 'react';
import type { CoverLetterData, PortfolioProject, ProjectEnvelope, ResumeData, WebsiteData } from '../../core/models/types';
import { TemplateThumb, thumbContent } from '../resume-studio/TemplateThumb';
import { WebsiteThumb } from './WebsiteThumb';

/** A small live preview of a saved project, for the "Your work" cards. */
export const ProjectThumb = memo(function ProjectThumb({ project }: { project: ProjectEnvelope }) {
  if (project.type === 'resume') {
    const d = project.data as ResumeData;
    return (
      <div className="dash-pthumb dash-pthumb-doc" aria-hidden>
        <TemplateThumb templateId={d.templateId} content={thumbContent(d.content)} pageSize={d.design?.pageSize ?? 'a4'} />
      </div>
    );
  }

  if (project.type === 'website') {
    return (
      <div className="dash-pthumb dash-pthumb-site" aria-hidden>
        <WebsiteThumb data={project.data as WebsiteData} />
      </div>
    );
  }

  if (project.type === 'cover-letter') {
    const d = project.data as CoverLetterData;
    return (
      <div className="dash-pthumb dash-pthumb-letter" aria-hidden>
        <div className="dash-letter" style={(d.design?.accent ? { '--r-accent': d.design.accent } : undefined) as unknown as CSSProperties}>
          <div className="dash-letter-name">{d.sender?.name || 'Cover letter'}</div>
          {d.subject && <div className="dash-letter-sub">{d.subject}</div>}
          <div className="dash-letter-lines">
            {Array.from({ length: 6 }).map((_, i) => <span key={i} style={{ width: `${92 - (i % 3) * 14}%` }} />)}
          </div>
        </div>
      </div>
    );
  }

  // Portfolio (or anything else) — show up to four project images, else a label.
  const imgs = ((project.data as { projects?: PortfolioProject[] })?.projects ?? [])
    .map((p) => p.image).filter((s): s is string => !!s).slice(0, 4);
  return (
    <div className="dash-pthumb dash-pthumb-portfolio" aria-hidden>
      {imgs.length
        ? <div className="dash-pf-grid" data-n={imgs.length}>{imgs.map((src, i) => <img key={i} src={src} alt="" />)}</div>
        : <div className="dash-pf-empty">Portfolio</div>}
    </div>
  );
});
