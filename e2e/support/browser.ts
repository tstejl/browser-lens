import { chromium, type BrowserContext, type Worker } from "@playwright/test";
import type { SyntheticPage } from "./synthetic-history";

export interface Extension {
  readonly context: BrowserContext;
  readonly worker: Worker;
  /** The extension's id: its pages are at chrome-extension://<id>/. */
  readonly id: string;
}

export interface LaunchOptions {
  /** Profile folder. Reused between launches, so history and the Ledger persist. */
  readonly profile: string;
  /** The unpacked extension, from buildExtension(). */
  readonly extension: string;
  readonly colorScheme?: "light" | "dark";
  readonly headless?: boolean;
  /** Send every host to this local port, so synthetic addresses load from the fixture server. */
  readonly hostsToPort?: number;
  readonly viewport?: { readonly width: number; readonly height: number };
}

/**
 * Launches Chrome with the extension in a persistent profile. Uses CHROME_PATH when set,
 * otherwise Playwright's Chromium ("chromium" is the new headless, which can load extensions).
 */
export async function launchExtension(options: LaunchOptions): Promise<Extension> {
  const executablePath = process.env["CHROME_PATH"];
  const args = [
    `--disable-extensions-except=${options.extension}`,
    `--load-extension=${options.extension}`,
    "--no-proxy-server"
  ];
  if (options.hostsToPort !== undefined) {
    args.push(
      `--host-resolver-rules=MAP * 127.0.0.1:${String(options.hostsToPort)}, EXCLUDE localhost`,
      // Keep http fixture addresses as they are: no upgrade attempt, no extra history entry.
      "--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable"
    );
  }
  const context = await chromium.launchPersistentContext(options.profile, {
    headless: options.headless ?? true,
    ...(executablePath === undefined ? { channel: "chromium" } : { executablePath }),
    colorScheme: options.colorScheme ?? "light",
    viewport: options.viewport ?? { width: 1280, height: 900 },
    args
  });
  context.setDefaultTimeout(15_000);
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
  // Let a freshly installed service worker finish registering its listeners.
  await Bun.sleep(1000);
  return { context, worker, id: new URL(worker.url()).host };
}

/**
 * A local server for redirect chains on any host (with hostsToPort pointing at it): each hop
 * answers with a redirect to the next one, server-side (302) or client-side (meta refresh),
 * and the final page with its title. Anything else is a page titled after its address.
 */
export function fixtureServer(
  chains: readonly {
    readonly hops: readonly string[];
    readonly page: SyntheticPage;
    readonly redirect?: "server" | "client";
  }[]
): ReturnType<typeof Bun.serve> {
  const routes = new Map<string, () => Response>();
  for (const chain of chains) {
    const steps = [...chain.hops, chain.page.url];
    chain.hops.forEach((hop, index) => {
      const target = steps[index + 1] ?? chain.page.url;
      routes.set(key(new URL(hop)), () =>
        chain.redirect === "client"
          ? html(`<meta http-equiv="refresh" content="0;url=${target}">`)
          : new Response(null, { status: 302, headers: { location: target } })
      );
    });
    routes.set(key(new URL(chain.page.url)), () =>
      html(`<title>${chain.page.title}</title><p>${chain.page.title}</p>`)
    );
  }
  return Bun.serve({
    port: 0,
    fetch(request) {
      const url = new URL(request.url);
      // The Host header keeps the synthetic host; the port is the fixture server's.
      const host = request.headers.get("host")?.replace(/:\d+$/, "") ?? url.hostname;
      const route = routes.get(`${host}${url.pathname}${url.search}`);
      if (route === undefined) return html(`<title>${host}${url.pathname}</title>`);
      return route();
    }
  });
}

const key = (url: URL): string => `${url.host}${url.pathname}${url.search}`;

const html = (body: string): Response =>
  new Response(`<!doctype html><meta charset="utf-8">${body}`, {
    headers: { "content-type": "text/html; charset=utf-8" }
  });
