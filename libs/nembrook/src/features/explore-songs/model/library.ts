import { Option, pipe } from "effect";
import { AsyncResult } from "effect/reactivity";

import { libraryOf } from "#/entities/song/index.ts";
import type { Library } from "#/entities/song/index.ts";

import type { Songbook } from "./songbook.ts";

/** @stability experimental */
export const loadedLibrary = (
  result: AsyncResult.AsyncResult<Songbook, string>,
): Option.Option<Library> => pipe(AsyncResult.value(result), Option.map(libraryOf));
