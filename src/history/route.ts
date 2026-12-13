/** Where the history page is: which view, and the History search. Kept in the address's hash. */
const VIEWS = ["history", "domains", "sessions", "hidden", "keep-list", "settings"] as const;
export type View = (typeof VIEWS)[number];

export interface Route {
  readonly view: View;
  /** The History view's search text; "" when not searching. */
  readonly query: string;
}

/** Reads a hash such as "#history?q=site%3Aa.com". Anything unknown is the History view. */
export function parseRoute(hash: string): Route {
  const [name = "", search = ""] = hash.replace(/^#/, "").split("?", 2);
  const view = VIEWS.find((item) => item === name) ?? "history";
  const query = view === "history" ? (new URLSearchParams(search).get("q") ?? "") : "";
  return { view, query };
}

/** The hash for a route: "#domains", or "#history?q=..." when searching. */
export function routeHash(route: Route): string {
  if (route.view !== "history" || route.query === "") return `#${route.view}`;
  return `#history?${new URLSearchParams({ q: route.query }).toString()}`;
}
