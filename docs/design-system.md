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

- Radius: `rounded-chip` 4px, `rounded-control` 8px, `rounded-row` 12px, `rounded-panel` 16px.
- Shadow: `shadow-sm` for sticky bars, `shadow-raised` for menus.
- Font: Inter (bundled, variable weight) via `font-sans`. Weights come from
  `--bl-weight-normal/medium/semibold` (400/500/600). Dark mode thins them to 370/470/570,
  because light text on a dark background looks heavier; a debug setting turns that off.
  Inter has no Japanese or Chinese characters, so `--bl-font-cjk` names the system UI fonts for
  each language, chosen by `lang` on `<html>`.
- Type: every view's title (`h1`) is `text-xl` semibold, whether it sits in a panel or above
  one. Lines break only where their container runs out of room: there is no fixed measure and no
  `text-wrap: balance` or `pretty`, which break early. Help text is written as short sentences,
  and `Sentences` (`src/ui/sentences.tsx`) puts each one on a line of its own, splitting with
  the browser's sentence rules so Japanese and Chinese full stops count too. A sentence of help
  text stays under about 110 characters in every language (`test/i18n.test.ts`). Small-capital
  group headings in the sidebar use `tracking-widest` (0.1em).
- Edges: every column's first row starts at the same distance from the top of the window,
  `--bl-edge` (24 px; Tailwind `pt-edge`, `py-edge`). That is the sidebar header, and each
  view's first panel or action bar by its top border. A first row that is a header or a plain
  title is `--bl-head` tall (32 px; `h-head`, `size-head`), so the Settings title row and the
  sidebar header share a middle. `e2e/support/screens.ts` measures these edges in every view,
  theme and width and fails when one is off by more than half a pixel.
- Grid: every length sits on a 4 px grid, and larger steps prefer multiples of 8.
  - Spacing, sizes and positions use whole Tailwind steps (`gap-2` is 8 px, `h-9` is 36 px);
    half steps such as `gap-1.5` or `px-2.5` are not allowed.
  - In CSS, padding, margin, gap, sizes and offsets in rem or px are multiples of 0.25rem or
    4px.
  - Radii are 4, 8, 12 and 16 px. Icons are 12, 16, 20, 24 or 32 px (the `IconSize` type).
  - Text sizes follow the type scale, and every line height is a multiple of 4 px (`text-2xs`
    is 11 px on a 12 px line).
  - The 1.5 px borders, focus outlines and motion offsets are exempt.
  - `scripts/design-lint.ts` (rule `off-grid`) enforces the class and CSS parts.
  - The grid is exact at Normal density. Compact scales the root size, so the whole grid scales
    with it.
- Motion: `--bl-duration-fast` 120ms, `--bl-duration-base` 180ms, `--bl-duration-slow` 220ms,
  `--bl-ease` (ease-out). All durations become 0 when the system asks for reduced motion.
  `--bl-duration-reveal` (400ms) is only for the theme switch, whose new theme spreads in a
  circle from the clicked control in both directions (`src/ui/reveal.ts`).
- Density: `data-density="compact"` on `<html>` sets the root font size to 93.75%, so every
  rem-based size (text, spacing, icons sized in rem) shrinks together. Size things in rem
  (Tailwind's scale) so they follow it; only borders stay in px.

The accent is a single token, so it can be changed in one place.

## Patterns

- **Action bar** (`src/ui/sticky-bar.tsx`): one card on every list view. It sticks to the top
  of the window, with the page background fading out under it so rows never meet a hard edge.
  The "Action bar: Bottom" setting floats it at the bottom instead (`data-bar-position` on
  `<html>`): rows that grow out of it open upward, and so do its menus (`.bar-pop`).
- **Bar buttons**: every button in the bar has an icon and a label (Search, Filter, Clear,
  Delete). Search and Filter take an accent border while their row is open.
- **Search row** (`src/history/search-box.tsx`): Search, `/` or Ctrl+K grow a row with a tall
  field and Close. The placeholder names the ways to search (words, `site:`, `re:`); there is
  no second line of help. The field keeps its plain border on focus: the Search button already
  shows the row is open. Closing folds the row away and then clears the search.
- **Search and filters together**: both narrow the same list, and a page shows only if it
  matches both. The bar's heading says which are on ("Matching search and filters"). Neither
  row closes on a click elsewhere; only its button, Close or Esc closes it.
- **Selecting** (History): a day or hour checkbox shows none, some or all of its pages
  selected; the day's page count never changes. There is no per-day Select menu: to select
  only redirects or trackers, turn on that Type in the filter row and select the day. Nothing
  else appears when pages are selected. One Delete in the bar deletes everything selected, on
  every day, and its confirmation gives the total, with redirects and kept pages.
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
| No English text written into a component; it comes from `src/i18n/` | `scripts/design-lint.ts` |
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
