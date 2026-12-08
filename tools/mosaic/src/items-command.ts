import { writeOutputs } from "@r_masseater/node-repo/github-workflow";
import { runMain } from "@r_masseater/node-repo/node-main";
import { CHARACTERS } from "@thumb-mosaic/mosaic";
import { Array as Arr, Effect, Schema, pipe } from "effect";

const encodeSlugs = Schema.encodeEffect(Schema.fromJsonString(Schema.Array(Schema.String)));

/** @hime5 mosaic.items-command.items */
const items = Effect.gen(function* items() {
  const slugs = yield* encodeSlugs(
    pipe(
      CHARACTERS,
      Arr.map(({ slug }) => slug),
    ),
  );
  yield* writeOutputs({ items: slugs });
});

export const runItems = (): void => {
  runMain("mosaic-items")(items);
};
