import { useState } from 'react';
import { checkList, USING_SAMPLE_DATA } from './check';
import { Anatomy } from './components/Anatomy';
import { Composer } from './components/Composer';
import { Results } from './components/Results';
import type { LineResult } from './contract';
import { EXAMPLE_TEXT } from './example';

const currentYearInIndia = () =>
  Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Kolkata', year: 'numeric' }).format());

export function App() {
  const [text, setText] = useState('');
  const [checked, setChecked] = useState<{ text: string; results: LineResult[] } | null>(null);
  const [editing, setEditing] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function check(value: string) {
    if (!value.trim()) {
      setError('Paste at least one CIN or LLPIN first.');
      return;
    }
    setError(null);
    setChecked({ text: value, results: checkList(value, { currentYear: currentYearInIndia() }) });
    setEditing(false);
    window.scrollTo(0, 0);
  }

  const stale = checked !== null && checked.text !== text;

  return (
    <main className="page">
      <header className="intro">
        <h1>Check CINs and LLPINs</h1>
        <p>Paste a list to see what each number means, and exactly what is wrong if it isn’t valid.</p>
      </header>

      {editing ? (
        <Composer
          text={text}
          error={error}
          autoFocus={checked !== null}
          onChange={(value) => {
            setText(value);
            setError(null);
          }}
          onCheck={() => check(text)}
          onExample={() => {
            setText(EXAMPLE_TEXT);
            check(EXAMPLE_TEXT);
          }}
        />
      ) : (
        <div className="composer-closed">
          <button className="button button-quiet" type="button" onClick={() => setEditing(true)}>
            Edit list
          </button>
          <button
            className="button-text"
            type="button"
            onClick={() => {
              setText('');
              setChecked(null);
              setEditing(true);
            }}
          >
            Start again
          </button>
        </div>
      )}

      {checked && USING_SAMPLE_DATA && (
        <p className="sample-banner" role="note">
          Sample data. These rows are fixed and do not reflect what you pasted.
        </p>
      )}

      {stale && (
        <p className="stale" role="status">
          You’ve changed the list. The results below are for the previous version.
        </p>
      )}

      {checked ? <Results results={checked.results} /> : <Anatomy />}

      <footer className="footer">
        A take-home project for FileSure. Not an official FileSure or MCA service.
      </footer>
    </main>
  );
}
