import { bodyStore } from "@masseater.dev/entry-markdown/body-store";
import type { MarkdownModule } from "@masseater.dev/entry-markdown/effect-ui";
import type { Effect, Option } from "effect";

import { contentPath } from "./content.ts";
import type { Entry } from "./entry.ts";

/** @stability experimental */
export type Location = Readonly<Pick<Entry, "category" | "slug">>;

/** @hime5 portfolio.body.store */
const store = bodyStore(() => import.meta.glob<MarkdownModule>("/content/*/*.md"));

/** @stability experimental */
export const findLoadedBody = (location: Location): Option.Option<MarkdownModule> =>
  store.findLoaded(contentPath(location));

/** @stability experimental */
export const preloadBody = (location: Location): Effect.Effect<void> =>
  store.preload(contentPath(location));
