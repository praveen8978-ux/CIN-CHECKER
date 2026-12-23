# CIN and LLPIN checker

Paste a list of Indian company numbers (CINs) and LLP numbers (LLPINs), one per line, and see what each one means or exactly what is wrong with it. Everything runs in the browser. It checks the format only and does not confirm that a company exists in MCA records.

**Status:** the page runs on fixed sample data until the parser is connected.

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
| `src/check.ts` | The one place the page calls the parser |
| `src/components/` | The page |
| `src/styles/tokens.css` | Colours, fonts and sizes |
| `src/sample/` | Temporary sample results |

## Connect the parser

1. Export `checkList` from `src/parser.ts`, typed as `CheckList` from the contract.
2. In `src/check.ts`, replace the two export lines as its comment shows.
3. Delete `src/sample/`.

Until then, `?sample=long` previews 5,000 rows and `?sample=wrong` previews a list with nothing valid.
