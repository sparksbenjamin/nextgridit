// Batch 2 round 1, item 7: the At a glance panel in the right half of a
// page's opening band. Values are hand-written in each page file — the
// round-1 brief lists them exactly; do not generate values.

export function BandFacts({ rows }: { rows: Array<[string, string]> }) {
  return (
    <div className="style-band-facts band-facts-panel">
      <p className="style-band-facts-label">At a glance</p>
      <dl className="style-fact-rows">
        {rows.map(([term, detail]) => (
          <div className="style-fact-row" key={term}>
            <dt>{term}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
