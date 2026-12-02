import { Effect, Option } from "effect";
import { vi } from "vite-plus/test";

export type FakeDisk = Readonly<{
  saved: Effect.Effect<Option.Option<string>>;
  exported: () => Option.Option<Blob>;
}>;

const LIBRARY = "library.json";

const FAKE_URL = "blob:fake";

const root = Effect.promise(() => navigator.storage.getDirectory());

const saved = Effect.gen(function* saved() {
  const directory = yield* root;
  const names = yield* Effect.promise(() => Array.fromAsync(directory.keys()));
  if (!names.includes(LIBRARY)) {
    return Option.none<string>();
  }
  const handle = yield* Effect.promise(() => directory.getFileHandle(LIBRARY));
  const file = yield* Effect.promise(() => handle.getFile());
  const text = yield* Effect.promise(() => file.text());
  return Option.some(text);
});

export const fakeCommands = Effect.gen(function* fakeCommands() {
  const directory = yield* root;
  const names = yield* Effect.promise(() => Array.fromAsync(directory.keys()));
  yield* Effect.forEach(
    names,
    (name) => Effect.promise(() => directory.removeEntry(name, { recursive: true })),
    { concurrency: 1, discard: true },
  );
  const disk = { preset: Option.none<Blob>() };
  vi.spyOn(URL, "createObjectURL").mockImplementation((blob): string => {
    if (blob instanceof Blob) {
      disk.preset = Option.some(blob);
    }
    return FAKE_URL;
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockReturnValue();
  return { saved, exported: (): Option.Option<Blob> => disk.preset } satisfies FakeDisk;
});
