import { bodyStore } from "@masseater.dev/entry-markdown/body-store";
import type { Effect, Option } from "effect";
import type { MDXModule } from "mdx/types";

import { contentPath } from "./content.ts";
import type { Entry } from "./entry.ts";

export type Location = Readonly<Pick<Entry, "category" | "slug">>;

const store = bodyStore(() => import.meta.glob<MDXModule>("/content/*/*.md"));

export const findBody = (location: Location): Option.Option<() => Promise<MDXModule>> =>
  store.find(contentPath(location));

export const findLoadedBody = (location: Location): Option.Option<MDXModule> =>
  store.findLoaded(contentPath(location));

export const preloadModule = (location: Location): Effect.Effect<void> =>
  store.preload(contentPath(location));
