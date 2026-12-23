import type { ReactNode } from 'react';
import type { LineResult } from '../contract';
import { statusOf, STATUS_LABEL } from '../status';
import { StatusIcon } from './Icon';
import { NumberDisplay, shorten } from './NumberDisplay';

const Unknown = () => <span className="unread">Unknown</span>;

/** Zero-width characters the parser removes. Keep in step with INVISIBLE in parser.ts. */
const HIDDEN = /[\u200B-\u200D\u2060\uFEFF]/g;

/** True when the only change from what was pasted is removing hidden characters. */
const onlyHiddenRemoved = (result: LineResult) =>
  result.raw.replace(HIDDEN, '').trim().toUpperCase() === result.cleaned.toUpperCase();

function Field({ name, label, children }: { name: string; label: string; children: ReactNode }) {
  return (
    <td role="cell" className={`field col-${name}`}>
      <span className="cell-label">{label}</span>
      <span>{children}</span>
    </td>
  );
}

function Fields({ result }: { result: LineResult }) {
  if (result.kind === 'unknown') {
    return <td role="cell" className="field-none" colSpan={5} />;
  }

  const kind = (
    <Field name="kind" label="Entity">
      {result.kind === 'company' ? 'Company' : 'LLP'}
    </Field>
  );

  if (result.kind === 'llp') {
    return (
      <>
        {kind}
        <td role="cell" colSpan={4} className="unread">
          Listing, state, year and type are not encoded in an LLPIN
        </td>
      </>
    );
  }

  const { fields } = result;
  if (!fields) {
    return (
      <>
        {kind}
        <td role="cell" colSpan={4} className="unread">
          Details can’t be read until the length is right
        </td>
      </>
    );
  }

  return (
    <>
      {kind}
      <Field name="listing" label="Listing">
        {fields.listing ? (fields.listing === 'listed' ? 'Listed' : 'Unlisted') : <Unknown />}
      </Field>
      <Field name="state" label="State">
        {fields.state ? (
          <>
            {fields.state.name}
            {fields.state.office && <span className="sub">{fields.state.office} office</span>}
          </>
        ) : (
          <Unknown />
        )}
      </Field>
      <Field name="year" label="Year">
        {fields.year ?? <Unknown />}
      </Field>
      <Field name="type" label="Type">
        {fields.type?.label ?? <Unknown />}
      </Field>
    </>
  );
}

function messagesFor(result: LineResult): ReactNode[] {
  const items: ReactNode[] = [];

  result.errors.forEach((e, i) =>
    items.push(
      <li className="message-bad" key={`e${i}`}>
        <strong>{e.message}</strong> {e.hint}
      </li>,
    ),
  );
  result.notes.forEach((n, i) =>
    items.push(
      <li className="message-warn" key={`n${i}`}>
        <strong>Worth checking.</strong> {n.message}
      </li>,
    ),
  );
  if (result.kind === 'company' && result.fields?.type?.caveat) {
    items.push(<li key="caveat">{result.fields.type.caveat}</li>);
  }
  if (result.showReadAs) {
    items.push(
      <li className="message-plain" key="read">
        {onlyHiddenRemoved(result) ? (
          'Removed a hidden character from what you pasted.'
        ) : (
          <>
            Read as <span className="mono">{shorten(result.cleaned)}</span>. You pasted{' '}
            <span className="mono">{shorten(result.raw.trim())}</span>
          </>
        )}
      </li>,
    );
  }
  if (result.duplicateOf !== null) {
    items.push(<li key="duplicate">Same as line {result.duplicateOf}</li>);
  }
  return items;
}

export function ResultRow({ result }: { result: LineResult }) {
  const status = statusOf(result);
  const messages = messagesFor(result);
  const hasPosition = result.errors.some((e) => e.span);

  return (
    <tbody
      role="rowgroup"
      className={`${messages.length ? 'has-detail' : ''} ${hasPosition ? 'has-position' : ''}`}
    >
      <tr role="row" className="row">
        <td role="cell" className="col-line">
          <span className="visually-hidden">Line </span>
          {result.line}
        </td>
        <td role="cell" className="col-number">
          <NumberDisplay result={result} />
        </td>
        <td role="cell" className="col-verdict">
          <span className={`verdict verdict-${status}`}>
            <StatusIcon status={status} />
            {STATUS_LABEL[status]}
          </span>
        </td>
        <Fields result={result} />
      </tr>
      {messages.length > 0 && (
        <tr role="row" className="detail">
          <td role="cell" className="detail-spacer" />
          <td role="cell" className="detail-text" colSpan={7}>
            <ul className="messages">{messages}</ul>
          </td>
        </tr>
      )}
    </tbody>
  );
}
