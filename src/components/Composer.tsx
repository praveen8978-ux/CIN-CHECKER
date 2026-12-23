import { useEffect, useMemo, useRef, type KeyboardEvent } from 'react';

const PLACEHOLDER = 'L17110MH1973PLC019786\nAAA-1234';

interface Props {
  text: string;
  error: string | null;
  autoFocus: boolean;
  onChange: (text: string) => void;
  onCheck: () => void;
  onExample: () => void;
}

export function Composer({ text, error, autoFocus, onChange, onCheck, onExample }: Props) {
  const box = useRef<HTMLTextAreaElement>(null);
  const lines = useRef<HTMLPreElement>(null);

  const lineNumbers = useMemo(() => {
    const count = Math.max(text.split('\n').length, 1);
    return Array.from({ length: count }, (_, i) => i + 1).join('\n');
  }, [text]);

  useEffect(() => {
    if (autoFocus || error) box.current?.focus();
  }, [autoFocus, error]);

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      onCheck();
    }
  }

  return (
    <form
      className="composer"
      onSubmit={(event) => {
        event.preventDefault();
        onCheck();
      }}
    >
      <label htmlFor="numbers">Your numbers, one per line</label>
      <div className="editor">
        <div className="editor-lines" aria-hidden="true">
          <pre ref={lines}>{lineNumbers}</pre>
        </div>
        <textarea
          id="numbers"
          ref={box}
          value={text}
          placeholder={PLACEHOLDER}
          wrap="off"
          spellCheck={false}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'numbers-error' : undefined}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          onScroll={(event) => {
            if (lines.current) {
              lines.current.style.transform = `translateY(${-event.currentTarget.scrollTop}px)`;
            }
          }}
        />
      </div>
      {error && (
        <p className="composer-error" id="numbers-error" role="alert">
          {error}
        </p>
      )}
      <div className="composer-actions">
        <button className="button button-primary" type="submit">
          Check numbers
        </button>
        <button className="button button-quiet" type="button" onClick={onExample}>
          Try an example
        </button>
        <p className="private">Your list never leaves this browser.</p>
      </div>
    </form>
  );
}
