import { Effect, Option, Schema } from "effect";
import { Command, Component, Mount } from "effect/ui";

import { DEFAULT_SIDEBAR_WIDTH, sidebarWidthOf } from "./sidebar-width.ts";

/** @hime5 portal.sidebar-store.open-key */
const OPEN_KEY = "portal.sidebar.open";

/** @hime5 portal.sidebar-store.width-key */
const WIDTH_KEY = "portal.sidebar.width";

/** @hime5 portal.sidebar-store.closed */
const CLOSED = "false";

/** @hime5 portal.shell.sidebar-store.sidebar-layout */
export type SidebarLayout = Readonly<{ open: boolean; width: number }>;

const taggedError = Schema.TaggedError;

class StorageFailed extends taggedError<StorageFailed, { readonly brand: unique symbol }>()(
  "StorageFailed",
  { cause: Schema.Defect() },
) {}

const failed = (cause: unknown): StorageFailed => StorageFailed.make({ cause });

const stored = (key: string): Effect.Effect<Option.Option<string>> =>
  Effect.try({ try: () => globalThis.localStorage.getItem(key), catch: failed }).pipe(
    Effect.map(Option.fromNullOr),
    Effect.orElseSucceed(() => Option.none()),
  );

/** @hime5 portal.sidebar-store.saved-layout */
const savedLayout: Effect.Effect<SidebarLayout> = Effect.all(
  { open: stored(OPEN_KEY), width: stored(WIDTH_KEY) },
  { concurrency: 1 },
).pipe(
  Effect.map(({ open, width }) => ({
    open: !Option.contains(open, CLOSED),
    width: Option.match(width, {
      onNone: () => DEFAULT_SIDEBAR_WIDTH,
      onSome: (text) => sidebarWidthOf(Number(text)),
    }),
  })),
);

/** @stability experimental */
export const ReadSidebar = Mount.make("ReadSidebar", {}, (_root: HTMLElement) => savedLayout);

/**
 * @hime5 portal.sidebar-store.save-sidebar
 * @stability experimental
 */
export const SaveSidebar = Command.make(
  "SaveSidebar",
  { args: { open: Schema.Boolean, width: Schema.Finite } },
  ({ open, width }) =>
    Effect.try({
      try: () => {
        globalThis.localStorage.setItem(OPEN_KEY, String(open));
        globalThis.localStorage.setItem(WIDTH_KEY, String(width));
      },
      catch: failed,
    }).pipe(Effect.ignore, Effect.as(Component.noop)),
);
