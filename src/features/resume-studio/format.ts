// Selection-wrapping helpers for inline rich-text formatting in plain
// <input>/<textarea> fields. The field stays a normal controlled input; these
// just wrap the current selection with markup and restore the caret.

type Field = HTMLInputElement | HTMLTextAreaElement;

function apply(el: Field, before: string, after: string, onChange: (v: string) => void) {
  const start = el.selectionStart ?? el.value.length;
  const end = el.selectionEnd ?? el.value.length;
  const sel = el.value.slice(start, end);
  const next = el.value.slice(0, start) + before + sel + after + el.value.slice(end);
  onChange(next);
  // Restore selection to wrap the same text after React re-renders.
  requestAnimationFrame(() => {
    try {
      el.focus();
      const a = start + before.length;
      el.setSelectionRange(a, a + sel.length);
    } catch { /* ignore */ }
  });
}

export function toggleBold(el: Field, onChange: (v: string) => void) {
  apply(el, '**', '**', onChange);
}
export function toggleItalic(el: Field, onChange: (v: string) => void) {
  apply(el, '*', '*', onChange);
}
export function insertLink(el: Field, onChange: (v: string) => void) {
  const url = window.prompt('Link URL', 'https://');
  if (!url) return;
  const start = el.selectionStart ?? el.value.length;
  const end = el.selectionEnd ?? el.value.length;
  const label = el.value.slice(start, end) || 'link text';
  const inserted = `[${label}](${url.trim()})`;
  const next = el.value.slice(0, start) + inserted + el.value.slice(end);
  onChange(next);
  requestAnimationFrame(() => {
    try {
      el.focus();
      const a = start + 1; // just after "["
      el.setSelectionRange(a, a + label.length);
    } catch { /* ignore */ }
  });
}

/** Ctrl/Cmd+B / I / K keyboard shortcuts for a formatting-capable field. */
export function onFormatKeyDown(
  e: React.KeyboardEvent<Field>,
  onChange: (v: string) => void,
): boolean {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return false;
  const k = e.key.toLowerCase();
  if (k === 'b') { e.preventDefault(); toggleBold(e.currentTarget, onChange); return true; }
  if (k === 'i') { e.preventDefault(); toggleItalic(e.currentTarget, onChange); return true; }
  if (k === 'k') { e.preventDefault(); insertLink(e.currentTarget, onChange); return true; }
  return false;
}
