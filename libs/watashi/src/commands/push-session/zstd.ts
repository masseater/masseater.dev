import { promisify } from "node:util";
import { zstdCompress } from "node:zlib";

import { Effect } from "effect";

const compressed = promisify(zstdCompress);

/** @internal */
export const zstd = (text: string): Effect.Effect<Uint8Array> =>
  Effect.promise(() => compressed(text));
