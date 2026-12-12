import { createMemo, createResource, createSignal, For, Show } from "solid-js";
import { parseKeepList } from "../keep-list";
import { openLedger, type CascadeLogEntry } from "../ledger/ledger-db";
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from "../settings";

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

export function App() {
  const [cascadeEnabled, setCascadeEnabled] = createSignal(DEFAULT_SETTINGS.cascadeEnabled);
  const [keepList, setKeepList] = createSignal(DEFAULT_SETTINGS.keepList);
  const [status, setStatus] = createSignal("");
  const [loaded] = createResource(async () => {
    const settings = await loadSettings();
    setCascadeEnabled(settings.cascadeEnabled);
    setKeepList(settings.keepList);
    return true;
  });
  const [log] = createResource(recentLog);
  const parsed = createMemo(() => parseKeepList(keepList()));

  const save = async (): Promise<void> => {
    await saveSettings({ cascadeEnabled: cascadeEnabled(), keepList: keepList() });
    setStatus(`Saved at ${new Date().toLocaleTimeString()}`);
  };

  return (
    <main>
      <h1>Browser Lens settings</h1>
      <Show when={loaded()} fallback={<p>Loading…</p>}>
        <label>
          <input
            type="checkbox"
            id="cascade-enabled"
            checked={cascadeEnabled()}
            onChange={(event) => setCascadeEnabled(event.currentTarget.checked)}
          />{" "}
          Remove hidden redirect hops when their page is deleted from history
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
        <div class="actions">
          <button
            type="button"
            id="save"
            disabled={parsed().errors.length > 0}
            onClick={() => void save()}
          >
            Save
          </button>
          <span id="status" class="hint">
            {status()} {parsed().rules.length} rule(s)
          </span>
        </div>
      </Show>

      <h2>Recent cleanups</h2>
      <Show when={(log() ?? []).length > 0} fallback={<p class="hint">Nothing removed yet.</p>}>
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
            <For each={log()}>
              {(entry) => (
                <tr>
                  <td>{new Date(entry.at).toLocaleString()}</td>
                  <td class="url">{entry.removedUrls.join("\n")}</td>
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
    </main>
  );
}
