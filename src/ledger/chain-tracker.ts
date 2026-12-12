/**
 * Pure redirect-chain tracking for one tab. The service worker feeds it navigation
 * events and persists the returned state, so it survives service-worker restarts.
 *
 * A chain starts at a main-frame navigation, collects every redirect hop and ends
 * when the final page commits. Only chains with at least one hop are worth keeping.
 */

export type HopKind = "server" | "client";

export interface Hop {
  readonly url: string;
  readonly kind: HopKind;
  readonly at: number;
}

export interface OpenChain {
  readonly startedAt: number;
  readonly startUrl: string;
  readonly hops: readonly Hop[];
}

export interface CompletedChain extends OpenChain {
  readonly tabId: number;
  readonly finalUrl: string;
  readonly committedAt: number;
}

export interface TabState {
  readonly chain: OpenChain | null;
  readonly lastCommittedUrl: string | null;
}

export const EMPTY_TAB_STATE: TabState = { chain: null, lastCommittedUrl: null };

export type NavigationEvent =
  | { readonly type: "before-navigate"; readonly url: string; readonly at: number }
  | {
      readonly type: "server-redirect";
      readonly url: string;
      readonly method: string;
      readonly at: number;
    }
  | {
      readonly type: "committed";
      readonly url: string;
      readonly clientRedirect: boolean;
      readonly at: number;
    };

export interface Step {
  readonly state: TabState;
  readonly completed: CompletedChain | null;
}

function openChain(state: TabState, url: string, at: number): OpenChain {
  return state.chain ?? { startedAt: at, startUrl: url, hops: [] };
}

export function step(tabId: number, state: TabState, event: NavigationEvent): Step {
  switch (event.type) {
    case "before-navigate":
      return {
        state: { ...state, chain: { startedAt: event.at, startUrl: event.url, hops: [] } },
        completed: null
      };

    case "server-redirect": {
      const chain = openChain(state, event.url, event.at);
      // Chromium does not add non-GET requests (e.g. a sign-in form POST) to history,
      // so there is nothing to delete later. Keep the chain open but skip the hop.
      if (event.method !== "GET") {
        return { state: { ...state, chain }, completed: null };
      }
      const hop: Hop = { url: event.url, kind: "server", at: event.at };
      return {
        state: { ...state, chain: { ...chain, hops: [...chain.hops, hop] } },
        completed: null
      };
    }

    case "committed": {
      const chain = openChain(state, event.url, event.at);
      const clientHop: Hop[] =
        event.clientRedirect && state.lastCommittedUrl !== null
          ? [{ url: state.lastCommittedUrl, kind: "client", at: event.at }]
          : [];
      const hops = [...clientHop, ...chain.hops].filter((hop) => hop.url !== event.url);
      const completed: CompletedChain | null =
        hops.length > 0
          ? { ...chain, hops, tabId, finalUrl: event.url, committedAt: event.at }
          : null;
      return { state: { chain: null, lastCommittedUrl: event.url }, completed };
    }
  }
}
