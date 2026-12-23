import type { LineResult } from './contract';
import type { Status } from './components/Icon';

/** The contract has two verdicts. The page splits "valid" by whether there are notes. */
export function statusOf(result: LineResult): Status {
  if (result.verdict === 'invalid') return 'invalid';
  return result.notes.length > 0 ? 'check' : 'valid';
}

export const STATUS_LABEL: Record<Status, string> = {
  valid: 'Valid',
  check: 'Valid, worth checking',
  invalid: 'Not valid',
};
