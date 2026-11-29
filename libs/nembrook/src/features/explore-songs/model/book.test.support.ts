import { tunes } from "#/entities/song/index.test.support.ts";

import { explore } from "./songbook.ts";

export const book = explore(tunes);
