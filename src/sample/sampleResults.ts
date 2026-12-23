/**
 * Hand-written results so the page can be built before the parser exists.
 * Nothing here checks anything: the same rows come back whatever is pasted.
 * Delete this folder once the real parser is connected.
 *
 * Preview other states with ?sample=long (5,000 rows) or ?sample=wrong.
 */
import type {
  CheckList,
  CompanyFields,
  CompanyResult,
  LineError,
  LineResult,
  LlpResult,
  UnknownResult,
} from '../contract';
import { EXAMPLE_LINES } from '../example';

const raw = (line: number) => EXAMPLE_LINES[line - 1] ?? '';

const base = (line: number, cleaned: string) => ({
  line,
  raw: raw(line),
  cleaned,
  showReadAs: false,
  verdict: 'valid' as const,
  errors: [] as LineError[],
  notes: [],
  duplicateOf: null,
});

const MH = { code: 'MH', name: 'Maharashtra', office: null };
const PLC = { code: 'PLC', label: 'Public company', caveat: null };
const PTC = { code: 'PTC', label: 'Private company', caveat: null };

const brief: CompanyFields = {
  listing: 'listed',
  industryCode: '17110',
  state: MH,
  year: 1973,
  type: PLC,
  registrationNumber: '019786',
};

const company = (
  line: number,
  cleaned: string,
  fields: CompanyFields | null,
  rest: Partial<CompanyResult> = {},
): CompanyResult => ({ ...base(line, cleaned), kind: 'company', fields, ...rest });

const llp = (line: number, cleaned: string, rest: Partial<LlpResult> = {}): LlpResult => ({
  ...base(line, cleaned),
  kind: 'llp',
  fields: null,
  ...rest,
});

const unknown = (line: number, error: LineError): UnknownResult => ({
  ...base(line, raw(line)),
  kind: 'unknown',
  verdict: 'invalid',
  fields: null,
  errors: [error],
});

const SAMPLE: LineResult[] = [
  company(1, 'L17110MH1973PLC019786', brief),
  llp(2, 'AAA-1234'),
  company(3, 'L99999MH1863PLC000002', {
    ...brief,
    industryCode: '99999',
    year: 1863,
    registrationNumber: '000002',
  }),
  company(4, 'U62099UW2026PTC256001', {
    listing: 'unlisted',
    industryCode: '62099',
    state: { code: 'UW', name: 'Uttar Pradesh', office: 'Uttar Pradesh-II' },
    year: 2026,
    type: PTC,
    registrationNumber: '256001',
  }),
  company(5, 'U74999TZ2018OPC030912', {
    listing: 'unlisted',
    industryCode: '74999',
    state: { code: 'TZ', name: 'Tamil Nadu', office: 'Coimbatore' },
    year: 2018,
    type: { code: 'OPC', label: 'One-person company', caveat: null },
    registrationNumber: '030912',
  }),
  company(7, 'L17110MH1973PLC019786', brief, { showReadAs: true, duplicateOf: 1 }),
  llp(8, 'AAB-5678', { showReadAs: true }),
  company(
    9,
    'L1711OMH1973PLC019786',
    { ...brief, industryCode: null },
    {
      verdict: 'invalid',
      errors: [
        {
          code: 'character',
          message: 'Character 6 is the letter O. It should be a digit.',
          hint: 'Did you mean the digit 0?',
          span: { start: 6, end: 6 },
        },
      ],
    },
  ),
  company(
    10,
    'L17110MH1973PTC019786',
    { ...brief, type: PTC },
    {
      notes: [
        {
          code: 'listed-private',
          message:
            'The first letter, L, says listed. The type, PTC, says private. A private company can’t be listed.',
          spans: [
            { start: 1, end: 1 },
            { start: 13, end: 15 },
          ],
        },
      ],
    },
  ),
  company(11, 'U85300KL2019NPL059001', {
    listing: 'unlisted',
    industryCode: '85300',
    state: { code: 'KL', name: 'Kerala', office: null },
    year: 2019,
    type: { code: 'NPL', label: 'Not-for-profit company (Section 8)', caveat: null },
    registrationNumber: '059001',
  }),
  company(12, 'L40101DL1975GOI007966', {
    listing: 'listed',
    industryCode: '40101',
    state: { code: 'DL', name: 'Delhi', office: null },
    year: 1975,
    type: { code: 'GOI', label: 'Central government company', caveat: null },
    registrationNumber: '007966',
  }),
  company(13, 'U65990MH2008FLC181234', {
    listing: 'unlisted',
    industryCode: '65990',
    state: MH,
    year: 2008,
    type: {
      code: 'FLC',
      label: 'Public company',
      caveat:
        'Sources disagree on the rest of FLC. Most say subsidiary of a foreign company, one says financial lease company. This is unverified.',
    },
    registrationNumber: '181234',
  }),
  company(
    14,
    'U72200CG2015PTC001234',
    {
      listing: 'unlisted',
      industryCode: '72200',
      state: null,
      year: 2015,
      type: PTC,
      registrationNumber: '001234',
    },
    {
      verdict: 'invalid',
      errors: [
        {
          code: 'state',
          message: 'CG is not a state code we recognise in CINs.',
          hint: 'Chhattisgarh is normally CT.',
          span: { start: 7, end: 8 },
        },
      ],
    },
  ),
  company(
    15,
    'U72900KA2091PTC123456',
    {
      listing: 'unlisted',
      industryCode: '72900',
      state: { code: 'KA', name: 'Karnataka', office: null },
      year: null,
      type: PTC,
      registrationNumber: '123456',
    },
    {
      verdict: 'invalid',
      errors: [
        {
          code: 'year',
          message: 'The year is 2091, which is in the future.',
          hint: null,
          span: { start: 9, end: 12 },
        },
      ],
    },
  ),
  company(16, 'L17110MH1973PLC01978', null, {
    verdict: 'invalid',
    errors: [
      {
        code: 'length',
        message: 'This has 20 characters. A CIN has 21, so 1 is missing.',
        hint: null,
        span: null,
      },
    ],
  }),
  unknown(17, {
    code: 'foreign-company',
    message: 'This looks like a foreign company number (FCRN), not a CIN or LLPIN.',
    hint: null,
    span: null,
  }),
  llp(18, 'AA1-1234', {
    verdict: 'invalid',
    errors: [
      {
        code: 'character',
        message: 'Character 3 is the digit 1. It should be a letter.',
        hint: 'Did you mean the letter I?',
        span: { start: 3, end: 3 },
      },
    ],
  }),
  unknown(19, {
    code: 'multiple-values',
    message: 'There is more than one value on this line.',
    hint: 'Put one number on each line.',
    span: null,
  }),
  unknown(20, {
    code: 'unrecognised',
    message: 'This is not a CIN or an LLPIN.',
    hint: 'A CIN looks like L17110MH1973PLC019786. An LLPIN looks like AAA-1234.',
    span: null,
  }),
];

function long(count: number): LineResult[] {
  return Array.from({ length: count }, (_, i) => {
    const row = SAMPLE[i % SAMPLE.length]!;
    return { ...row, line: i + 1, duplicateOf: null };
  });
}

export const sampleCheckList: CheckList = () => {
  const mode = new URLSearchParams(window.location.search).get('sample');
  if (mode === 'long') return long(5000);
  if (mode === 'wrong') return SAMPLE.filter((r) => r.verdict === 'invalid');
  return SAMPLE;
};
