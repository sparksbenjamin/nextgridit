import Link from "next/link";
import type { ReactNode } from "react";

// Shared style, part 2: section heading with side note, fact rows,
// question list and closing band. Same theme-variable rule as the
// opening band — the dark version comes from the theme.

export function SectionHeading({
  children,
  sideNote,
  id,
}: {
  children: ReactNode;
  sideNote?: string;
  id?: string;
}) {
  return (
    <div className="style-section-head" id={id}>
      <h2 className="style-h2">{children}</h2>
      {sideNote && <p className="style-side-note">{sideNote}</p>}
    </div>
  );
}

export function FactRows({
  caption,
  rows,
}: {
  caption?: string;
  rows: Array<{ term: string; detail: ReactNode }>;
}) {
  return (
    <dl className="style-fact-rows">
      {caption && <p className="style-fact-caption">{caption}</p>}
      {rows.map((row) => (
        <div className="style-fact-row" key={row.term}>
          <dt>{row.term}</dt>
          <dd>{row.detail}</dd>
        </div>
      ))}
    </dl>
  );
}

export function QuestionList({
  items,
}: {
  items: Array<{ question: string; answer: string }>;
}) {
  return (
    <div className="style-questions">
      {items.map((item) => (
        <details key={item.question}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </div>
  );
}

export function ClosingBand({
  line,
  note,
  buttonLabel,
  buttonHref,
}: {
  line: string;
  note?: string;
  buttonLabel: string;
  buttonHref: string;
}) {
  return (
    <section className="style-band style-band-closing">
      <div className="style-band-inner">
        <div>
          <p className="style-band-headline">{line}</p>
          {note && <p className="style-band-note">{note}</p>}
        </div>
        <Link href={buttonHref} className="style-button style-button-primary">
          {buttonLabel}
        </Link>
      </div>
    </section>
  );
}
