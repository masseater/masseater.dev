import { Option, pipe } from "effect";

import { commonsInfos } from "./wikimedia.ts";
import type { ImageInfoValue } from "./wikimedia.ts";

/**
 * @hime5 portfolio.fetch-technique-examples.commons-sizes.size
 * @internal
 */
export type Size = Readonly<{ width: number; height: number }>;

const sizeOfInfo = (info: ImageInfoValue): Option.Option<Size> =>
  Option.all({
    width: Option.fromUndefinedOr(info.thumbwidth ?? info.width),
    height: Option.fromUndefinedOr(info.thumbheight ?? info.height),
  });

/** @internal */
export const commonsSizes = (
  files: readonly string[],
  width: Option.Option<number>,
): ReturnType<typeof commonsInfos<Size>> => {
  const thumb = pipe(
    width,
    Option.map((found) => ({ iiurlwidth: String(found) })),
    Option.getOrElse(() => ({})),
  );
  return commonsInfos(files, { iiprop: "size|url", ...thumb }, sizeOfInfo);
};
