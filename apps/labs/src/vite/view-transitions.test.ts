import { String as Str } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { viewTransitionTags } from "./view-transitions.ts";

/** @hime5 labs.view-transitions.test.stylesheet */
const STYLESHEET = "@r_masseater/react-ui/view-transition.css";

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
    expect(Str.endsWith("view-transition.css")(import.meta.resolve(STYLESHEET))).toBe(true);
  });
});
