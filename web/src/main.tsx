import { createRoot } from "react-dom/client";
import "@fontsource/host-grotesk/latin-400.css";
import "@fontsource/host-grotesk/latin-500.css";
import "@fontsource/atkinson-hyperlegible-mono/latin-400.css";
import "@fontsource/atkinson-hyperlegible-mono/latin-500.css";
import "../../.specs/prototype/tokens.css";
import "../../.specs/prototype/base.css";
import "./styles/controls.css";
import { App } from "./App";
import { initI18n } from "./i18n";
import { initTheme } from "./theme";

const initialMode = initTheme();
await initI18n();
createRoot(document.getElementById("root")!).render(
  <App initialMode={initialMode} />,
);
