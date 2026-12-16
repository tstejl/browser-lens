/**
 * The filter row: narrow a list by type and by age. Pure, so it can be unit tested; the views
 * supply what each type means for their own entries.
 */

/** "Older than" presets, in whole calendar months. */
export const AGE_PRESETS = [1, 3, 6] as const;
type AgePreset = (typeof AGE_PRESETS)[number];

/** No age limit, a preset number of months, or a day ("YYYY-MM-DD", local time). */
export type Age =
  { kind: "any" } | { kind: "months"; months: AgePreset } | { kind: "before"; day: string };

export const ANY_AGE: Age = { kind: "any" };

export interface Filters<T extends string> {
  /** Types to show. Empty means every type. */
  readonly types: ReadonlySet<T>;
  readonly age: Age;
}

export function noFilters<T extends string>(): Filters<T> {
  return { types: new Set<T>(), age: ANY_AGE };
}

/**
 * The time before which an entry counts as older than `age`, in ms since the epoch, or null when
 * there is no age limit. Months are calendar months back from `now`; a day means its midnight.
 */
export function ageCutoff(age: Age, now: number): number | null {
  if (age.kind === "any") return null;
  if (age.kind === "before") {
    const [year, month, day] = age.day.split("-").map(Number);
    if (year === undefined || month === undefined || day === undefined) return null;
    const time = new Date(year, month - 1, day).getTime();
    return Number.isNaN(time) ? null : time;
  }
  const date = new Date(now);
  const dayOfMonth = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() - age.months);
  // Clamp to the last day of the target month (March 31 minus one month is February 28 or 29).
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(dayOfMonth, lastDay));
  return date.getTime();
}

/** How many filters are on, for the count on the Filter button. */
export function activeCount<T extends string>(filters: Filters<T>): number {
  return (filters.types.size > 0 ? 1 : 0) + (filters.age.kind === "any" ? 0 : 1);
}

/**
 * Keeps the items that match: of one of the chosen types (any, when none are chosen) and last
 * seen before the age cutoff. `typesOf` and `timeOf` say what an item is and when it was seen.
 */
export function applyFilters<I, T extends string>(
  items: readonly I[],
  filters: Filters<T>,
  typesOf: (item: I) => ReadonlySet<T>,
  timeOf: (item: I) => number,
  now: number
): I[] {
  const cutoff = ageCutoff(filters.age, now);
  if (filters.types.size === 0 && cutoff === null) return [...items];
  return items.filter((item) => {
    if (cutoff !== null && timeOf(item) >= cutoff) return false;
    if (filters.types.size === 0) return true;
    for (const type of typesOf(item)) if (filters.types.has(type)) return true;
    return false;
  });
}

/**
 * What narrows a list, for its heading: a list both searched and filtered shows only what
 * matches both. Null when neither is on.
 */
export function narrowedBy(searching: boolean, filtered: boolean): string | null {
  if (searching && filtered) return "Matching search and filters";
  if (searching) return "Matching search";
  if (filtered) return "Matching filters";
  return null;
}
