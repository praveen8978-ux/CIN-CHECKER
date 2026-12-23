import { describe, it, expect, vi, afterEach } from 'vitest';
import { checkList } from './parser';
import type { CheckOptions, CompanyFields, LineResult, Span } from './contract';

const Y: CheckOptions = { currentYear: 2026 };

function one(s: string, o: CheckOptions = Y): LineResult {
  const r = checkList(s, o);
  expect(r).toHaveLength(1);
  return r[0]!;
}

/** Text a span covers in `cleaned` (1-based, end included). */
const at = (r: LineResult, s: Span) => r.cleaned.slice(s.start - 1, s.end);

const FIELD_KEYS: (keyof CompanyFields)[] = [
  'listing', 'industryCode', 'state', 'year', 'type', 'registrationNumber',
];

// ---------- Valid CIN, clean-up, showReadAs ----------
const CLEANUP: [raw: string, cleaned: string, showReadAs: boolean][] = [
  ['L17110MH1973PLC019786',       'L17110MH1973PLC019786', false],
  ['l17110mh1973plc019786',       'L17110MH1973PLC019786', false], // case only
  ['   L17110MH1973PLC019786\t',  'L17110MH1973PLC019786', false], // outer trim only
  ['"L17110MH1973PLC019786",',    'L17110MH1973PLC019786', true],  // quotes + comma
  ["'L17110MH1973PLC019786'",     'L17110MH1973PLC019786', true],
  ['L17110MH1973PLC019786,,',     'L17110MH1973PLC019786', true],
  ['L17110 MH 1973 PLC 019786',   'L17110MH1973PLC019786', true],  // internal spaces
  ['AAA-1234',                    'AAA-1234',              false],
  ['aaa-1234',                    'AAA-1234',              false], // case only
  ['AAB5678',                     'AAB-5678',              true],  // hyphen added
  ['AAA 1234',                    'AAA-1234',              true],  // space -> hyphen
  ['  Reliance Industries  ',     'Reliance Industries',   false], // unknown: trimmed raw, NOT uppercased
];

describe('clean-up and showReadAs', () => {
  it.each(CLEANUP)('%j -> %j (showReadAs %s)', (raw, cleaned, showReadAs) => {
    const r = one(raw);
    expect(r.raw).toBe(raw);
    expect(r.cleaned).toBe(cleaned);
    expect(r.showReadAs).toBe(showReadAs);
  });
});

// ---------- Fields on a valid CIN ----------
describe('valid CIN fields', () => {
  it('decodes every part', () => {
    expect(one('L17110MH1973PLC019786')).toMatchObject({
      line: 1, kind: 'company', verdict: 'valid', errors: [], notes: [], duplicateOf: null,
      fields: {
        listing: 'listed', industryCode: '17110', state: { code: 'MH' },
        year: 1973, type: { code: 'PLC', caveat: null }, registrationNumber: '019786',
      },
    });
  });
});

// ---------- Single-position errors (span must cover exactly `char`) ----------
const CHAR_ERRORS: {
  in: string; code: string; span: Span; char: string; nulls: keyof CompanyFields; hint: RegExp | null;
}[] = [
  { in: 'L1711OMH1973PLC019786', code: 'character', span: { start: 6, end: 6 },   char: 'O',    nulls: 'industryCode',       hint: /digit 0/i },
  { in: 'L17110M01973PLC019786', code: 'character', span: { start: 8, end: 8 },   char: '0',    nulls: 'state',              hint: /letter O/i },
  { in: 'L17110MH19A3PLC019786', code: 'character', span: { start: 11, end: 11 }, char: 'A',    nulls: 'year',               hint: null }, // no separate 'year' error
  { in: 'L17110MH1973PLC0I9786', code: 'character', span: { start: 17, end: 17 }, char: 'I',    nulls: 'registrationNumber', hint: /digit 1/i },
  { in: 'X17110MH1973PLC019786', code: 'listing',   span: { start: 1, end: 1 },   char: 'X',    nulls: 'listing',            hint: null },
  { in: 'L17110MH1973XYZ019786', code: 'type',      span: { start: 13, end: 15 }, char: 'XYZ',  nulls: 'type',               hint: null },
  { in: 'U72900KA2091PTC123456', code: 'year',      span: { start: 9, end: 12 },  char: '2091', nulls: 'year',               hint: null },
];

