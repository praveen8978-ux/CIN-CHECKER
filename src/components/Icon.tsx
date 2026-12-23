export type Status = 'valid' | 'check' | 'invalid';

const PATHS: Record<Status, string> = {
  valid: 'M4.500 8.300 7 10.800 11.500 5.700',
  check: 'M8 4.300v4.400M8 11.300v.2',
  invalid: 'M5.300 5.300l5.400 5.400M10.700 5.300l-5.400 5.400',
};

/** A different shape inside each circle, so colour is never the only signal. */
export function StatusIcon({ status }: { status: Status }) {
  return (
    <svg className={`verdict-${status}`} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="currentColor" />
      <path
        d={PATHS[status]}
        fill="none"
        stroke="#fff"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
