import { describe, expect, test } from "bun:test";
import { DEFAULT_DATE_TIME, makeDateTimeFormat } from "../src/datetime";

// 13 December 2026, 22:07 local time, a Sunday.
const at = new Date(2026, 11, 13, 22, 7).getTime();
const day = new Date(2026, 11, 13);
/** ICU versions differ in the space before AM and PM. */
const n = (text: string): string => text.replace(/\s/gu, " ");

describe("makeDateTimeFormat", () => {
  test("system follows the browser's language", () => {
    const us = makeDateTimeFormat(DEFAULT_DATE_TIME, "en-US");
    expect(us.twelveHour).toBe(true);
    expect(n(us.time(at))).toBe("10:07 PM");
    expect(n(us.when(at))).toBe("Dec 13, 10:07 PM");
    expect(us.day(day)).toBe("Sunday, December 13");
    expect(us.weekStart).toBe(0);

    const gb = makeDateTimeFormat(DEFAULT_DATE_TIME, "en-GB");
    expect(gb.twelveHour).toBe(false);
    expect(n(gb.time(at))).toBe("22:07");
    expect(n(gb.whenWithDay(at))).toBe("Sun, 13 Dec, 22:07");
    expect(gb.day(day)).toBe("Sunday 13 December");
    expect(gb.month(day)).toBe("December 2026");
    expect(gb.weekday(day)).toBe("Su");
    expect(gb.weekStart).toBe(1);
  });

  test("explicit choices override the language", () => {
    const fmt = makeDateTimeFormat({ time: "24", date: "iso", weekStart: "sunday" }, "en-US");
    expect(n(fmt.time(at))).toBe("22:07");
    expect(n(fmt.when(at))).toBe("2026-12-13, 22:07");
    expect(fmt.day(day)).toBe("Sunday, 2026-12-13");
    expect(fmt.weekStart).toBe(0);

    const dmy = makeDateTimeFormat({ time: "12", date: "dmy", weekStart: "monday" }, "en-US");
    expect(n(dmy.when(at))).toBe("13 Dec, 10:07 pm");
    expect(dmy.weekStart).toBe(1);
    const mdy = makeDateTimeFormat({ time: "system", date: "mdy", weekStart: "system" }, "de-DE");
    expect(mdy.day(day)).toBe("Sunday, December 13");
    expect(mdy.twelveHour).toBe(false);
  });

  test("hour labels in both clocks", () => {
    const h24 = makeDateTimeFormat({ ...DEFAULT_DATE_TIME, time: "24" }, "en-US");
    expect([h24.hour(0), h24.hour(21), h24.hourShort(9)]).toEqual(["00:00", "21:00", "09"]);
    const h12 = makeDateTimeFormat({ ...DEFAULT_DATE_TIME, time: "12" }, "en-GB");
    expect([h12.hour(0), h12.hour(12), h12.hour(21)]).toEqual(["12 AM", "12 PM", "9 PM"]);
    expect([h12.hourShort(0), h12.hourShort(15)]).toEqual(["12a", "3p"]);
  });
});
