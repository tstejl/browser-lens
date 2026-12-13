import type { JSX } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import { cascadeLookups } from "../cascade/lookups";
import { deleteFromHistory } from "../deletion/delete-from-history";
import type { KeepRule } from "../keep-list";
import type { LedgerDb } from "../ledger/ledger-db";
import { loadSettings } from "../settings";
import { describePreview, previewDeletion, type DeletionPreview } from "./deletion";
import type { DomainSummary } from "./domains";
import type { BrowsingSession } from "./sessions";

/*
 * Domains and Sessions as they were before the redesign, inside the new shell. They move to the
 * shared selection bar in a later change; until then each deletes through its own preview.
 */

function usePreviewDelete(db: LedgerDb, rules: () => readonly KeepRule[]) {
  const [preview, setPreview] = createSignal<DeletionPreview | null>(null);
  const [busy, setBusy] = createSignal(false);
  const ask = async (urls: readonly string[]): Promise<void> => {
    if (urls.length === 0) return;
    setBusy(true);
    try {
      const settings = await loadSettings();
      setPreview(await previewDeletion(urls, cascadeLookups(db, rules()), settings.cascadeEnabled));
    } finally {
      setBusy(false);
    }
  };
  const confirm = async (): Promise<void> => {
    const current = preview();
    if (current === null) return;
    setBusy(true);
    try {
      await deleteFromHistory(current.pages, "user-selected", cascadeLookups(db, rules()));
      setPreview(null);
    } finally {
      setBusy(false);
    }
  };
  const Panel = (): JSX.Element => (
    <Show when={preview()}>
      {(current) => (
        <section class="preview" id="preview">
          <p>
            <strong>{describePreview(current())}</strong>
          </p>
          <Show when={current().hops.length > 0}>
            <ul>
              <For each={current().hops}>{(url) => <li>{url}</li>}</For>
            </ul>
          </Show>
          <button
            type="button"
            class="danger"
            id="confirm-delete"
            disabled={busy()}
            onClick={() => void confirm()}
          >
            Delete
          </button>{" "}
          <button type="button" onClick={() => setPreview(null)}>
            Cancel
          </button>
        </section>
      )}
    </Show>
  );
  return { ask, Panel };
}

export function SessionsView(props: {
  db: LedgerDb;
  rules: readonly KeepRule[];
  sessions: readonly { session: BrowsingSession; label: string; hiddenHops: number }[];
}): JSX.Element {
  const remove = usePreviewDelete(props.db, () => props.rules);
  return (
    <div class="legacy">
      <h1>Sessions</h1>
      <p class="muted">Pages of one site visited within 30 minutes of each other form a session.</p>
      <remove.Panel />
      <table class="domains" id="sessions">
        <thead>
          <tr>
            <th>Session</th>
            <th>Pages</th>
            <th>Hidden hops</th>
            <th>When</th>
            <th />
          </tr>
        </thead>
        <tbody>
          <For each={props.sessions}>
            {(item) => (
              <tr>
                <td class="host">{item.label}</td>
                <td>{item.session.entries.length}</td>
                <td>{item.hiddenHops}</td>
                <td class="muted">
                  {new Date(item.session.start).toLocaleString()} to{" "}
                  {new Date(item.session.end).toLocaleTimeString()}
                </td>
                <td>
                  <button
                    type="button"
                    class="delete-session"
                    onClick={() => void remove.ask(item.session.entries.map((e) => e.url))}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </div>
  );
}

export function DomainsView(props: {
  db: LedgerDb;
  rules: readonly KeepRule[];
  domains: readonly DomainSummary[];
  urlsOf: (host: string) => string[];
  onShow: (host: string) => void;
}): JSX.Element {
  const remove = usePreviewDelete(props.db, () => props.rules);
  return (
    <div class="legacy">
      <h1>Domains</h1>
      <remove.Panel />
      <table class="domains" id="domains">
        <thead>
          <tr>
            <th>Domain</th>
            <th>Pages</th>
            <th>Hidden hops</th>
            <th>Last visit</th>
            <th />
          </tr>
        </thead>
        <tbody>
          <For each={props.domains}>
            {(domain) => (
              <tr>
                <td class="host">{domain.host}</td>
                <td>{domain.pages}</td>
                <td>{domain.hiddenHops}</td>
                <td class="muted">{new Date(domain.lastVisit).toLocaleString()}</td>
                <td>
                  <button
                    type="button"
                    class="show-domain"
                    onClick={() => props.onShow(domain.host)}
                  >
                    Show
                  </button>{" "}
                  <button
                    type="button"
                    class="delete-domain"
                    onClick={() => void remove.ask(props.urlsOf(domain.host))}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </div>
  );
}
