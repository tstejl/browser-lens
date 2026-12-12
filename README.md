# Browser Lens

A history manager for Chromium browsers that shows the entries Chromium hides
(redirect hops, sign-in chains, embedded pages) and deletes them properly, so
address-bar autocomplete stays clean.

Status: pre-alpha. See [docs/DESIGN.md](docs/DESIGN.md).

- `spike/`: throwaway M0 extension used to answer the design's open questions.
- `prototype/`: Python script that cleans hidden entries from a closed browser's History file.

## Development

Requires [Bun](https://bun.sh) (version in `.bun-version`).

```sh
bun install
bun run check      # format, lint (type-aware oxlint), types
bun run test       # unit tests
bun run test:e2e   # loads the built extension in Chromium
bun run build      # writes dist/extension; load it unpacked
```

Without local tools: every CI run uploads `browser-lens-extension` as an
artifact. Download it from the run's page, unzip and "Load unpacked".

TypeScript is strict and `any` is banned by lint (`no-explicit-any`, `no-unsafe-*`).
Validate untyped data (storage, messages, parsed files) with Valibot.
