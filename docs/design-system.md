# Design system

Browser Lens pages share one set of design tokens and a few rules that are checked by tooling, so a
change that breaks them fails `bun run check` or `bun run test` instead of relying on review.

## Tokens

All colors live in [`src/ui/theme.css`](../src/ui/theme.css), each written once as
`light-dark(light value, dark value)`. Pages follow the system theme; `data-theme="light"` or
`data-theme="dark"` on `<html>` pins one. Nothing else in `src/` may contain a raw color.

| Token                                | Use                                                    |
| ------------------------------------ | ------------------------------------------------------ |
| `bg`, `surface`, `raised`            | Page background, panels and rows, menus and popovers   |
| `sel`, `line`, `border`, `bar`       | Selected row, row dividers, control borders, chart bars |
| `fg`, `muted`, `faint`               | Text by importance: primary, secondary, tertiary       |
| `accent`, `accent-fg`, `accent-soft` | Links, checkboxes, focus; text on accent; tinted fill  |
| `danger`, `danger-fg`                | Deleting, and nothing else                             |
| `keep`, `tracker`, `hop`             | Small icons that mark kept pages, trackers, redirects   |
| `domain`                             | The Sites view's sidebar icon                          |

In Tailwind classes the tokens are the whole palette (`bg-surface`, `text-muted`, `border-border`).
The default Tailwind colors, shadows, radii and fonts are removed, so `bg-red-500` does not exist.

Other scales:

- Radius: `rounded-chip` 6px, `rounded-control` 8px, `rounded-row` 10px, `rounded-panel` 14px.
- Shadow: `shadow-sm` for sticky bars, `shadow-raised` for menus.
- Font: Inter (bundled, variable weight) via `font-sans`.
- Spacing: Tailwind's 4px scale.
- Motion: `--bl-duration-fast` 120ms, `--bl-duration-base` 180ms, `--bl-duration-slow` 220ms,
  `--bl-ease` (ease-out). All durations become 0 when the system asks for reduced motion.
  `--bl-duration-reveal` (400ms) is only for the theme switch, whose new theme spreads in a
  circle from the clicked control in both directions (`src/ui/reveal.ts`).
- Density: `data-density="compact"` on `<html>` sets the root font size to 93.75%, so every
  rem-based size (text, spacing, icons sized in rem) shrinks together. Size things in rem
  (Tailwind's scale) so they follow it; only borders stay in px.

The accent is a single token, so it can be changed in one place.

## Patterns

- **Sticky bar** (`src/ui/sticky-bar.tsx`): one card at the top of every list view. Below it the
  page background fades out over the last 1.25rem, so rows scroll under it without a hard edge.
  An optional second row (the filter row) opens inside the same card.
- **Filter row** (`src/ui/filter-row.tsx`): the Filter button opens it; pressing Filter again or
  Esc closes it and clears every filter, so nothing filters while the row is hidden. Groups sit
  on one line, each label beside its own control: Type (toggle chips, union) and Older than
  (1, 3, 6 months, or a date). Groups never split across lines.
- **Tags** (Hidden entries): a short word with an icon per reason, never a sentence. Each has a
  one-line meaning in its title and in the Tags legend.
- **Sidebar tiles**: each view's icon sits on a tile tinted with its own token at 14%.
- **Done toast** (`src/ui/toast.tsx`): after a deletion, a toast slides up for three seconds,
  says what went in plain words and draws a check. A second toast replaces the first.
- **Empty states** (`src/ui/empty-state.tsx`): an accent-soft icon tile and one plain sentence.
- **Deleting rows**: rows fade, then each run of adjacent rows closes as one block
  (`src/ui/fold-away.ts`); when a whole hour or day goes, its
  section folds as one block rather than row by row.

## Checked rules

| Rule                                       | Checked by                    |
| ------------------------------------------ | ----------------------------- |
| Text reaches 4.5:1 contrast on every surface it uses, icons and checkboxes 3:1, in light and dark | `test/theme-contrast.test.ts` |
| No raw colors outside `theme.css`         | `scripts/design-lint.ts`      |
| No Tailwind arbitrary values such as `p-[13px]` | `scripts/design-lint.ts` |
| No middle dots or bullets joining facts in one line of text | `scripts/design-lint.ts` |

`LEGACY` in `scripts/design-lint.ts` held pages written before the design system. Every page has
been redesigned, so it is empty; the lint fails if an entry is added back for a file that passes.

## Writing rules

These are reviewed rather than linted:

- Hierarchy over decoration. Decide what matters in a row, what can be condensed and what can be
  left out. Separate facts with layout, headings and icons, not punctuation.
- Muted by default. Color appears on small icons; red only for deleting.
- Nothing looks cut off. Labels and buttons never truncate or end in an ellipsis. Only web
  addresses shorten, in the middle of the path.
- Page titles in lists take one line. A title that does not fit fades out at its end
  (`.fade-line` with the `fadeWhenClipped` ref) and shows in full on hover; it never wraps.
- Neighboring selected rows read as one block: mark rows with `data-selected` and only the
  block's outer corners are rounded.
- Icons only when unmistakable. No icon-only buttons for actions that change data.
- No small print. If a control seems to need a footnote, change the design; when an explanation is
  truly needed, put one plain sentence behind an info icon.
- Deleted rows disappear; they are never shown struck through.
- Deleting asks once, in a small popover under the Delete button (280px): the title names what
  goes ("Delete 5 pages and 3 redirects?"), a line per fact worth knowing (kept pages among
  them), and "This can't be undone". Buttons are short: Cancel and Delete. Controls never move or
  change their label to confirm, and nothing waits on a timer. A single page deletes at once.
