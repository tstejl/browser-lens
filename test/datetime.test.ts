import { describe, expect, test } from "bun:test";
import { DATE_PATTERNS, DEFAULT_DATE_TIME, makeDateTimeFormat, numericDate } from "../src/datetime";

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
    const fmt = makeDateTimeFormat({ time: "24", date: "y-m-d", weekStart: "sunday" }, "en-US");
    expect(n(fmt.time(at))).toBe("22:07");
    expect(n(fmt.when(at))).toBe("2026-12-13, 22:07");
    expect(fmt.date(at)).toBe("2026-12-13");
    expect(fmt.day(day)).toBe("Sunday, 2026-12-13");
    expect(fmt.weekStart).toBe(0);

    const dmy = makeDateTimeFormat({ time: "12", date: "d/m/y", weekStart: "monday" }, "en-GB");
    expect(n(dmy.when(at))).toBe("13/12/2026, 10:07 pm");
    expect(dmy.weekStart).toBe(1);
    const sat = makeDateTimeFormat(
      { time: "system", date: "d.m.y", weekStart: "saturday" },
      "de-DE"
    );
    expect(sat.day(day)).toBe("Sonntag, 13.12.2026");
    expect(sat.twelveHour).toBe(false);
    expect(sat.weekStart).toBe(6);
  });

  test("every numeric pattern puts the parts in its order", () => {
    const date = new Date(2026, 2, 4);
    expect(DATE_PATTERNS.filter((p) => p !== "system").map((p) => numericDate(date, p))).toEqual([
      "2026-03-04",
      "2026/03/04",
      "04/03/2026",
      "03/04/2026",
      "04.03.2026"
    ]);
  });

  test("a region whose week starts on Saturday", () => {
    expect(makeDateTimeFormat(DEFAULT_DATE_TIME, "ar-EG").weekStart).toBe(6);
  });

  test("hour labels in both clocks", () => {
    const h24 = makeDateTimeFormat({ ...DEFAULT_DATE_TIME, time: "24" }, "en-US");
    expect([h24.hour(0), h24.hour(21), h24.hourShort(9)]).toEqual(["00:00", "21:00", "09"]);
    const h12 = makeDateTimeFormat({ ...DEFAULT_DATE_TIME, time: "12" }, "en-GB");
    expect([h12.hour(0), h12.hour(12), h12.hour(21)].map(n)).toEqual(["12 am", "12 pm", "9 pm"]);
    expect([h12.hourShort(0), h12.hourShort(15)]).toEqual(["12a", "3p"]);
  });

  test("Japanese and Chinese set the parts side by side, without commas", () => {
    const ja = makeDateTimeFormat({ ...DEFAULT_DATE_TIME, time: "24" }, "ja");
    expect(ja.when(at)).toBe("12月13日 22:07");
    expect(ja.whenWithDay(at)).toBe("12月13日(日) 22:07");
    expect(ja.day(day)).toBe("12月13日日曜日");
    expect(ja.weekday(day)).toBe("日");
    const numeric = { time: "24", date: "y-m-d", weekStart: "system" } as const;
    expect(makeDateTimeFormat(numeric, "ja").whenWithDay(at)).toBe("2026-12-13(日) 22:07");
    const zh = makeDateTimeFormat(numeric, "zh-CN");
    expect(zh.whenWithDay(at)).toBe("2026-12-13 周日 22:07");
    expect(zh.day(day)).toBe("2026-12-13 星期日");
  });

  test("12-hour labels use the language's own words and order", () => {
    const twelve = { ...DEFAULT_DATE_TIME, time: "12" } as const;
    const ja = makeDateTimeFormat(twelve, "ja");
    expect([ja.hour(0), ja.hour(21)]).toEqual(["午前0時", "午後9時"]);
    // The chart's labels count to 23: there is no room for 午後 under a bar.
    expect(ja.hourShort(21)).toBe("21");
    expect(makeDateTimeFormat(twelve, "zh-TW").hour(21)).toBe("下午9時");
    expect(n(makeDateTimeFormat(twelve, "es").hour(21))).toBe("9 p. m.");
  });

  test("the clock and the week start follow the browser, not the UI language", () => {
    const fmt = makeDateTimeFormat(DEFAULT_DATE_TIME, "ja", "en-GB");
    expect(fmt.date(at)).toBe("12月13日");
    expect(fmt.twelveHour).toBe(false);
    expect(fmt.weekStart).toBe(1);
    expect(makeDateTimeFormat(DEFAULT_DATE_TIME, "es", "en-US").twelveHour).toBe(true);
  });
});
