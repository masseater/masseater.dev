import { publicCheckouts } from "@masseater.dev/public-checkouts";
import { Array as Arr, Effect, FileSystem, Option, Order, Path, Schema, pipe } from "effect";

import { TauriConfigJson, devServerOf } from "#/unleash-gremlins/tauri-config.ts";
import type { DesktopApp } from "#/unleash-gremlins/tauri-config.ts";

type Checkout = Effect.Success<typeof publicCheckouts>[number];

/** @hime5 monkey-test.find-desktop-apps.config */
const CONFIG = "src-tauri/tauri.conf.json";

/** @hime5 monkey-test.find-desktop-apps.apps */
const APPS = "apps";

const decodeConfig = Schema.decodeEffect(TauriConfigJson);

const appIn = Effect.fn(function* appIn(parent: string, name: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const dir = path.join(parent, name);
  const config = yield* fs.readFileString(path.join(dir, CONFIG)).pipe(
    Effect.flatMap(decodeConfig),
    Effect.asSome,
    Effect.catchReason("PlatformError", "NotFound", () => Effect.succeedNone),
    Effect.tapError((failure) => Effect.logWarning("tauri_config.unreadable", failure)),
    Effect.orElseSucceed(() => Option.none()),
  );
  return pipe(
    config,
    Option.flatMap(devServerOf),
    Option.map(({ command, url }): DesktopApp => ({ name, dir, command, url })),
  );
});

const appsOf = Effect.fn(function* appsOf({ directory }: Checkout) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const parent = path.join(directory, APPS);
  const names = yield* fs
    .readDirectory(parent)
    .pipe(Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed<string[]>([])));
  const apps = yield* Effect.forEach(names, (name) => appIn(parent, name), { concurrency: 1 });
  return Arr.getSomes(apps);
});

const found = Effect.fn(function* found() {
  const checkouts = yield* publicCheckouts;
  const apps = yield* Effect.forEach(checkouts, appsOf, { concurrency: 1 });
  return pipe(
    Arr.flatten(apps),
    Arr.sortWith((app) => app.name, Order.String),
  );
});

/** @internal */
export const findDesktopApps = found;
