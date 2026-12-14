import { DEFAULT_DATE_TIME, makeDateTimeFormat, type DateTimeFormat } from "../datetime";

/**
 * The page's date and time formatter. It follows the browser's language: an extension cannot
 * read the operating system's region settings, so the language's own conventions decide the
 * clock, the date order and the first day of the week.
 */
const formatter = makeDateTimeFormat(DEFAULT_DATE_TIME);

export function fmt(): DateTimeFormat {
  return formatter;
}
