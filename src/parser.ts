import { CIN_LENGTH, CIN_PARTS } from './contract';
import type {
  CheckList,
  CompanyFields,
  CompanyResult,
  LineError,
  LineNote,
  LineResult,
  LlpResult,
  Span,
  StateField,
  TypeField,
  UnknownResult,
} from './contract';

const LLPIN_LENGTH = 7;
/** Letters before the hyphen in an LLPIN, e.g. "AAA" in "AAA-1234". */
const LLPIN_PREFIX = 3;
const MIN_YEAR = 1850;

// ---------------------------------------------------------------------------
// Reference data
// ---------------------------------------------------------------------------

/**
 * State and ROC codes (characters 7-8). We could not find an official MCA table, so
 * every code added beyond the original state list names its evidence: real
 * CINs and the public company-data site that lists them, checked Dec 2026.
 * "One source only" means a single site. None is an official MCA record.
 *
 * The five 2026 codes (DC, ME, MR, UW, WR) are ROCs opened on 16 Feb 2026.
 * Their meaning comes from the FalconEbiz and Legaljini CIN guides. Protax
 * disagrees (it says Delhi stays DL and Nagpur stays MH), but the real CINs
 * below show the new codes in use.
 *
 * A code missing here is a 'state' error: far more likely a typo than a new ROC.
 */
const STATES: Record<string, { name: string; office: string | null }> = {
  AN: { name: 'Andaman and Nicobar Islands', office: null },
  AP: { name: 'Andhra Pradesh', office: null },
  AR: { name: 'Arunachal Pradesh', office: null },
  AS: { name: 'Assam', office: null },
  BR: { name: 'Bihar', office: null },
  CH: { name: 'Chandigarh', office: null },
  CT: { name: 'Chhattisgarh', office: null },
  // DC, ROC Delhi-II (2026): U46909DC2026PTC477424 (FalconEbiz),
  // U27320DC2026PTC469726 (Tracxn).
  DC: { name: 'Delhi', office: 'Delhi-II' },
  DL: { name: 'Delhi', office: null },
  DN: { name: 'Dadra and Nagar Haveli', office: null },
  GA: { name: 'Goa', office: null },
  GJ: { name: 'Gujarat', office: null },
  HP: { name: 'Himachal Pradesh', office: null },
  HR: { name: 'Haryana', office: null },
  JH: { name: 'Jharkhand', office: null },
  // JK also covers Ladakh companies registered from 2023, through ROC Jammu:
  // U42101JK2023PTC014353, Moon Land Infra, Leh, incorporated 20 Mar 2023
  // (Zauba Corp, Kreditaid); U01252JK2025PTC017120, Ladakh Orchards (FalconEbiz).
  JK: { name: 'Jammu and Kashmir or Ladakh', office: null },
  KA: { name: 'Karnataka', office: null },
  KL: { name: 'Kerala', office: null },
  LD: { name: 'Lakshadweep', office: null },
  // LH, Ladakh companies registered up to 2022 (seen 2017-2022):
  // U15490LH2022PTC011306, Ladakh Bites (Zauba Corp, FalconEbiz);
  // U52100LH2020PTC011254, Ladakh Basket (TheCompanyCheck).
  LH: { name: 'Ladakh', office: null },
  // ME, ROC Nagpur (2026): U47721ME2026PTC473680 (Planetexim),
  // U62011ME2026PTC475563 (FalconEbiz).
  ME: { name: 'Maharashtra', office: 'Nagpur' },
  MH: { name: 'Maharashtra', office: null },
  ML: { name: 'Meghalaya', office: null },
  MN: { name: 'Manipur', office: null },
  MP: { name: 'Madhya Pradesh', office: null },
  // MR, ROC Mumbai-II (2026), also the StateField example in contract.ts:
  // U25920MR2026PTC477194, U22201MR2026PTC475014. One source only (Zauba Corp).
  MR: { name: 'Maharashtra', office: 'Mumbai-II' },
  MZ: { name: 'Mizoram', office: null },
  NL: { name: 'Nagaland', office: null },
  // OD, Odisha on newer CINs (older ones use OR): U22209OD2023PTC042377 (Tofler),
  // U52290OD2024PTC046164 (TheCompanyCheck).
  OD: { name: 'Odisha', office: null },
  OR: { name: 'Odisha', office: null },
  PB: { name: 'Punjab', office: null },
  // PN, ROC Pune: U45209PN2010PTC136201, Samruddhi Cementation, and
  // U45200PN2015PTC155245. One source only (Zauba Corp).
  PN: { name: 'Maharashtra', office: 'Pune' },
  PY: { name: 'Puducherry', office: null },
  RJ: { name: 'Rajasthan', office: null },
  SK: { name: 'Sikkim', office: null },
  TG: { name: 'Telangana', office: null },
  TN: { name: 'Tamil Nadu', office: null },
  TR: { name: 'Tripura', office: null },
  // TS, Telangana on newer CINs (older ones use TG): U41000TS2024PTC190618,
  // Bharathi Constructions and Properties (Tracxn, and an MCA monthly
  // incorporation list republished on Scribd).
  TS: { name: 'Telangana', office: null },
  // TZ, ROC Coimbatore: U45209TZ2020PTC035115, Kanish Plaster, Coimbatore.
  // One source only (Zauba Corp).
  TZ: { name: 'Tamil Nadu', office: 'Coimbatore' },
  UP: { name: 'Uttar Pradesh', office: null },
  UR: { name: 'Uttarakhand', office: null },
  // UT, Uttarakhand on newer CINs (older ones use UR): U20237UT2024PTC016805,
  // U68100UT2023PTC015556, both Dehradun. One source only (FalconEbiz).
  UT: { name: 'Uttarakhand', office: null },
  // UW, ROC Uttar Pradesh-II (2026): U62020UW2026PTC256589.
  // One source only (Tracxn), one CIN.
  UW: { name: 'Uttar Pradesh', office: 'Uttar Pradesh-II' },
  WB: { name: 'West Bengal', office: null },
  // WR, ROC Kolkata-II (2026): U63999WR2026PTC296876.
  // One source only (Tracxn), one CIN.
  WR: { name: 'West Bengal', office: 'Kolkata-II' },
};

