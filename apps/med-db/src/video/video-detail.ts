import { formatList, verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, Option, pipe } from "effect";

import { messages } from "#/messages.ts";

import { formatTime } from "./watch-url.ts";

/**
 * @hime5 med-db.video.used-at
 * @stability experimental
 */
export type UsedAt = Readonly<{ position: number; startSec: number | null }>;

const usedAt = (part: UsedAt): LocalizedText =>
  Option.match(Option.fromNullOr(part.startSec), {
    onNone: () => messages.text("partPosition", { position: part.position }),
    onSome: (seconds) => verbatim(formatTime(seconds)),
  });

/** @stability experimental */
export const usedParts = ({ parts }: Readonly<{ parts: readonly UsedAt[] }>): LocalizedText =>
  pipe(
    parts,
    Arr.map((part) => usedAt(part)),
    (used) => formatList(used),
  );

/** @stability experimental */
export const usedVia = ({
  via,
}: Readonly<{ via: readonly Readonly<{ title: string }>[] }>): LocalizedText =>
  pipe(
    via,
    Arr.map(({ title }) => verbatim(title)),
    (shown) => formatList(shown),
    (titles) => messages.text("via", { titles }),
  );

/** @stability experimental */
export const uploaderOf = ({ uploader }: Readonly<{ uploader: string | null }>): LocalizedText =>
  verbatim(uploader ?? "");
