# Note Basis — published research notes

Static site for the notes in a private research vault. **The vault never reaches this repo.** The
only interface is the extractor: it writes one JSON file per asset into `content/assets/`, and this
site renders whatever is in there.

## What is public

`content/` holds extracted JSON only — no note text, no file paths into the vault, no positions.

| File | Purpose |
|---|---|
| `content/assets/<slug>.json` | One published note: identity, one-liner, summary, ten answers, sources, snapshot |
| `content/index.json` | The index rows (ticker, one-liner, market value at write, dates, revision flag) |
| `content/manifest.json` | Every extracted slug, its source hash, `content_version` |
| `content/delta.json` | Nightly price and change since write, per slug. Regenerated, never hand-edited |
| `content/withdrawn.json` | The only hand-edited file: retired or removed pages, append-only |

## Build

```bash
npm install
npm run delta      # optional: refresh content/delta.json (real quotes, no guesses)
npm run build      # prebuild checks withdrawals, astro builds, pagefind indexes
npm run preview
```

Node 22+ (tested on 26). No framework beyond Astro; no client JavaScript on a content page.
Pagefind's UI is the single exception, and it loads on `/search/` only.

## Rules the build enforces

- **No silent deletion.** A slug that published last build and is gone from `content/assets/` fails
  the build unless it appears in `withdrawn.json` with a state, reason and date.
- **Content version.** The build refuses a `content_version` it does not understand.
- **Zero JavaScript.** No script tag on an asset page; the delta line is rendered at build time.

## Content contract

Answers and summaries carry a markdown whitelist only: bold, emphasis, code, links. Everything is
escaped before rendering, and links must be `http(s)`.

A note that is missing an optional block renders without it. There are no placeholders.
