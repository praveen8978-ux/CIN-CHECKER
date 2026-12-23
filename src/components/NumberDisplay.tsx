import type { ReactNode } from 'react';
import { CIN_LENGTH, CIN_PARTS, type LineResult, type Span } from '../contract';

/** Anything longer than this is not a number someone needs to read in full. */
const MAX_SHOWN = 64;

export function shorten(value: string) {
  return value.length > MAX_SHOWN ? `${value.slice(0, MAX_SHOWN)}…` : value;
}

const within = (position: number, span: Span) => position >= span.start && position <= span.end;

/** Render `value`, whose first character sits at `offset`, marking any spans inside it. */
function markUp(value: string, offset: number, bad: Span[], warn: Span[]): ReactNode[] {
  const pieces: ReactNode[] = [];
  let i = 0;
  while (i < value.length) {
    const position = offset + i;
    const badSpan = bad.find((s) => within(position, s));
    const span = badSpan ?? warn.find((s) => within(position, s));
    let end = i + 1;
    while (end < value.length) {
      const next = offset + end;
      const nextBad = bad.find((s) => within(next, s));
      if ((nextBad ?? warn.find((s) => within(next, s))) !== span) break;
      end++;
    }
    const piece = value.slice(i, end);
    pieces.push(
      span ? (
        <span
          key={i}
          className={`mark ${badSpan ? 'mark-bad' : 'mark-warn'}`}
          data-position={span.start === span.end ? span.start : `${span.start}–${span.end}`}
        >
          {piece}
        </span>
      ) : (
        piece
      ),
    );
    i = end;
  }
  return pieces;
}

export function NumberDisplay({ result }: { result: LineResult }) {
  if (result.kind === 'unknown') {
    return <span className="number">{shorten(result.raw.trim())}</span>;
  }

  const { cleaned } = result;
  const bad = result.errors.flatMap((e) => (e.span ? [e.span] : []));
  const warn = result.notes.flatMap((n) => n.spans);

  if (result.kind === 'company' && cleaned.length === CIN_LENGTH) {
    return (
      <span className="number number-split">
        {CIN_PARTS.map((part) => (
          <span className="number-part" key={part.id}>
            {markUp(cleaned.slice(part.start - 1, part.end), part.start, bad, warn)}
          </span>
        ))}
      </span>
    );
  }

  return <span className="number">{markUp(shorten(cleaned), 1, bad, warn)}</span>;
}
