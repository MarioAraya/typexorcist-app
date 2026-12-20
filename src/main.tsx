import { render } from "preact";
import { App } from "./app";
import "./styles/theme.css";
import "./styles/app.css";
import { applyTheme, loadSettings, onSettingsChange } from "./lib/settings";

applyTheme(loadSettings().theme);
onSettingsChange((s) => applyTheme(s.theme));

const root = document.getElementById("app");
if (!root) throw new Error("#app root element not found");

render(<App />, root);
