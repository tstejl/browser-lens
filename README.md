# Browser Lens

A history manager for Chromium browsers that shows the entries Chromium hides
(redirect hops, sign-in chains, embedded pages) and deletes them properly, so
address-bar autocomplete stays clean.

Status: pre-alpha. See [docs/DESIGN.md](docs/DESIGN.md).

- `spike/`: throwaway M0 extension used to answer the design's open questions.
- `prototype/`: Python script that cleans hidden entries from a closed browser's History file.
