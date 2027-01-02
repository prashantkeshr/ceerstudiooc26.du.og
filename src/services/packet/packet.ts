import type { CoverLetterProject, ResumeProject, WebsiteProject } from '../../core/models/types';
import { safeFilename } from '../exports/backup';

// ---------------------------------------------------------------------------
// Career Packet — bundle a résumé, cover letter and (optionally) a personal
// website into ONE .zip with recruiter-friendly filenames, entirely in the
// browser. Heavy exporters (pdf-lib, docx, JSZip) are imported dynamically so
// they never weigh down the initial load.
// ---------------------------------------------------------------------------

export interface PacketFormats {
  pdf: boolean;
  docx: boolean;
  txt: boolean;
}

export interface PacketInput {
  applicantName: string;
  /** Optional target role — folded into filenames when present. */
  role?: string;
  resume?: ResumeProject;
  coverLetter?: CoverLetterProject;
  website?: WebsiteProject;
  formats: PacketFormats;
}

/** ATS-friendly base like "Avery_Sample_Software_Engineer". */
export function packetBase(name: string, role?: string): string {
  const joined = [name, role].filter(Boolean).join(' ');
  // safeFilename collapses to `<base>.x`; strip the extension to reuse its rules.
  return safeFilename(joined || 'Career', 'x').replace(/\.x$/, '');
}

function fileLine(path: string): string {
  return `  • ${path}`;
}

/** Build the packet as a Blob (a .zip). Empty selection → a README-only zip. */
export async function buildPacketZip(input: PacketInput): Promise<Blob> {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const base = packetBase(input.applicantName, input.role);
  const included: string[] = [];

  if (input.resume) {
    const data = input.resume.data;
    if (input.formats.pdf) {
      const { resumeToPdf } = await import('../exports/pdf');
      const { bytes } = await resumeToPdf(data);
      const name = `${base}_Resume.pdf`;
      zip.file(name, bytes);
      included.push(name);
    }
    if (input.formats.docx) {
      const { resumeToDocxBlob } = await import('../exports/docx');
      const blob = await resumeToDocxBlob(data);
      const name = `${base}_Resume.docx`;
      zip.file(name, await blob.arrayBuffer());
      included.push(name);
    }
    if (input.formats.txt) {
      const { resumeToText } = await import('../exports/text');
      const name = `${base}_Resume.txt`;
      zip.file(name, resumeToText(data));
      included.push(name);
    }
  }

  if (input.coverLetter) {
    const data = input.coverLetter.data;
    if (input.formats.pdf) {
      const { coverLetterToPdf } = await import('../exports/pdf');
      const { bytes } = await coverLetterToPdf(data);
      const name = `${base}_Cover_Letter.pdf`;
      zip.file(name, bytes);
      included.push(name);
    }
    if (input.formats.docx) {
      const { coverLetterToDocxBlob } = await import('../exports/coverLetter');
      const blob = await coverLetterToDocxBlob(data);
      const name = `${base}_Cover_Letter.docx`;
      zip.file(name, await blob.arrayBuffer());
      included.push(name);
    }
    if (input.formats.txt) {
      const { coverLetterToText } = await import('../exports/coverLetter');
      const name = `${base}_Cover_Letter.txt`;
      zip.file(name, coverLetterToText(data));
      included.push(name);
    }
  }

  if (input.website) {
    const { generateSiteFiles } = await import('../website/generate');
    const files = generateSiteFiles(input.website.data, input.applicantName || 'website');
    for (const f of files) {
      const path = `website/${f.path}`;
      if (f.base64 != null) zip.file(path, f.base64, { base64: true });
      else zip.file(path, f.text ?? '');
    }
    included.push('website/ (open website/index.html)');
  }

  // A small manifest so whoever opens the zip knows what's inside.
  const now = new Date().toISOString().slice(0, 10);
  const readme =
    `Career packet for ${input.applicantName || 'applicant'}` +
    (input.role ? ` — ${input.role}` : '') +
    `\nPrepared ${now} with Career Studio (careerstudio.dhurta.org)\n\n` +
    (included.length ? `Contents:\n${included.map(fileLine).join('\n')}\n` : 'This packet is empty.\n');
  zip.file('README.txt', readme);

  return zip.generateAsync({ type: 'blob' });
}
