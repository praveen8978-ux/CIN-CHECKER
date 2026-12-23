# CIN and LLPIN checker

Live app: https://cin-checker-xi.vercel.app/

Paste a list of Indian company numbers (CINs) and LLP numbers (LLPINs), one per line, and see what each one means or exactly what is wrong with it. Everything runs in the browser. It checks the format only and does not confirm that a company exists in MCA records.

## Run it

```
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Runs the unit tests |
| `npm run build` | Type-checks, then builds to `dist` |
| `npm run contrast` | Checks every text colour against WCAG AA |

## Where things are

| File | Purpose |
|---|---|
| `src/contract.ts` | The types shared by the parser and the page |
| `src/parser.ts` | The parser: `checkList`, typed as `CheckList` |
| `src/parser.test.ts` | Unit tests for the parser |
| `src/check.ts` | The one place the page calls the parser |
| `src/components/` | The page |
| `src/styles/tokens.css` | Colours, fonts and sizes |

## Decisions and limits

- **Unknown state codes are "Not valid".** A code we don't know is most likely a typo. The message suggests checking MCA, in case the code is new.
- **State and ROC codes.** We could not find an official MCA table of these codes. Each code we added names its evidence in `src/parser.ts`. UW, WR and TZ have the least evidence: one CIN each, from one site.
- **FLC.** What FLC means is unverified, and the page says so.
- **Not supported.** Full-width characters, and dots or slashes used as separators. These lines are reported as "This is not a CIN or an LLPIN".

Built with help from Claude Code.