describe('single CIN errors', () => {
  it.each(CHAR_ERRORS)('$in -> $code at $span.start', (c) => {
    const r = one(c.in);
    expect(r.kind).toBe('company');
    expect(r.verdict).toBe('invalid');
    expect(r.errors).toHaveLength(1);
    const e = r.errors[0]!;
    expect(e.code).toBe(c.code);
    expect(e.span).toEqual(c.span);
    expect(at(r, e.span!)).toBe(c.char);
    if (c.hint) expect(e.hint).toMatch(c.hint);
    expect(r.fields).not.toBeNull();
    const fields = r.fields as CompanyFields;
    for (const k of FIELD_KEYS) {
      if (k === c.nulls) expect(fields[k]).toBeNull();
      else expect(fields[k]).not.toBeNull();
    }
  });
});

// ---------- Several errors, left to right ----------
describe('multiple errors', () => {
  it('reports them left to right', () => {
    const r = one('X1711OMH1973XYZ019786');
    expect(r.errors.map((e) => e.code)).toEqual(['listing', 'character', 'type']);
    expect(r.errors.map((e) => e.span)).toEqual([
      { start: 1, end: 1 }, { start: 6, end: 6 }, { start: 13, end: 15 },
    ]);
  });
});

// ---------- Year bounds, injected currentYear ----------
const YEARS: [input: string, currentYear: number, valid: boolean][] = [
  ['L99999MH1850PLC000002', 2026, true],
  ['L99999MH1849PLC000002', 2026, false], // below 1850
  ['U62099MH2026PTC256001', 2026, true],  // = currentYear
  ['U62099MH2026PTC256001', 2025, false], // same input, earlier injected year
  ['U62099MH2027PTC256001', 2026, false],
];

describe('year bounds', () => {
  afterEach(() => vi.useRealTimers());

  it.each(YEARS)('%s with currentYear %i -> valid %s', (input, currentYear, valid) => {
    const r = one(input, { currentYear });
    expect(r.verdict).toBe(valid ? 'valid' : 'invalid');
    if (!valid) expect(r.errors.map((e) => e.code)).toEqual(['year']);
  });

  it('ignores the system clock', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2000-01-01'));
    for (const [input, currentYear, valid] of YEARS) {
      expect(one(input, { currentYear }).verdict).toBe(valid ? 'valid' : 'invalid');
    }
  });
});

// ---------- Notes and FLC ----------
const NOTES = [
  { in: 'L17110MH1973PTC019786', verdict: 'valid',   notes: [{ code: 'listed-private', spans: [{ start: 1, end: 1 }, { start: 13, end: 15 }] }] },
  { in: 'L17110MH1973OPC019786', verdict: 'valid',   notes: [{ code: 'listed-private' }] },
  { in: 'U72200KA2015PTC000000', verdict: 'valid',   notes: [{ code: 'zero-registration', spans: [{ start: 16, end: 21 }] }] },
  { in: 'L1711OMH1973PTC000000', verdict: 'invalid', notes: [] }, // notes only on valid lines
];

describe('notes', () => {
  it.each(NOTES)('$in', (c) => {
    const r = one(c.in);
    expect(r.verdict).toBe(c.verdict);
    expect(r.notes).toHaveLength(c.notes.length);
    expect(r.notes).toMatchObject(c.notes);
  });

  it('FLC sets type.caveat, not a note', () => {
    const r = one('U65990MH2008FLC181234');
    expect(r).toMatchObject({ verdict: 'valid', notes: [], fields: { type: { code: 'FLC' } } });
    const caveat = (r.fields as CompanyFields).type?.caveat;
    expect(typeof caveat).toBe('string');
    expect(caveat!.length).toBeGreaterThan(0);
  });
});

// ---------- Length errors: alone, span null, company fields null ----------
const LENGTH: { in: string; kind: 'company' | 'llp'; count?: RegExp; notCount?: RegExp }[] = [
  { in: 'L17110MH1973PLC01978',   kind: 'company' }, // 20
  { in: 'L17110MH1973PLC0197860', kind: 'company' }, // 22
  { in: 'X1711OMH1973XYZ01978',   kind: 'company' }, // other faults hidden: still exactly 1 error
  { in: 'AAA-12345', kind: 'llp', count: /\b8\b/, notCount: /\b9\b/ }, // hyphen not counted
  { in: 'AAA123',    kind: 'llp', count: /\b6\b/ }, // ASSUMES 6 alphanumerics reads as LLP
];

