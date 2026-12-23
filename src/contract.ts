/**
 * The shared contract between the parser and the page.
 *
 * The parser produces these shapes. The page only reads them.
 * Neither side should change this file without telling the other.
 */

/** Where a problem sits in `cleaned`. Counts from 1, and `end` is included. */
export interface Span {
  start: number;
  end: number;
}

export type ErrorCode =
  | 'length' // wrong number of characters; span is null. For an LLPIN the count leaves out the hyphen
  | 'character' // a letter where a digit belongs, or the reverse
  | 'listing' // first character is not L or U
  | 'state' // two letters, but not a code in the list
  | 'year' // four digits, but outside the accepted range
  | 'type' // three letters, but not a code in the list
  | 'multiple-values' // more than one value on the line; span is null
  | 'foreign-company' // looks like an FCRN, such as F02441; span is null
  | 'unrecognised'; // not close to a CIN or an LLPIN; span is null

export interface LineError {
  code: ErrorCode;
  /** What is wrong, as a full sentence. "Character 6 is the letter O. It should be a digit." */
  message: string;
  /**
   * How to fix it, if there is a good suggestion. Name the kind of character,
   * because 0 and O look alike in the page font: "Did you mean the digit 0?"
   */
  hint: string | null;
  /** The characters to mark, or null when the whole line is the problem. */
  span: Span | null;
}

export type NoteCode =
  | 'listed-private' // L with PTC, OPC, FTC, GAT or ULT
  | 'zero-registration'; // registration number 000000

export interface LineNote {
  code: NoteCode;
  /** The exact mismatch, as a full sentence. */
  message: string;
  /** Every part of the number involved in the mismatch. */
  spans: Span[];
}

export interface StateField {
  /** "MR" */
  code: string;
  /** "Maharashtra" */
  name: string;
  /** "Mumbai-II" when the code names one office of several, otherwise null. */
  office: string | null;
}

export interface TypeField {
  /** "PTC" */
  code: string;
  /** "Private company" */
  label: string;
  /**
   * Set when part of the meaning is unverified, as with FLC. This is NOT a
   * note: it does not make the line "worth checking" or change its count.
   */
  caveat: string | null;
}

/** A null field means that part has an error. The page shows "Unknown". */
export interface CompanyFields {
  listing: 'listed' | 'unlisted' | null;
  industryCode: string | null;
  state: StateField | null;
  year: number | null;
  type: TypeField | null;
  registrationNumber: string | null;
}

interface BaseResult {
  /** Line number in the original paste, from 1. Blank lines still count. */
  line: number;
  /** The line exactly as pasted. */
  raw: string;
  /**
   * The line after formatting clean-up. All spans count along this string.
   * Whenever a line has 7 letters and digits read as an LLPIN, the hyphen
   * after the third is kept or added, even if a slot holds the wrong kind
   * of character: "AA11234" becomes "AA1-1234". So the cleaned LLPIN has
   * 8 characters and its digits are at 5 to 8.
   * On an 'unknown' line this is the raw text with the ends trimmed.
   */
  cleaned: string;
  /**
   * True only when stripping trailing commas or quotes actually changed the
   * text. Changing case or trimming spaces alone leaves it false.
   */
  showReadAs: boolean;
  /**
   * 'valid' exactly when `errors` is empty.
   * "Valid, worth checking" is 'valid' with at least one note.
   */
  verdict: 'valid' | 'invalid';
  /** Every error found, left to right. A 'length' error is always alone. */
  errors: LineError[];
  /** Only ever filled in on valid lines. */
  notes: LineNote[];
  /** Line number of the first line with the same `cleaned` value, or null. */
  duplicateOf: number | null;
}

export interface CompanyResult extends BaseResult {
  kind: 'company';
  /** Null when the length is wrong, because no position can be trusted. */
  fields: CompanyFields | null;
}

export interface LlpResult extends BaseResult {
  kind: 'llp';
  /** An LLPIN encodes no state, year, listing or type. */
  fields: null;
}

export interface UnknownResult extends BaseResult {
  kind: 'unknown';
  verdict: 'invalid';
  fields: null;
}

export type LineResult = CompanyResult | LlpResult | UnknownResult;

export interface CheckOptions {
  /** Latest year to accept. The page passes the current year in India. */
  currentYear: number;
}

/**
 * The one function the parser must export.
 * Blank lines produce no result. Order follows the paste.
 */
export type CheckList = (text: string, options: CheckOptions) => LineResult[];

/** The six parts of a 21-character CIN. Used by the page to space the number. */
export const CIN_PARTS = [
  { id: 'listing', label: 'Listing', start: 1, end: 1 },
  { id: 'industry', label: 'Industry', start: 2, end: 6 },
  { id: 'state', label: 'State', start: 7, end: 8 },
  { id: 'year', label: 'Year', start: 9, end: 12 },
  { id: 'type', label: 'Type', start: 13, end: 15 },
  { id: 'registration', label: 'Registration', start: 16, end: 21 },
] as const;

export const CIN_LENGTH = 21;
