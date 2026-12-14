import { Effect, Option, Queue, Schema, Stream, pipe } from "effect";
import { Command, Component, Mount } from "effect/ui";

import { DEFAULT_SIDEBAR_WIDTH, sidebarWidthOf } from "#/model/index.ts";

/** @hime5 portal.sidebar-store.open-key */
const OPEN_KEY = "portal.sidebar.open";

/** @hime5 portal.sidebar-store.width-key */
const WIDTH_KEY = "portal.sidebar.width";

/** @hime5 portal.sidebar-store.closed */
const CLOSED = "false";

/** @hime5 portal.sidebar-store.width-variable */
const WIDTH_VARIABLE = "--ds-sidebar-width";

/** @hime5 portal.sidebar-store.resizing */
const RESIZING = "data-sidebar-resizing";

/** @hime5 portal.sidebar-store.click-slop */
const CLICK_SLOP = 3;

/** @hime5 portal.sidebar-store.primary */
const PRIMARY = 0;

/** @hime5 portal.shell.sidebar-store.sidebar-layout */
export type SidebarLayout = Readonly<{ open: boolean; width: number }>;

/** @hime5 portal.shell.sidebar-store.rail-release */
export type RailRelease = Readonly<{ moved: boolean; width: number }>;

const taggedError = Schema.TaggedError;

class StorageFailed extends taggedError<StorageFailed, { readonly brand: unique symbol }>()(
  "StorageFailed",
  { cause: Schema.Defect() },
) {}

const failed = (cause: unknown): StorageFailed => StorageFailed.make({ cause });

const stored = (key: string): Option.Option<string> =>
  pipe(
    Effect.try({ try: () => globalThis.localStorage.getItem(key), catch: failed }),
    Effect.option,
    Effect.runSync,
    Option.flatMap(Option.fromNullOr),
  );

const layoutOf = (): SidebarLayout => ({
  open: Option.getOrUndefined(stored(OPEN_KEY)) !== CLOSED,
  width: Option.match(stored(WIDTH_KEY), {
    onNone: () => DEFAULT_SIDEBAR_WIDTH,
    onSome: (text) => sidebarWidthOf(Number(text)),
  }),
});

/** @stability experimental */
export const ReadSidebar = Mount.make("ReadSidebar", {}, (_root: HTMLElement) =>
  Effect.sync(layoutOf),
);

const widthText = (width: number): string => `${String(width)}px`;

/** @stability experimental */
export const ApplySidebarWidth = Mount.make(
  "ApplySidebarWidth",
  { args: { width: Schema.Finite } },
  (node: HTMLElement, _args, changes) =>
    Stream.runForEach(changes, ({ width }) =>
      Effect.sync(() => {
        node.ownerDocument.documentElement.style.setProperty(WIDTH_VARIABLE, widthText(width));
      }),
    ).pipe(Effect.as(Component.noop)),
);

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

const sidebarWidthNow = (rail: HTMLElement): number =>
  pipe(
    Option.fromNullOr(rail.parentElement),
    Option.map((container) => container.getBoundingClientRect().width),
    Option.getOrElse(() => DEFAULT_SIDEBAR_WIDTH),
  );

const expanded = (rail: HTMLElement): boolean => rail.closest('[data-state="expanded"]') !== null;

/** @hime5 portal.shell.sidebar-store.handlers */
type Handlers = Readonly<{
  move: (event: PointerEvent) => void;
  release: (event: PointerEvent) => void;
}>;

const listen = (rail: HTMLElement, { move, release }: Handlers): void => {
  rail.addEventListener("pointermove", move);
  rail.addEventListener("pointerup", release);
  rail.addEventListener("pointercancel", release);
};

const unlisten = (rail: HTMLElement, { move, release }: Handlers): void => {
  rail.removeEventListener("pointermove", move);
  rail.removeEventListener("pointerup", release);
  rail.removeEventListener("pointercancel", release);
};

const drag = (
  rail: HTMLElement,
  down: PointerEvent,
  emit: (release: RailRelease) => void,
): void => {
  const root = rail.ownerDocument.documentElement;
  const start = sidebarWidthNow(rail);
  const open = expanded(rail);
  let width = start;
  let moved = false;
  const move = (event: PointerEvent): void => {
    const delta = event.clientX - down.clientX;
    moved ||= Math.abs(delta) > CLICK_SLOP;
    if (open && moved) {
      width = sidebarWidthOf(start + delta);
      root.style.setProperty(WIDTH_VARIABLE, widthText(width));
    }
  };
  const release = (event: PointerEvent): void => {
    unlisten(rail, { move, release });
    root.removeAttribute(RESIZING);
    if (moved || event.type === "pointerup") {
      emit({ moved, width });
    }
  };
  root.setAttribute(RESIZING, "");
  listen(rail, { move, release });
};

/** @stability experimental */
export const TrackRail = Mount.makeStream("TrackRail", {}, (rail: HTMLButtonElement) =>
  Stream.callback<RailRelease>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const press = (down: PointerEvent): void => {
          if (down.button !== PRIMARY) {
            return;
          }
          rail.setPointerCapture(down.pointerId);
          drag(rail, down, (release) => {
            Queue.offerUnsafe(queue, release);
          });
        };
        rail.addEventListener("pointerdown", press);
        return press;
      }),
      (press) =>
        Effect.sync(() => {
          rail.removeEventListener("pointerdown", press);
        }),
    ),
  ),
);