describe('length errors', () => {
  it.each(LENGTH)('$in', (c) => {
    const r = one(c.in);
    expect(r.kind).toBe(c.kind);
    expect(r.verdict).toBe('invalid');
    expect(r.fields).toBeNull();
    expect(r.errors).toHaveLength(1);
    const e = r.errors[0]!;
    expect(e.code).toBe('length');
    expect(e.span).toBeNull();
    if (c.count) expect(e.message).toMatch(c.count);
    if (c.notCount) expect(e.message).not.toMatch(c.notCount);
  });
});

// ---------- LLPIN slots & hyphen indexing ----------
const LLP: { in: string; cleaned: string; span: Span | null; char?: string; hint?: RegExp }[] = [
  { in: 'AAA-1234', cleaned: 'AAA-1234', span: null },
  { in: 'AA1-1234', cleaned: 'AA1-1234', span: { start: 3, end: 3 }, char: '1', hint: /letter/i },
  { in: 'AA11234',  cleaned: 'AA1-1234', span: { start: 3, end: 3 }, char: '1' }, // hyphen added despite bad slot
  { in: 'A1A1234',  cleaned: 'A1A-1234', span: { start: 2, end: 2 }, char: '1' },
  { in: 'AAA-12B4', cleaned: 'AAA-12B4', span: { start: 7, end: 7 }, char: 'B' },
  { in: 'AAA12B4',  cleaned: 'AAA-12B4', span: { start: 7, end: 7 }, char: 'B' }, // 7, not 6
  { in: 'AAA123O',  cleaned: 'AAA-123O', span: { start: 8, end: 8 }, char: 'O', hint: /digit 0/i },
];

describe('LLPIN', () => {
  it.each(LLP)('$in -> $cleaned', (c) => {
    const r = one(c.in);
    expect(r.kind).toBe('llp');
    expect(r.fields).toBeNull();
    expect(r.cleaned).toBe(c.cleaned);
    if (c.span === null) {
      expect(r.verdict).toBe('valid');
      expect(r.errors).toEqual([]);
      return;
    }
    expect(r.verdict).toBe('invalid');
    expect(r.errors).toHaveLength(1);
    const e = r.errors[0]!;
    expect(e.code).toBe('character');
    expect(e.span).toEqual(c.span);
    expect(at(r, c.span)).toBe(c.char);
    if (c.hint) expect(e.hint).toMatch(c.hint);
  });
});

// ---------- Unknown lines ----------
const UNKNOWN = [
  { in: 'F02441',                          code: 'foreign-company', cleaned: 'F02441' },
  { in: 'L17110MH1973PLC019786, AAA-1234', code: 'multiple-values', cleaned: 'L17110MH1973PLC019786, AAA-1234' }, // ASSUMES kind 'unknown'
  { in: 'Reliance Industries',             code: 'unrecognised',    cleaned: 'Reliance Industries' },
];

describe('unknown lines', () => {
  it.each(UNKNOWN)('$in -> $code', (c) => {
    const r = one(c.in);
    expect(r).toMatchObject({ kind: 'unknown', verdict: 'invalid', fields: null, cleaned: c.cleaned });
    expect(r.errors).toHaveLength(1);
    expect(r.errors[0]).toMatchObject({ code: c.code, span: null });
  });
});

// ---------- Blank lines, line numbers, duplicates ----------
const DUPES = {
  text: [
    'L17110MH1973PLC019786',      // 1
    '',                           // 2  (blank)
    '"l17110mh1973plc019786",',   // 3  dup of 1
    'AAB5678',                    // 4
    '   ',                        // 5  ASSUMES whitespace-only = blank
    'AAB-5678',                   // 6  dup of 4
    'L1711OMH1973PLC019786',      // 7  invalid
    'L1711OMH1973PLC019786',      // 8  dup of 7 (invalid lines count)
    'Reliance Industries',        // 9
    'reliance industries',        // 10 NOT a dup: unknown cleaned keeps case
    '  Reliance Industries ',     // 11 dup of 9
    '',                           // 12
  ].join('\n'),
  lines:       [1, 3, 4, 6, 7, 8, 9, 10, 11],
  duplicateOf: [null, 1, null, 4, null, 7, null, null, 9],
};
const CRLF = { text: 'AAA-1234\r\n\r\nAAA-1234\r\n', lines: [1, 3], duplicateOf: [null, 1] };
const EMPTY = ['', '\n\n', '   \n\t'];

