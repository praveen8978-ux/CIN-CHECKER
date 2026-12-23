const PARTS = [
  ['L', 'Listed. U means unlisted'],
  ['17110', 'Industry code'],
  ['MH', 'State, here Maharashtra'],
  ['1973', 'Year of incorporation'],
  ['PLC', 'Type, here a public company'],
  ['019786', 'Registration number'],
] as const;

/** Shown until the first check, to explain what the page is about to do. */
export function Anatomy() {
  return (
    <section className="anatomy" aria-labelledby="anatomy-title">
      <h2 id="anatomy-title">What a CIN tells you</h2>
      <dl className="anatomy-parts">
        {PARTS.map(([value, meaning]) => (
          <div className="anatomy-part" key={value}>
            <dt>{value}</dt>
            <dd>{meaning}</dd>
          </div>
        ))}
      </dl>
      <p>
        An LLPIN, such as <span className="mono">AAA-1234</span>, is three letters and four digits. It
        identifies an LLP but doesn’t encode its state, year or type.
      </p>
    </section>
  );
}