/** Codes people often write that are not in the list, with the code to use. */
const STATE_HINTS: Record<string, string> = {
  CG: 'Chhattisgarh is CT.',
  UK: 'Uttarakhand is UT, or UR on older CINs.',
  LA: 'Ladakh is LH on CINs registered up to 2022, and JK from 2023.',
};

/** Added to every unknown-state hint, in case MCA has opened a new ROC. */
const CHECK_MCA = 'If this CIN is new, check it on the MCA website.';

const FLC_CAVEAT =
  'Sources disagree on the rest of FLC. Most say subsidiary of a foreign company, one says financial lease company. This is unverified.';

const TYPES: Record<string, { label: string; caveat: string | null }> = {
  PLC: { label: 'Public company', caveat: null },
  PTC: { label: 'Private company', caveat: null },
  OPC: { label: 'One-person company', caveat: null },
  NPL: { label: 'Not-for-profit company (Section 8)', caveat: null },
  GOI: { label: 'Central government company', caveat: null },
  SGC: { label: 'State government company', caveat: null },
  GAP: { label: 'Public company limited by guarantee', caveat: null },
  GAT: { label: 'Private company limited by guarantee', caveat: null },
  ULL: { label: 'Unlimited public company', caveat: null },
  ULT: { label: 'Unlimited private company', caveat: null },
  FTC: { label: 'Private company, subsidiary of a foreign company', caveat: null },
  FLC: { label: 'Public company', caveat: FLC_CAVEAT },
};

/** Private types that contradict a listed (L) CIN. */
const PRIVATE_TYPES = new Set(['PTC', 'OPC', 'FTC', 'GAT', 'ULT']);

/** Characters that are easily typed in place of one another. */
const LETTER_FOR_DIGIT: Record<string, string> = { '0': 'O', '1': 'I', '2': 'Z', '5': 'S', '6': 'G', '8': 'B' };
const DIGIT_FOR_LETTER: Record<string, string> = {
  O: '0', D: '0', Q: '0', I: '1', L: '1', Z: '2', S: '5', G: '6', B: '8',
};

