import React from 'react';

const inline = (text: string): React.ReactNode[] =>
  text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  );

/** Muestra párrafos, listas y negritas. Todo entra como texto: nunca como HTML. */
export const RichText: React.FC<{ text: string }> = ({ text }) => (
  <div className="space-y-1.5">
    {text
      .split('\n')
      .filter((line) => line.trim())
      .map((line, i) => {
        const item = line.match(/^\s*[*-]\s+(.*)$/);
        return item ? (
          <p key={i} className="relative pl-4 before:absolute before:left-0.5 before:content-['•'] before:text-brand">
            {inline(item[1])}
          </p>
        ) : (
          <p key={i}>{inline(line.replace(/^#+\s*/, ''))}</p>
        );
      })}
  </div>
);
