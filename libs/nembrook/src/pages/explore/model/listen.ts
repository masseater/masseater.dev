import type { Library } from "#/entities/song/index.ts";
import { joinClips, stackClips } from "#/features/preview-audio/index.ts";
import type { AnyClip } from "#/features/preview-audio/index.ts";

import { Pick } from "./messages.ts";
import type { AnyPick } from "./messages.ts";

/** @stability experimental */
export const pickClips = ({
  pick,
  library,
  bpm,
}: Readonly<{ pick: AnyPick; library: Library; bpm: number }>): readonly AnyClip[] =>
  Pick.match(pick, {
    Stack: (stack) => stackClips({ ...stack, find: library.lookup, bpm }),
    Join: (join) => joinClips({ ...join, find: library.lookup, bpm }),
  });
