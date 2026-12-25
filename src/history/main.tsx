import { render } from "@solidjs/web";
import { showLanguage } from "../i18n";
import { loadSettings } from "../settings";
import { HistoryApp } from "./app";

const root = document.querySelector("#root");
if (root === null) throw new Error("Missing #root");
// Known before the first render, so the page never flashes in another language.
showLanguage((await loadSettings()).language);
render(() => <HistoryApp />, root);
