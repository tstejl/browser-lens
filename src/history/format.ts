import { createSignal } from "solid-js";
import { DEFAULT_DATE_TIME, makeDateTimeFormat, type DateTimeFormat } from "../datetime";

/**
 * The page's date and time formatter. The app replaces it when the Date and time settings
 * load or change, and every view reads it through `fmt()`, so they all update together.
 */
const [fmt, setFmt] = createSignal<DateTimeFormat>(makeDateTimeFormat(DEFAULT_DATE_TIME));

export { fmt, setFmt };