describe('line numbers and duplicates', () => {
  it.each([['LF', DUPES], ['CRLF', CRLF]] as const)('%s', (_name, c) => {
    const r = checkList(c.text, Y);
    expect(r.map((x) => x.line)).toEqual(c.lines);
    expect(r.map((x) => x.duplicateOf)).toEqual(c.duplicateOf);
  });

  it.each(EMPTY)('blank-only input %j gives no results', (text) => {
    expect(checkList(text, Y)).toEqual([]);
  });
});

// ---------- Audit regressions ----------
describe('audit regressions', () => {
  // 1. Linear-time clean-up: these took ~3 s each with the old regex stripping.
  it.each([
    ['50,000 commas mid-line', 'A' + ','.repeat(50_000) + 'B', 'multiple-values'],
    ['30,000 trailing " ,"', 'A' + ' ,'.repeat(30_000), 'unrecognised'],
    ['50,000 trailing quotes and commas', 'AAA-1234' + '",'.repeat(25_000), null],
  ] as const)('%s stays fast', (_name, text, code) => {
    const t = performance.now();
    const r = one(text);
    expect(performance.now() - t).toBeLessThan(250);
    if (code) expect(r.errors[0]?.code).toBe(code);
    else expect(r).toMatchObject({ kind: 'llp', verdict: 'valid', cleaned: 'AAA-1234', showReadAs: true });
  });

  // 2. ROC code named in contract.ts (StateField example).
  it('accepts MR as Maharashtra, Mumbai-II', () => {
    expect(one('U72200MR2015PTC001234')).toMatchObject({
      verdict: 'valid',
      fields: { state: { code: 'MR', name: 'Maharashtra', office: 'Mumbai-II' } },
    });
  });

  // 3. Zero-width characters.
  it.each([
    ['zero-width space', 'L17110MH1973PLC\u200B019786'],
    ['zero-width joiner', 'L17110\u200DMH1973PLC019786'],
    ['word joiner', 'L17110MH1973\u2060PLC019786'],
  ])('removes a %s', (_name, input) => {
    expect(one(input)).toMatchObject({
      kind: 'company', verdict: 'valid', cleaned: 'L17110MH1973PLC019786', showReadAs: true,
    });
  });

  it('treats a zero-width copy as a duplicate', () => {
    const r = checkList('L17110MH1973PLC019786\nL17110MH1973PLC\u200B019786', Y);
    expect(r.map((x) => x.duplicateOf)).toEqual([null, 1]);
  });

  // 4. Unicode dashes in LLPINs.
  it.each([
    ['en dash', 'AAA\u20131234'],
    ['em dash', 'AAA\u20141234'],
    ['non-breaking hyphen', 'AAA\u20111234'],
    ['minus sign', 'AAA\u22121234'],
  ])('reads an LLPIN with a %s', (_name, input) => {
    expect(one(input)).toMatchObject({ kind: 'llp', verdict: 'valid', cleaned: 'AAA-1234', showReadAs: true });
  });

  // 5. Trailing semicolons.
  it.each([
    ['L17110MH1973PLC019786;', 'L17110MH1973PLC019786'],
    ['"AAA-1234";', 'AAA-1234'],
    ["'AAA-1234',;", 'AAA-1234'],
  ])('strips trailing separators from %j', (input, cleaned) => {
    expect(one(input)).toMatchObject({ verdict: 'valid', cleaned, showReadAs: true });
  });

  it('still flags semicolon-separated values', () => {
    expect(one('L17110MH1973PLC019786; AAA-1234').errors[0]?.code).toBe('multiple-values');
  });
});

