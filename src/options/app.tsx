import { createMemo, createSignal, For, Loading, Show } from "solid-js";
import { parseKeepList } from "../keep-list";
import { openLedger, type CascadeLogEntry } from "../ledger/ledger-db";
import { parseRetention } from "../retention/policy";
import { loadSettings, saveSettings, type Settings } from "../settings";

const LOG_LIMIT = 20;

async function recentLog(): Promise<CascadeLogEntry[]> {
  const db = openLedger();
  try {
    const total = await db.log.count();
    const latest = await db.log
      .orderBy("at")
      .offset(Math.max(0, total - LOG_LIMIT))
      .toArray();
    return latest.toReversed();
  } finally {
    db.close();
  }
}

function SettingsForm(props: { initial: Settings }) {
  // Draft state seeded from the stored settings; written back only on Save.
  const [cascadeEnabled, setCascadeEnabled] = createSignal(() => props.initial.cascadeEnabled);
  const [askBeforeDeleting, setAskBeforeDeleting] = createSignal(
    () => props.initial.askBeforeDeleting
  );
  const [keepList, setKeepList] = createSignal(() => props.initial.keepList);
  const [retentionEnabled, setRetentionEnabled] = createSignal(
    () => props.initial.retentionEnabled
  );
  const [retentionRules, setRetentionRules] = createSignal(() => props.initial.retentionRules);
  const [status, setStatus] = createSignal("");
  const parsed = createMemo(() => parseKeepList(keepList()));
  const retention = createMemo(() => parseRetention(retentionRules()));
  const hasErrors = (): boolean => parsed().errors.length > 0 || retention().errors.length > 0;

  const save = async (): Promise<void> => {
    await saveSettings({
      cascadeEnabled: cascadeEnabled(),
      askBeforeDeleting: askBeforeDeleting(),
      keepList: keepList(),
      retentionEnabled: retentionEnabled(),
      retentionRules: retentionRules()
    });
    setStatus(`Saved at ${new Date().toLocaleTimeString()}`);
  };

  const runNow = async (): Promise<void> => {
    await save();
    setStatus("Running cleanup…");
    const answer: unknown = await chrome.runtime.sendMessage("run-retention");
    setStatus(answer === "done" ? "Cleanup finished. Reload to see the log." : "Cleanup failed.");
  };

  return (
    <>
      <label>
        <input
          type="checkbox"
          id="cascade-enabled"
          checked={cascadeEnabled()}
          onChange={(event) => setCascadeEnabled(event.currentTarget.checked)}
        />{" "}
        Remove hidden redirect hops when their page is deleted from history
      </label>
      <label>
        <input
          type="checkbox"
          id="ask-before-deleting"
          checked={askBeforeDeleting()}
          onChange={(event) => setAskBeforeDeleting(event.currentTarget.checked)}
        />{" "}
        Ask before deleting two or more entries
      </label>

      <h2>Keep list</h2>
      <p class="hint">
        Hops matching these rules are never removed. One rule per line: <code>example.com</code>{" "}
        (domain and subdomains), <code>https://a.com/path</code> (URL prefix),{" "}
        <code>re:^https://…</code> (regex). Lines starting with <code>#</code> are comments.
      </p>
      <textarea
        id="keep-list"
        spellcheck={false}
        value={keepList()}
        onInput={(event) => setKeepList(event.currentTarget.value)}
      />
      <Show when={parsed().errors.length > 0}>
        <ul class="errors">
          <For each={parsed().errors}>
            {(error) => (
              <li>
                Line {error.line}: {error.message}
              </li>
            )}
          </For>
        </ul>
      </Show>
      <h2>Retention</h2>
      <label>
        <input
          type="checkbox"
          id="retention-enabled"
          checked={retentionEnabled()}
          onChange={(event) => setRetentionEnabled(event.currentTarget.checked)}
        />{" "}
        Delete hidden redirect hops automatically after a while
      </label>
      <p class="hint">
        One rule per line: <code>* 7d</code> (every hop after 7 days) or{" "}
        <code>accounts.google.com 1h</code> (that domain and its subdomains after 1 hour). Units are{" "}
        <code>m</code>, <code>h</code> and <code>d</code>; the most specific domain wins. A hop is
        only deleted if every visit to it is older than its rule, it isn't on the keep list, and it
        has no visits the history page shows. Runs every 15 minutes, only for hops recorded since
        install.
      </p>
      <textarea
        id="retention-rules"
        spellcheck={false}
        placeholder={"* 7d\naccounts.google.com 1h"}
        value={retentionRules()}
        onInput={(event) => setRetentionRules(event.currentTarget.value)}
      />
      <Show when={retention().errors.length > 0}>
        <ul class="errors" id="retention-errors">
          <For each={retention().errors}>
            {(error) => (
              <li>
                Line {error.line}: {error.message}
              </li>
            )}
          </For>
        </ul>
      </Show>

      <div class="actions">
        <button type="button" id="save" disabled={hasErrors()} onClick={() => void save()}>
          Save
        </button>
        <button
          type="button"
          id="run-retention"
          disabled={hasErrors() || !retentionEnabled()}
          onClick={() => void runNow()}
        >
          Save and run retention now
        </button>
        <span id="status" class="hint">
          {status()} {parsed().rules.length} rule(s)
        </span>
      </div>
    </>
  );
}

function CleanupLog(props: { entries: readonly CascadeLogEntry[] }) {
  return (
    <Show when={props.entries.length > 0} fallback={<p class="hint">Nothing removed yet.</p>}>
      <table>
        <thead>
          <tr>
            <th>When</th>
            <th>Page deleted</th>
            <th>Hops removed</th>
            <th>Hops kept</th>
          </tr>
        </thead>
        <tbody>
          <For each={props.entries}>
            {(entry) => (
              <tr>
                <td>{new Date(entry.at).toLocaleString()}</td>
                <td class="url">
                  {entry.trigger === "retention" ? "(retention)" : entry.removedUrls.join("\n")}
                </td>
                <td class="url">{entry.deletedHops.join("\n")}</td>
                <td class="url">
                  {entry.skipped.map((item) => `${item.url} (${item.reason})`).join("\n")}
                </td>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </Show>
  );
}

export function App() {
  const settings = createMemo(() => loadSettings());
  const log = createMemo(() => recentLog());

  return (
    <main>
      <h1>Browser Lens settings</h1>
      <Loading fallback={<p>Loading…</p>}>
        <SettingsForm initial={settings()} />
      </Loading>

      <h2>Recent cleanups</h2>
      <Loading fallback={<p class="hint">Loading…</p>}>
        <CleanupLog entries={log()} />
      </Loading>
    </main>
  );
}
