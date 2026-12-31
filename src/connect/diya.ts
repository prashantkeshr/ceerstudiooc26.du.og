// Lets Diya Desktop, when it shows this site inside its chat, hand over files and get results back.
// Files move between the two windows on the user's computer; nothing is uploaded.

// The only pages listened to: the installed Diya app, and its local development copy
const DIYA = ['http://127.0.0.1:47615', 'http://localhost:5180', 'http://127.0.0.1:5180'];

let diya = '';

function listen(take: (files: File[]) => void): void {
  if (window.parent === window) return;
  window.addEventListener('message', (e) => {
    if (e.source !== window.parent || !DIYA.includes(e.origin) || e.data?.diya !== 'files') return;
    const files: File[] = Array.isArray(e.data.files) ? e.data.files.filter((f: unknown) => f instanceof File) : [];
    if (!files.length) return;
    diya = e.origin;
    take(files);
  });
  // A browser delivers each of these only if the parent really is that address
  for (const origin of DIYA) window.parent.postMessage({ diya: 'ready' }, origin);
}

/** Gives Diya a copy of a finished file, once it has handed one over. */
export function tellDiya(blob: Blob, name: string): void {
  if (diya) window.parent.postMessage({ diya: 'result', name, blob }, diya);
}

let resume: File | null = null;

/** The Word or PDF file Diya handed over, waiting to be imported. */
export const takeResume = (kind: 'docx' | 'pdf'): File | null => {
  if (!resume?.name.toLowerCase().endsWith(`.${kind}`)) return null;
  const file = resume;
  resume = null;
  return file;
};
export const waitingKind = (): 'docx' | 'pdf' | null =>
  !resume ? null : resume.name.toLowerCase().endsWith('.pdf') ? 'pdf' : 'docx';

export function connectDiya(): void {
  listen((files) => {
    resume = files.find((f) => /\.(docx|pdf)$/i.test(f.name)) ?? null;
    if (!resume) return;
    location.hash = '#/';
    window.dispatchEvent(new Event('diya-resume'));
  });
}
