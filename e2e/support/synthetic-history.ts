/**
 * Synthetic browsing history for visual checks and regression tests.
 *
 * Deterministic: the same options always give the same history, so screenshots and assertions
 * are stable. Every host is under `.test` or `.example`, so nothing points at a real site.
 * The values follow `.claude/skills/break-ui/CATALOG.md`: tracker parameters, long sign-in
 * hops, chains of many redirects, embedded pages, RTL, CJK and emoji titles, missing titles,
 * an empty day, a day with one page, visits either side of midnight and a reload burst.
 */

/** How the user reached the page, as Chromium's core page transition. */
export type CoreTransition = "link" | "typed" | "auto_bookmark" | "form_submit" | "reload";

export interface SyntheticPage {
  readonly url: string;
  readonly title: string;
}

/** One navigation: optional redirect hops, the page it ended on, and pages embedded in it. */
export interface SyntheticNavigation {
  /** Milliseconds since the epoch, when the final page was reached. */
  readonly time: number;
  readonly transition: CoreTransition;
  /** Redirect hops before the page, first one first. Hidden in Chromium's history list. */
  readonly hops: readonly string[];
  readonly redirect: "server" | "client";
  readonly page: SyntheticPage;
  /** Frames inside the page (ads, embeds, sign-in widgets). Hidden in the history list. */
  readonly embedded: readonly SyntheticPage[];
}

export interface SyntheticHistoryOptions {
  /** The newest visit is shortly before this time. */
  readonly now: number;
  /** Days of history, today included. Chromium expires visits after 90 days. */
  readonly days?: number;
  /** Ordinary navigations on a normal day. */
  readonly perDay?: number;
  readonly seed?: number;
}

const SIGN_IN_HOP =
  "https://accounts.example.test/o/oauth2/v2/auth?client_id=123456789012-abcdefghijklmnop.apps.example.test&redirect_uri=https%3A%2F%2Fapp.example.test%2Fcallback&response_type=code&scope=openid%20email%20profile&state=eyJhbGciOiJIUzI1NiJ9.eyJyZXR1cm4iOiIvIn0";

/** Pages people visit every day, picked at random for ordinary navigations. */
const PAGES: readonly SyntheticPage[] = [
  { url: "https://docs.example.com/guide/getting-started", title: "Getting started | Docs" },
  { url: "https://docs.example.com/api/history#search", title: "history.search() | API reference" },
  { url: "https://code.example.com/tstejl/browser-lens/pulls", title: "Pull requests" },
  {
    url: "https://code.example.com/tstejl/browser-lens/issues/42",
    title: "Select menu should open upward near the bottom of the page · Issue #42"
  },
  { url: "https://mail.example.test/inbox", title: "Inbox (1,284)" },
  { url: "https://calendar.example.test/week", title: "Calendar - Week of 7 December" },
  { url: "https://news.example.org/world", title: "World news" },
  {
    url: "https://news.example.org/2026/12/09/long-read",
    title:
      "Wie Sie Ihre Benachrichtigungseinstellungen für Datenschutz und Sicherheit ändern können – Hilfe-Center"
  },
  { url: "https://wiki.example.org/wiki/Redirect_chain", title: "Redirect chain - Wiki" },
  { url: "https://jp.example.test/news/live", title: "🔴 LIVE: 速報ニュース 24時間" },
  { url: "https://cn.example.test/article/2026", title: "浏览器历史记录管理：隐藏的跳转链接" },
  { url: "https://kr.example.test/blog/post/7", title: "브라우저 기록을 깔끔하게 유지하는 방법" },
  { url: "https://ar.example.test/help/privacy", title: "كيفية تغيير إعدادات الخصوصية" },
  { url: "https://he.example.test/articles/history", title: "איך לנקות את היסטוריית הדפדפן" },
  { url: "https://video.example.test/watch?v=dQw4w9WgXcQ", title: "Conference talk: Manifest V3" },
  { url: "https://shop.example.test/dp/B0C123ABCD", title: "USB-C cable, 2 m" },
  { url: "https://forum.example.org/t/autocomplete-junk/9001", title: "Autocomplete junk?" },
  { url: "https://xn--mnchen-3ya.example/", title: "München" },
  { url: "https://plain.example.test/", title: "https://plain.example.test/" },
  { url: "https://untitled.example.test/download?id=77", title: "" },
  { url: "https://a.test/", title: "A" },
  { url: "file:///C:/Users/a/Downloads/report.pdf", title: "report.pdf" }
];

