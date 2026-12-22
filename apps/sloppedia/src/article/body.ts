import { bodyStore } from "@r_masseater/entry-markdown/body-store";
import { publicAccess, queryService } from "@r_masseater/plover";
import { Effect, Option, Schema } from "effect";

import type { MarkdownModule } from "./markdown.ts";

/** @hime5 sloppedia.body.store */
const store = bodyStore(() => import.meta.glob<MarkdownModule>("/content/*.md"));

const pathOf = (slug: string): string => `/content/${slug}.md`;

/** @stability experimental */
export const findLoadedBody = (slug: string): Option.Option<MarkdownModule> =>
  store.findLoaded(pathOf(slug));

export const preloadBody = (slug: string): Effect.Effect<void> => store.preload(pathOf(slug));

/** @stability experimental */
export class LoadBody extends queryService<LoadBody>()({
  access: publicAccess(),
  args: { slug: Schema.String },
  success: Schema.Boolean,
  staleTime: "Infinity",
}) {}

/**
 * @hime5 sloppedia.body.load-body-layer
 * @stability experimental
 */
export const loadBodyLayer = LoadBody.toLayer(
  Effect.succeed(({ slug }: Readonly<{ slug: string }>) =>
    preloadBody(slug).pipe(Effect.map(() => Option.isSome(findLoadedBody(slug)))),
  ),
);
