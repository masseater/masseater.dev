import { Array as Arr, Number as Num, pipe } from "effect";

export const byteLength = (chunks: readonly Uint8Array[]): number =>
  pipe(
    chunks,
    Arr.map((chunk) => chunk.length),
    Num.sumAll,
  );

export const joined = (chunks: readonly Uint8Array[]): Uint8Array<ArrayBuffer> => {
  const all = new Uint8Array(byteLength(chunks));
  let offset = 0;
  for (const chunk of chunks) {
    all.set(chunk, offset);
    offset += chunk.length;
  }
  return all;
};
