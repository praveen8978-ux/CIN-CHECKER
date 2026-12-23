import { useEffect, useMemo, useRef, useState } from 'react';
import type { LineResult } from '../contract';
import { STATUS_LABEL, statusOf } from '../status';
import { StatusIcon, type Status } from './Icon';
import { ResultRow } from './ResultRow';

const PAGE_SIZE = 200;
const STATUSES: Status[] = ['valid', 'check', 'invalid'];
const format = new Intl.NumberFormat('en-IN');

export function Results({ results }: { results: LineResult[] }) {
  const [filter, setFilter] = useState<Status | 'all'>('all');
  const [shown, setShown] = useState(PAGE_SIZE);
  const heading = useRef<HTMLHeadingElement>(null);

  // A new check starts again from the full list, and moves the reader to it.
  useEffect(() => {
    setFilter('all');
    setShown(PAGE_SIZE);
    heading.current?.focus({ preventScroll: true });
  }, [results]);

  const counts = useMemo(() => {
    const total: Record<Status, number> = { valid: 0, check: 0, invalid: 0 };
    for (const result of results) total[statusOf(result)]++;
    return total;
  }, [results]);

  const matching = useMemo(
    () => (filter === 'all' ? results : results.filter((r) => statusOf(r) === filter)),
    [results, filter],
  );
  const visible = matching.slice(0, shown);

  function choose(next: Status | 'all') {
    setFilter(next);
    setShown(PAGE_SIZE);
  }

  return (
    <section className="results" aria-labelledby="results-title">
      <h2 id="results-title" ref={heading} tabIndex={-1}>
        {format.format(results.length)} {results.length === 1 ? 'number' : 'numbers'} checked
      </h2>

      <div className="summary">
        <div className="filters" role="group" aria-label="Show">
          <button
            type="button"
            className="filter"
            aria-pressed={filter === 'all'}
            onClick={() => choose('all')}
          >
            All <b>{format.format(results.length)}</b>
          </button>
          {STATUSES.map((status) => (
            <button
              type="button"
              className="filter"
              key={status}
              aria-pressed={filter === status}
              disabled={counts[status] === 0}
              onClick={() => choose(status)}
            >
              <StatusIcon status={status} />
              {STATUS_LABEL[status]} <b>{format.format(counts[status])}</b>
            </button>
          ))}
        </div>
      </div>

      <p className="notice">
        Format check only. This does not confirm the company exists in MCA records. Your list never
        leaves this browser.
      </p>

      {counts.invalid === results.length && (
        <p className="reminder">
          None of these are valid. A CIN has 21 characters, like{' '}
          <span className="mono">L17110MH1973PLC019786</span>. An LLPIN looks like{' '}
          <span className="mono">AAA-1234</span>.
        </p>
      )}

      <table className="results-table" role="table" aria-labelledby="results-title">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" className="col-line">Line</th>
            <th role="columnheader" className="col-number">Number</th>
            <th role="columnheader" className="col-verdict">Result</th>
            <th role="columnheader" className="col-kind">Entity</th>
            <th role="columnheader" className="col-listing">Listing</th>
            <th role="columnheader" className="col-state">State</th>
            <th role="columnheader" className="col-year">Year</th>
            <th role="columnheader" className="col-type">Type</th>
          </tr>
        </thead>
        {visible.map((result) => (
          <ResultRow key={result.line} result={result} />
        ))}
      </table>

      {matching.length > visible.length && (
        <div className="more">
          <button
            type="button"
            className="button button-quiet"
            onClick={() => setShown((n) => n + PAGE_SIZE)}
          >
            Show {Math.min(PAGE_SIZE, matching.length - visible.length)} more
          </button>
          <span>
            Showing {format.format(visible.length)} of {format.format(matching.length)}
          </span>
        </div>
      )}
    </section>
  );
}