type CharKind = 'letter' | 'digit';
type PartId = (typeof CIN_PARTS)[number]['id'];

const PART_KIND: Record<PartId, CharKind> = {
  listing: 'letter',
  industry: 'digit',
  state: 'letter',
  year: 'digit',
  type: 'letter',
  registration: 'digit',
};

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const isDigit = (ch: string) => ch >= '0' && ch <= '9';
const span = (start: number, end: number): Span => ({ start, end });
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

function lineError(code: LineError['code'], message: string, hint: string | null = null, at: Span | null = null): LineError {
  return { code, message, hint, span: at };
}

/** One 'character' error for each position in start..end (1-based) of the wrong kind. */
function characterErrors(s: string, start: number, end: number, kind: CharKind): LineError[] {
  const errors: LineError[] = [];
  for (let pos = start; pos <= end; pos++) {
    const ch = s[pos - 1] ?? '';
    if (kind === 'digit' && !isDigit(ch)) {
      const fix = DIGIT_FOR_LETTER[ch];
      errors.push(
        lineError(
          'character',
          `Character ${pos} is the letter ${ch}. It should be a digit.`,
          fix ? `Did you mean the digit ${fix}?` : null,
          span(pos, pos),
        ),
      );
    } else if (kind === 'letter' && isDigit(ch)) {
      const fix = LETTER_FOR_DIGIT[ch];
      errors.push(
        lineError(
          'character',
          `Character ${pos} is the digit ${ch}. It should be a letter.`,
          fix ? `Did you mean the letter ${fix}?` : null,
          span(pos, pos),
        ),
      );
    }
  }
  return errors;
}

function lengthError(count: number, expected: number, what: string, extra = ''): LineError {
  const diff = Math.abs(count - expected);
  const tail =
    count < expected
      ? `${diff} ${plural(diff, 'is', 'are')} missing`
      : `${diff} ${plural(diff, 'is', 'are')} extra`;
  return lineError(
    'length',
    `This has ${count} ${plural(count, 'character', 'characters')}${extra}. ${what} has ${expected}, so ${tail}.`,
  );
}

// ---------------------------------------------------------------------------
// Clean-up
// ---------------------------------------------------------------------------

const QUOTE_CHARS = new Set([...`"'\`“”‘’`]);
/** Trailing separators left by spreadsheet and CSV exports. */
const TRAILING_SEPARATORS = new Set([',', ';']);
const isSpace = (ch: string) => /\s/.test(ch);

/**
 * Strips surrounding quotes and trailing commas or semicolons, in any mix,
 * so `"X",` and `'X';` become `X`. Two index scans, so linear in the length
 * of the line: no regex backtracking on long runs of commas.
 */
function stripWrapping(s: string): string {
  let start = 0;
  let end = s.length;
  while (end > start) {
    const ch = s[end - 1] ?? '';
    if (isSpace(ch) || QUOTE_CHARS.has(ch) || TRAILING_SEPARATORS.has(ch)) end--;
    else break;
  }
  while (start < end) {
    const ch = s[start] ?? '';
    if (isSpace(ch) || QUOTE_CHARS.has(ch)) start++;
    else break;
  }
  return s.slice(start, end);
}

/** Zero-width characters that survive copying from web pages and documents. */
const INVISIBLE = /[\u200B-\u200D\u2060\uFEFF]/g;
/** Hyphen look-alikes: hyphen, non-breaking hyphen, figure, en and em dashes, minus. */
const DASHES = /[‐-―−﹘﹣－]/g;

/** Removes invisible characters and turns dash look-alikes into ASCII hyphens. */
const normalise = (s: string) => s.replace(INVISIBLE, '').replace(DASHES, '-');

/** Letters, digits, spaces and hyphens removed, upper-cased. */
const compactOf = (s: string) => s.replace(/[\s-]+/g, '').toUpperCase();