/** Pages whose address carries tracking parameters. */
const TRACKED: readonly SyntheticPage[] = [
  {
    url: "https://news.example.org/2026/12/10/story?utm_source=newsletter&utm_medium=email&utm_campaign=2026_q4&fbclid=IwAR0abc&gclid=Cj0KCQ",
    title: "Story from the newsletter"
  },
  {
    url: "https://shop.example.test/dp/B0C123ABCD?pf_rd_p=abc&pd_rd_r=def&ref_=sr_1_1",
    title: "USB-C cable, 2 m"
  },
  { url: "https://video.example.test/watch?v=dQw4w9WgXcQ&si=AbCdEf", title: "Shared video" },
  { url: "https://blog.example.org/post?mc_cid=abc&mc_eid=def", title: "Weekly digest" }
];

/** Redirect chains as they happen: sign-in, shorteners, mail click trackers, ad clicks. */
const CHAINS: readonly { hops: readonly string[]; page: SyntheticPage }[] = [
  {
    hops: [
      "https://app.example.test/login",
      SIGN_IN_HOP,
      "https://app.example.test/callback?code=4%2F0AfJohXn&state=eyJhbGciOiJIUzI1NiJ9"
    ],
    page: { url: "https://app.example.test/dashboard", title: "Dashboard" }
  },
  {
    hops: ["https://short.test/x7Kq", "https://short.test/r/x7Kq?utm_source=chat"],
    page: { url: "https://docs.example.com/guide/redirects", title: "Redirects | Docs" }
  },
  {
    hops: [
      "https://click.mail.example.test/ls/click?upn=u001.abc123-2Bdef456&utm_medium=email",
      "https://news.example.org/r?url=%2F2026%2F12%2F11%2Fdigest"
    ],
    page: { url: "https://news.example.org/2026/12/11/digest", title: "Your daily digest" }
  },
  {
    hops: [
      "https://ads.example.test/aclk?sa=L&ai=DChcSEwi&gclid=Cj0KCQiA&adurl=",
      "https://track.example.test/c?cid=99&msclkid=abc"
    ],
    page: { url: "https://shop.example.test/sale", title: "Winter sale" }
  }
];

/** Frames embedded in pages: ads, comment widgets, sign-in iframes. */
const EMBEDS: readonly SyntheticPage[] = [
  { url: "https://ads.example.test/frame?slot=top", title: "" },
  { url: "https://comments.example.test/embed?thread=9001", title: "Comments" },
  { url: "https://accounts.example.test/iframe/check-session", title: "" }
];

/** A chain of `count` hops, for "one page reached through 12 redirects". */
function longChain(count: number): readonly string[] {
  return Array.from(
    { length: count },
    (_, index) => `https://hop${String(index + 1)}.redirect.test/next?step=${String(index + 1)}`
  );
}

/** mulberry32: a small seeded PRNG, so the history is the same on every run. */
function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d_2b_79_f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function pick<T>(items: readonly T[], next: () => number): T {
  const item = items[Math.floor(next() * items.length)];
  if (item === undefined) throw new Error("pick from an empty list");
  return item;
}

/** Local midnight `daysAgo` days before `now`. */
function startOfDay(now: number, daysAgo: number): number {
  const date = new Date(now);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - daysAgo);
  return date.getTime();
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

function navigation(
  time: number,
  page: SyntheticPage,
  extra: Partial<Omit<SyntheticNavigation, "time" | "page">> = {}
): SyntheticNavigation {
  return {
    time,
    transition: extra.transition ?? "link",
    hops: extra.hops ?? [],
    redirect: extra.redirect ?? "server",
    page,
    embedded: extra.embedded ?? []
  };
}

