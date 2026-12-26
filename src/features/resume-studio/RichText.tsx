import { Fragment } from 'react';
import { parseInline, hrefOf } from '../../core/richtext/inline';

/** Render inline markup (**bold**, *italic*, [label](url)) as React nodes. */
export function RichText({ text }: { text: string }) {
  const tokens = parseInline(text);
  return (
    <>
      {tokens.map((t, i) => {
        if (t.type === 'bold') return <strong key={i}>{t.text}</strong>;
        if (t.type === 'italic') return <em key={i}>{t.text}</em>;
        if (t.type === 'link') return <a key={i} href={hrefOf(t.url)} target="_blank" rel="noopener noreferrer">{t.text}</a>;
        return <Fragment key={i}>{t.text}</Fragment>;
      })}
    </>
  );
}