function hasMultipleValues(s: string): boolean {
  const byDelimiter = s
    .split(/[,;|]/)
    .map(stripWrapping)
    .filter((p) => p !== '');
  if (byDelimiter.length > 1) return true;

  const tokens = s.split(/\s+/);
  return (
    tokens.length > 1 &&
    tokens.every((t) => {
      const c = compactOf(t);
      return /^[A-Z0-9]+$/.test(c) && (c.length === CIN_LENGTH || c.length === LLPIN_LENGTH);
    })
  );
}

// ---------------------------------------------------------------------------
// CIN
// ---------------------------------------------------------------------------

function checkCin(c: string, currentYear: number): Pick<CompanyResult, 'errors' | 'notes' | 'fields'> {
  if (c.length !== CIN_LENGTH) {
    return { errors: [lengthError(c.length, CIN_LENGTH, 'A CIN')], notes: [], fields: null };
  }

  const errors: LineError[] = [];
  const fields: CompanyFields = {
    listing: null,
    industryCode: null,
    state: null,
    year: null,
    type: null,
    registrationNumber: null,
  };

  for (const part of CIN_PARTS) {
    const text = c.slice(part.start - 1, part.end);
    const charErrors = characterErrors(c, part.start, part.end, PART_KIND[part.id]);
    if (charErrors.length > 0) {
      errors.push(...charErrors);
      continue;
    }
    const at = span(part.start, part.end);

    switch (part.id) {
      case 'listing':
        if (text === 'L') fields.listing = 'listed';
        else if (text === 'U') fields.listing = 'unlisted';
        else
          errors.push(
            lineError('listing', `The first character is ${text}. It should be L (listed) or U (unlisted).`, null, at),
          );
        break;
      case 'industry':
        fields.industryCode = text;
        break;
      case 'state': {
        const state = STATES[text];
        if (state) fields.state = { code: text, ...state } satisfies StateField;
        else {
          const usual = STATE_HINTS[text];
          errors.push(
            lineError(
              'state',
              `${text} is not a state or ROC code we know.`,
              usual ? `${usual} ${CHECK_MCA}` : CHECK_MCA,
              at,
            ),
          );
        }
        break;
      }
      case 'year': {
        const year = Number(text);
        if (year < MIN_YEAR)
          errors.push(lineError('year', `The year is ${year}, which is before ${MIN_YEAR}.`, null, at));
        else if (year > currentYear)
          errors.push(lineError('year', `The year is ${year}, which is in the future.`, null, at));
        else fields.year = year;
        break;
      }
      case 'type': {
        const type = TYPES[text];
        if (type) fields.type = { code: text, ...type } satisfies TypeField;
        else errors.push(lineError('type', `${text} is not a company type we recognise.`, null, at));
        break;
      }
      case 'registration':
        fields.registrationNumber = text;
        break;
    }
  }

  const notes: LineNote[] = [];
  if (errors.length === 0) {
    const listingPart = CIN_PARTS[0];
    const typePart = CIN_PARTS[4];
    const registrationPart = CIN_PARTS[5];
    if (fields.listing === 'listed' && fields.type && PRIVATE_TYPES.has(fields.type.code)) {
      notes.push({
        code: 'listed-private',
        message: `The first letter, L, says listed. The type, ${fields.type.code}, says private. A private company can’t be listed.`,
        spans: [span(listingPart.start, listingPart.end), span(typePart.start, typePart.end)],
      });
    }
    if (fields.registrationNumber === '000000') {
      notes.push({
        code: 'zero-registration',
        message: 'The registration number is 000000. Real registration numbers start at 000001.',
        spans: [span(registrationPart.start, registrationPart.end)],
      });
    }
  }

  return { errors, notes, fields };
}

// ---------------------------------------------------------------------------
// LLPIN
// ---------------------------------------------------------------------------

function checkLlpin(cleaned: string, compact: string): LineError[] {
  if (compact.length !== LLPIN_LENGTH) {
    return [lengthError(compact.length, LLPIN_LENGTH, 'An LLPIN', ', not counting the hyphen')];
  }
  // cleaned is "XXX-NNNN": letters at 1..3, hyphen at 4, digits at 5..8.
  return [
    ...characterErrors(cleaned, 1, LLPIN_PREFIX, 'letter'),
    ...characterErrors(cleaned, LLPIN_PREFIX + 2, LLPIN_LENGTH + 1, 'digit'),
  ];
}

