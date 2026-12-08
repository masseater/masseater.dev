import { mountSong } from "@masseater.dev/daw-view";
import { Effect, Option, Schema, Stream, pipe } from "effect";
import { Mount } from "effect/ui";

import { recordingOf } from "#/shared/song/index.ts";

import dawCss from "@masseater.dev/daw-view/styles.css?url";

/** @hime5 ai-produced.daw-stage.daw-styles */
const dawStyles = Effect.acquireRelease(
  Effect.sync(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = dawCss;
    document.head.append(link);
    return link;
  }),
  (link) =>
    Effect.sync(() => {
      link.remove();
    }),
);

const staged = (node: HTMLElement, slug: string): Stream.Stream<never> =>
  Option.match(recordingOf(slug), {
    onNone: () => Stream.never,
    onSome: (load) =>
      Stream.unwrap(
        Effect.gen(function* stage() {
          yield* dawStyles;
          const song = yield* Effect.promise(load);
          yield* Effect.acquireRelease(
            Effect.sync(() => mountSong(node)(song)),
            (dispose) => Effect.sync(dispose),
          );
          return Stream.never;
        }),
      ),
  });

/** @stability experimental */
export const DawStage = Mount.makeStream(
  "DawStage",
  { args: { slug: Schema.String } },
  (node: HTMLElement, args, changes) =>
    pipe(
      Stream.make(args),
      Stream.concat(changes),
      Stream.map(({ slug }) => slug),
      Stream.changes,
      Stream.switchMap((slug) => staged(node, slug)),
    ),
);
