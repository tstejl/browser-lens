import type { JSX } from "@solidjs/web";

/**
 * The icon set: simple 24px line icons drawn with currentColor, so they take the text color or a
 * token color from their parent. Add an icon only when its meaning is unmistakable.
 */
const PATHS = {
  grip: () => (
    <>
      <circle cx="9" cy="6" r="1" />
      <circle cx="15" cy="6" r="1" />
      <circle cx="9" cy="12" r="1" />
      <circle cx="15" cy="12" r="1" />
      <circle cx="9" cy="18" r="1" />
      <circle cx="15" cy="18" r="1" />
    </>
  ),
  refresh: () => (
    <>
      <path d="M20 11a8 8 0 1 0-2.3 5.7" />
      <path d="M20 4v7h-7" />
    </>
  ),
  search: () => (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  clock: () => (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  globe: () => (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </>
  ),
  layers: () => (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 13 9 5 9-5" />
    </>
  ),
  scan: () => (
    <>
      <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" />
      <path d="M8 12h8" />
    </>
  ),
  settings: () => (
    <>
      <path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" />
      <circle cx="15" cy="6" r="2" />
      <circle cx="9" cy="12" r="2" />
      <circle cx="17" cy="18" r="2" />
    </>
  ),
  monitor: () => (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </>
  ),
  sun: () => (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  moon: () => <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />,
  tag: () => (
    <>
      <path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9Z" />
      <circle cx="8" cy="8" r="1.5" />
    </>
  ),
  hop: () => (
    <>
      <path d="M5 4v7a3 3 0 0 0 3 3h11" />
      <path d="m15 10 4 4-4 4" />
    </>
  ),
  pin: () => (
    <>
      <path d="M9 4h6l-1 6 3 3v2H7v-2l3-3-1-6Z" />
      <path d="M12 15v6" />
    </>
  ),
  pencil: () => (
    <>
      <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
      <path d="m13 7 4 4" />
    </>
  ),
  x: () => <path d="M6 6l12 12M18 6 6 18" />,
  filter: () => <path d="M4 6h16M7 12h10M10 18h4" />,
  upload: () => <path d="M12 15V4M7 9l5-5 5 5M5 15v4h14v-4" />,
  plus: () => <path d="M12 5v14M5 12h14" />,
  /** Clear a selection: an empty checkbox with an x. */
  deselect: () => (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="m9.5 9.5 5 5m0-5-5 5" />
    </>
  ),
  check: () => (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  info: () => (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  trash: () => <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  right: () => <path d="m9 6 6 6-6 6" />,
  left: () => <path d="m15 6-6 6 6 6" />,
  down: () => <path d="m6 9 6 6 6-6" />,
  up: () => <path d="m6 15 6-6 6 6" />,
  calendar: () => (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10h16M9 3v4M15 3v4" />
    </>
  )
} satisfies Record<string, () => JSX.Element>;

export type IconName = keyof typeof PATHS;

/** Icon sizes in px, on the 4 px grid. */
export type IconSize = 12 | 16 | 20 | 24 | 32;

export function Icon(props: { name: IconName; size?: IconSize; class?: string }): JSX.Element {
  // In rem, so icons follow the density setting with the text beside them.
  const size = (): string => `${String((props.size ?? 16) / 16)}rem`;
  return (
    <svg
      class={props.class}
      style={{ width: size(), height: size(), "flex-shrink": "0" }}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {PATHS[props.name]()}
    </svg>
  );
}
