import { describe, expect, it } from "vite-plus/test";

import { viewTransitionTags } from "./view-transitions.ts";

const STYLESHEET = "@r_masseater/masseater-utils/ui/view-transition.css";

describe("view transitions on lab pages", () => {
  it("import the shared opt-in, so that a link from the portfolio to a lab page does not end in an uncaught InvalidStateError", () => {
    expect(viewTransitionTags).toStrictEqual([
      {
        tag: "script",
        attrs: { type: "module" },
        children: `import "${STYLESHEET}";`,
        injectTo: "head",
      },
    ]);
    expect(import.meta.resolve(STYLESHEET)).toMatch(/view-transition\.css$/u);
  });
});
