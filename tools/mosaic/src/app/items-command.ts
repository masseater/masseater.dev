import { writeOutputs } from "@r_masseater/masseater-utils/github-workflow";
import { runMain } from "@r_masseater/masseater-utils/node-main";
import { CHARACTERS } from "@thumb-mosaic/mosaic";
import { Array as Arr, Effect, Schema, pipe } from "effect";

const encodeSlugs = Schema.encodeEffect(Schema.fromJsonString(Schema.Array(Schema.String)));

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
