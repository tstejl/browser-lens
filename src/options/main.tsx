import { render } from "@solidjs/web";
import { App } from "./app";

const root = document.querySelector("#root");
if (root === null) throw new Error("Missing #root");
render(() => <App />, root);
