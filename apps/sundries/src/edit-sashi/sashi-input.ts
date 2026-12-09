import { KindSchema } from "@masseater.dev/sashi";
import { Schema } from "effect";

/** @hime5 sundries.sashi-input.query */
const Query = Schema.NonEmptyString.annotate({
  description: "Words to find in the title, note or tags",
});

/** @hime5 sundries.sashi-input.list-input */
export const ListInput = Schema.Struct({
  kind: Schema.optionalKey(KindSchema),
  query: Schema.optionalKey(Query),
});
