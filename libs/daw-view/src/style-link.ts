import { Effect } from "effect";
import type { Scope } from "effect";

import sheet from "./styles.css?url";

/**
 * @hime5 daw-view.style-link.daw-styles
 * @stability experimental
 */
export const dawStyles: Effect.Effect<HTMLLinkElement, never, Scope.Scope> = Effect.acquireRelease(
  Effect.sync(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = sheet;
    document.head.append(link);
    return link;
  }),
  (link) =>
    Effect.sync(() => {
      link.remove();
    }),
);