/** The navigations, oldest first. */
export function syntheticHistory(options: SyntheticHistoryOptions): SyntheticNavigation[] {
  const { now, days = 21, perDay = 40, seed = 1 } = options;
  const next = random(seed);
  const result: SyntheticNavigation[] = [];

  for (let daysAgo = days - 1; daysAgo >= 0; daysAgo -= 1) {
    const midnight = startOfDay(now, daysAgo);
    // Today only reaches up to an hour before now, so nothing lands in the future.
    const latest = daysAgo === 0 ? Math.max(now - HOUR, midnight) : midnight + 24 * HOUR - 1;
    const within = (offset: number): number => Math.min(midnight + offset, latest);
    if (daysAgo === 3) continue; // An empty day between two busy ones.
    if (daysAgo === 5) {
      result.push(navigation(within(12 * HOUR), pick(PAGES, next)));
      continue;
    }
    for (let index = 0; index < perDay; index += 1) {
      // Mostly working hours, some evening, a few at night.
      const hour = next() < 0.85 ? 8 + next() * 10 : 18 + next() * 6;
      const time = within(Math.floor(hour * HOUR));
      const roll = next();
      if (roll < 0.12) {
        const chain = pick(CHAINS, next);
        result.push(navigation(time, chain.page, { hops: chain.hops }));
      } else if (roll < 0.22) {
        result.push(navigation(time, pick(TRACKED, next)));
      } else if (roll < 0.3) {
        result.push(navigation(time, pick(PAGES, next), { embedded: [pick(EMBEDS, next)] }));
      } else {
        result.push(
          navigation(time, pick(PAGES, next), { transition: next() < 0.2 ? "typed" : "link" })
        );
      }
    }
  }

  // Specific cases on the newest days, where they are on screen first.
  const yesterday = startOfDay(now, 1);
  result.push(
    navigation(yesterday + 24 * HOUR - MINUTE, {
      url: "https://late.example.test/",
      title: "Late"
    }),
    navigation(yesterday + 24 * HOUR + MINUTE, {
      url: "https://early.example.test/",
      title: "Early"
    })
  );
  if (days > 2) {
    // A reload loop: 400 visits to one page inside an hour, two days ago.
    const loop = startOfDay(now, 2) + 14 * HOUR;
    for (let index = 0; index < 400; index += 1) {
      result.push(
        navigation(
          loop + index * 9000,
          { url: "https://status.example.test/build/1234", title: "Build #1234 running" },
          { transition: "reload" }
        )
      );
    }
  }
  const recent = Math.max(now - 2 * HOUR, startOfDay(now, 0));
  result.push(
    navigation(
      recent,
      { url: "https://deep.redirect.test/landing", title: "Twelve redirects later" },
      { hops: longChain(12) }
    ),
    navigation(
      recent + MINUTE,
      { url: "https://one.redirect.test/landing", title: "One redirect later" },
      { hops: ["https://one.redirect.test/go"], redirect: "client" }
    ),
    navigation(recent + 2 * MINUTE, pick(TRACKED, next), { transition: "auto_bookmark" })
  );

  return result.toSorted((a, b) => a.time - b.time);
}

const http = (url: string): string => url.replace(/^https:/, "http:");

/**
 * Redirect chains for the fixture server to serve while a browser visits them, so the
 * extension's Ledger observes them as it does in real browsing. Plain http, because the
 * fixture server has no certificate; the browser maps every host to it.
 */
export function liveChains(): {
  hops: string[];
  page: SyntheticPage;
  redirect: "server" | "client";
}[] {
  return [
    ...CHAINS.map(({ hops, page }) => ({ hops, page, redirect: "server" as const })),
    {
      hops: longChain(12),
      page: { url: "https://deep.redirect.test/landing", title: "Twelve redirects later" },
      redirect: "server" as const
    },
    {
      hops: ["https://one.redirect.test/go"],
      page: { url: "https://one.redirect.test/landing", title: "One redirect later" },
      redirect: "client" as const
    }
  ].map(({ hops, page, redirect }) => ({
    hops: hops.map(http),
    page: { url: http(page.url), title: page.title },
    redirect
  }));
}
