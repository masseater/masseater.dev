import { Array as Arr, String as Str, pipe } from "effect";

const FILE_NAME = "og.png";

export const OG_IMAGE = {
  fileName: FILE_NAME,
  path: `/${FILE_NAME}`,
  width: 1200,
  height: 630,
  type: "image/png",
} as const;

export const ogImageFileIn = (directory: string): string =>
  pipe([directory, FILE_NAME], Arr.filter(Str.isNonEmpty), Arr.join("/"));