// ---------- State / ROC codes ----------
describe('state and ROC codes', () => {
  // CINs found on the public company-data site named beside each (Dec 2026).
  // The source comments on each code in parser.ts give more detail.
  it.each([
    ['U45209PN2010PTC136201', 'PN', 'Maharashtra', 'Pune'],             // Zauba Corp
    ['U41000TS2024PTC190618', 'TS', 'Telangana', null],                 // Tracxn
    ['U22209OD2023PTC042377', 'OD', 'Odisha', null],                    // Tofler
    ['U68100UT2023PTC015556', 'UT', 'Uttarakhand', null],               // FalconEbiz
    ['U45209TZ2020PTC035115', 'TZ', 'Tamil Nadu', 'Coimbatore'],        // Zauba Corp
    // ROCs opened 16 Feb 2026
    ['U46909DC2026PTC477424', 'DC', 'Delhi', 'Delhi-II'],               // FalconEbiz
    ['U47721ME2026PTC473680', 'ME', 'Maharashtra', 'Nagpur'],           // Planetexim
    ['U25920MR2026PTC477194', 'MR', 'Maharashtra', 'Mumbai-II'],        // Zauba Corp
    ['U62020UW2026PTC256589', 'UW', 'Uttar Pradesh', 'Uttar Pradesh-II'], // Tracxn
    ['U63999WR2026PTC296876', 'WR', 'West Bengal', 'Kolkata-II'],       // Tracxn
    // Ladakh: LH up to 2022, then JK through ROC Jammu
    ['U15490LH2022PTC011306', 'LH', 'Ladakh', null],                    // Zauba Corp, FalconEbiz
    ['U42101JK2023PTC014353', 'JK', 'Jammu and Kashmir or Ladakh', null], // Moon Land Infra, Leh: Zauba Corp, Kreditaid
  ] as const)('%s is valid (%s)', (input, code, name, office) => {
    expect(one(input)).toMatchObject({
      kind: 'company', verdict: 'valid', errors: [], notes: [],
      fields: { state: { code, name, office } },
    });
  });

  // Older and newer codes for the same state, and second ROC offices.
  it.each([
    ['TG', 'Telangana', null],
    ['OR', 'Odisha', null],
    ['UR', 'Uttarakhand', null],
    ['JK', 'Jammu and Kashmir or Ladakh', null],
    ['LH', 'Ladakh', null],
    ['MH', 'Maharashtra', null],
    ['MR', 'Maharashtra', 'Mumbai-II'],
    ['ME', 'Maharashtra', 'Nagpur'],
    ['DL', 'Delhi', null],
    ['DC', 'Delhi', 'Delhi-II'],
    ['UP', 'Uttar Pradesh', null],
    ['UW', 'Uttar Pradesh', 'Uttar Pradesh-II'],
    ['WB', 'West Bengal', null],
    ['WR', 'West Bengal', 'Kolkata-II'],
    ['TN', 'Tamil Nadu', null],
    ['TZ', 'Tamil Nadu', 'Coimbatore'],
  ] as const)('%s is %s%s', (code, name, office) => {
    expect(one(`U72200${code}2015PTC001234`)).toMatchObject({
      verdict: 'valid', notes: [], fields: { state: { code, name, office } },
    });
  });

  // A code not in the table is "Not valid": far more likely a typo than a new ROC.
  // The hint gives the right code where there is one, and always suggests MCA.
  it.each([
    ['ZZ', null],
    ['MG', null],                                            // typo for MH
    ['LA', 'Ladakh is LH on CINs registered up to 2022, and JK from 2023.'],
    ['CG', 'Chhattisgarh is CT.'],
    ['UK', 'Uttarakhand is UT, or UR on older CINs.'],
  ] as const)('%s is not valid', (code, usual) => {
    const r = one(`L17110${code}1973PLC019786`);
    expect(r).toMatchObject({ kind: 'company', verdict: 'invalid', notes: [] });
    expect(r.errors).toHaveLength(1);
    const e = r.errors[0]!;
    expect(e).toMatchObject({
      code: 'state',
      message: `${code} is not a state or ROC code we know.`,
      span: { start: 7, end: 8 },
    });
    expect(e.hint).toBe(
      usual ? `${usual} If this CIN is new, check it on the MCA website.` : 'If this CIN is new, check it on the MCA website.',
    );
    expect(at(r, e.span!)).toBe(code);
    // Only the state is unknown: every other part still decodes.
    const fields = r.fields as CompanyFields;
    expect(fields.state).toBeNull();
    for (const k of FIELD_KEYS) if (k !== 'state') expect(fields[k]).not.toBeNull();
  });
});
