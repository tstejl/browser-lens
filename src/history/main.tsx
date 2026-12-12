import { render } from "@solidjs/web";
import { HistoryApp } from "./app";

const root = document.querySelector("#root");
if (root === null) throw new Error("Missing #root");
render(() => <HistoryApp />, root);
