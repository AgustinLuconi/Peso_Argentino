import React from 'react';
import { Headline } from '../domain/Headline';

/** Un titular tal como lo publicó el medio. Toda la fila abre la nota. */
export const HeadlineRow: React.FC<{ headline: Headline; when: string }> = ({ headline, when }) => (
  <li className="border-t border-line first:border-t-0">
    <a
      href={headline.link}
      target="_blank"
      rel="noopener noreferrer"
      className="group grid grid-cols-[3rem_1fr] sm:grid-cols-[4rem_1fr_7rem] gap-x-3 sm:gap-x-4 items-baseline py-3 sm:py-3.5"
    >
      <time dateTime={headline.publishedAt} className="num text-[13px] text-muted">
        {when}
      </time>
      <span className="text-[15px] leading-snug font-medium text-ink text-pretty decoration-brand decoration-2 underline-offset-4 group-hover:underline">
        {headline.title}
      </span>
      <span className="col-start-2 sm:col-start-3 mt-1 sm:mt-0 sm:text-right text-[13px] text-muted">
        {headline.source}
        <span className="sr-only"> (abre en otra pestaña)</span>
      </span>
    </a>
  </li>
);
