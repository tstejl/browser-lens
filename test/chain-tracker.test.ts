import { describe, expect, test } from "bun:test";
import {
  EMPTY_TAB_STATE,
  step,
  type NavigationEvent,
  type TabState
} from "../src/ledger/chain-tracker";

const TAB = 7;

function run(events: readonly NavigationEvent[], initial: TabState = EMPTY_TAB_STATE) {
  let state = initial;
  const completed = [];
  for (const event of events) {
    const result = step(TAB, state, event);
    state = result.state;
    if (result.completed !== null) completed.push(result.completed);
  }
  return { state, completed };
}

describe("step", () => {
  test("records server redirect hops and links them to the final page", () => {
    const { completed, state } = run([
      { type: "before-navigate", url: "http://github.com/", at: 1 },
      { type: "server-redirect", url: "http://github.com/", method: "GET", at: 2 },
      { type: "committed", url: "https://github.com/", clientRedirect: false, at: 3 }
    ]);
    expect(completed).toEqual([
      {
        tabId: TAB,
        startedAt: 1,
        startUrl: "http://github.com/",
        hops: [{ url: "http://github.com/", kind: "server", at: 2 }],
        finalUrl: "https://github.com/",
        committedAt: 3
      }
    ]);
    expect(state).toEqual({ chain: null, lastCommittedUrl: "https://github.com/" });
  });

  test("skips non-GET hops, which never reach history", () => {
    const { completed } = run([
      { type: "before-navigate", url: "https://github.com/session", at: 1 },
      { type: "server-redirect", url: "https://github.com/session", method: "POST", at: 2 },
      { type: "committed", url: "https://github.com/two-factor", clientRedirect: false, at: 3 }
    ]);
    expect(completed).toEqual([]);
  });

  test("treats the previous page as a client hop on a client redirect", () => {
    const { completed } = run([
      { type: "before-navigate", url: "https://a.test/c", at: 1 },
      { type: "committed", url: "https://a.test/c", clientRedirect: false, at: 2 },
      { type: "before-navigate", url: "https://a.test/final", at: 3 },
      { type: "committed", url: "https://a.test/final", clientRedirect: true, at: 4 }
    ]);
    expect(completed).toHaveLength(1);
    expect(completed[0]?.hops).toEqual([{ url: "https://a.test/c", kind: "client", at: 4 }]);
    expect(completed[0]?.finalUrl).toBe("https://a.test/final");
  });

  test("emits nothing for a plain navigation", () => {
    const { completed } = run([
      { type: "before-navigate", url: "https://a.test/", at: 1 },
      { type: "committed", url: "https://a.test/", clientRedirect: false, at: 2 }
    ]);
    expect(completed).toEqual([]);
  });

  test("never lists the final page as its own hop", () => {
    const { completed } = run([
      { type: "before-navigate", url: "https://a.test/x", at: 1 },
      { type: "server-redirect", url: "https://a.test/x", method: "GET", at: 2 },
      { type: "committed", url: "https://a.test/x", clientRedirect: false, at: 3 }
    ]);
    expect(completed).toEqual([]);
  });

  test("still captures redirects when the start event was missed", () => {
    const { completed } = run([
      { type: "server-redirect", url: "https://a.test/r", method: "GET", at: 2 },
      { type: "committed", url: "https://a.test/final", clientRedirect: false, at: 3 }
    ]);
    expect(completed[0]?.hops.map((hop) => hop.url)).toEqual(["https://a.test/r"]);
  });
});
