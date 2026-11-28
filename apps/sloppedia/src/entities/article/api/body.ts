import { bodyStore } from "@masseater.dev/entry-markdown/body-store";
import type { Effect, Option } from "effect";
import type { MDXModule } from "mdx/types";

const store = bodyStore(() => import.meta.glob<MDXModule>("/content/*.md"));

const pathOf = (slug: string): string => `/content/${slug}.md`;

export const findBody = (slug: string): Option.Option<() => Promise<MDXModule>> =>
  store.find(pathOf(slug));

export const findLoadedBody = (slug: string): Option.Option<MDXModule> =>
  store.findLoaded(pathOf(slug));

export const preloadBody = (slug: string): Effect.Effect<void> => store.preload(pathOf(slug));
