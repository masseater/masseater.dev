import { formatsOf } from "@r_masseater/injection-bisect";
import { Option, Schema, pipe } from "effect";
import type { Plugin } from "vite-plus";

/** @hime5 injection-bisect-demo.text-formats.id */
const ID = "virtual:injection-bisect-demo/text-formats";

/** @hime5 injection-bisect-demo.text-formats.resolved */
const RESOLVED = `\0${ID}`;

const encodeFormats = Schema.encodeSync(Schema.fromJsonString(Schema.Array(Schema.String)));

/** @stability experimental */
export const textFormats = (): Plugin => ({
  name: "injection-bisect-demo:text-formats",
  resolveId(source): string | null {
    return pipe(
      Option.liftPredicate(source, (found) => found === ID),
      Option.map(() => RESOLVED),
      Option.getOrNull,
    );
  },
  load(id): string | null {
    return pipe(
      Option.liftPredicate(id, (found) => found === RESOLVED),
      Option.map(() => `export const data = ${encodeFormats(formatsOf({ readers: [] }))};\n`),
      Option.getOrNull,
    );
  },
});