// ---------------------------------------------------------------------------
// One line
// ---------------------------------------------------------------------------

type Base = { line: number; raw: string; duplicateOf: null };

function unknown(base: Base, trimmed: string, error: LineError): UnknownResult {
  return {
    ...base,
    kind: 'unknown',
    cleaned: trimmed,
    showReadAs: false,
    verdict: 'invalid',
    errors: [error],
    notes: [],
    fields: null,
  };
}

function checkLine(raw: string, line: number, currentYear: number): LineResult {
  const base: Base = { line, raw, duplicateOf: null };
  const trimmed = raw.trim();
  // Normalise first, so an invisible character cannot shield a quote or comma from stripping.
  const s = stripWrapping(normalise(trimmed));
  /** Stripping or normalisation changed the text (outer trim and case are not counted). */
  const stripped = s !== trimmed;

  if (hasMultipleValues(s)) {
    return unknown(
      base,
      trimmed,
      lineError('multiple-values', 'There is more than one value on this line.', 'Put one number on each line.'),
    );
  }

  const compact = compactOf(s);
  const notRecognised = () =>
    unknown(
      base,
      trimmed,
      lineError(
        'unrecognised',
        'This is not a CIN or an LLPIN.',
        'A CIN looks like L17110MH1973PLC019786. An LLPIN looks like AAA-1234.',
      ),
    );

  if (!/^[A-Z0-9]+$/.test(compact)) return notRecognised();

  if (/^F\d{5}$/.test(compact)) {
    return unknown(
      base,
      trimmed,
      lineError('foreign-company', 'This looks like a foreign company number (FCRN), not a CIN or LLPIN.'),
    );
  }

  const digitCount = [...compact].filter(isDigit).length;
  const looksLikeCin = compact.length >= CIN_LENGTH - 6 && compact.length <= CIN_LENGTH + 6 && digitCount >= 8;
  const looksLikeLlpin =
    compact.length === LLPIN_LENGTH ||
    (compact.length >= LLPIN_LENGTH - 3 &&
      compact.length <= LLPIN_LENGTH + 3 &&
      (s.includes('-') || /^[A-Z]{3}/.test(compact)));

  if (looksLikeCin) {
    const cleaned = compact;
    const { errors, notes, fields } = checkCin(cleaned, currentYear);
    const result: CompanyResult = {
      ...base,
      kind: 'company',
      cleaned,
      showReadAs: stripped || cleaned !== s.toUpperCase(),
      verdict: errors.length === 0 ? 'valid' : 'invalid',
      errors,
      notes,
      fields,
    };
    return result;
  }

  if (looksLikeLlpin) {
    const cleaned =
      compact.length === LLPIN_LENGTH
        ? `${compact.slice(0, LLPIN_PREFIX)}-${compact.slice(LLPIN_PREFIX)}`
        : s.replace(/\s+/g, '').toUpperCase();
    const errors = checkLlpin(cleaned, compact);
    const result: LlpResult = {
      ...base,
      kind: 'llp',
      cleaned,
      showReadAs: stripped || cleaned !== s.toUpperCase(),
      verdict: errors.length === 0 ? 'valid' : 'invalid',
      errors,
      notes: [],
      fields: null,
    };
    return result;
  }

  return notRecognised();
}

// ---------------------------------------------------------------------------
// The list
// ---------------------------------------------------------------------------

export const checkList: CheckList = (text, options) => {
  const results: LineResult[] = [];
  const firstLineFor = new Map<string, number>();

  text.split(/\r\n|\r|\n/).forEach((raw, index) => {
    if (raw.trim() === '') return;
    const line = index + 1;
    const result = checkLine(raw, line, options.currentYear);
    const first = firstLineFor.get(result.cleaned);
    if (first === undefined) firstLineFor.set(result.cleaned, line);
    else result.duplicateOf = first;
    results.push(result);
  });

  return results;
};
