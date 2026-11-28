import { describe, expect, it } from "vite-plus/test";

import { viewTransitionStylesheet, viewTransitionTags } from "./view-transitions.ts";

describe("view transitions on lab pages", () => {
  it("import the shared opt-in, so that a link from the portfolio to a lab page does not end in an uncaught InvalidStateError", () => {
    expect(viewTransitionTags).toStrictEqual([
      {
        tag: "script",
        attrs: { type: "module" },
        children: `import "${viewTransitionStylesheet}";`,
        injectTo: "head",
      },
    ]);
    expect(import.meta.resolve(viewTransitionStylesheet)).toMatch(/view-transition\.css$/u);
  });
});
