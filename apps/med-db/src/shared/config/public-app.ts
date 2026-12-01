const DIR = "app";

const BASE = `/${DIR}`;

const SCRIPT_FILE = "assets/app.js";

const STYLE_FILE = "assets/app.css";

export const PUBLIC_APP = {
  entry: "app",
  rootId: "app",
  dir: DIR,
  base: BASE,
  scriptFile: SCRIPT_FILE,
  styleFile: STYLE_FILE,
  script: `${BASE}/${SCRIPT_FILE}`,
  style: `${BASE}/${STYLE_FILE}`,
} as const;
