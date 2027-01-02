import { sizeSidebar } from "@r_masseater/plover/ui";
import { Effect, Option, Queue, Schema, Stream, pipe } from "effect";
import { Component, Mount } from "effect/ui";

import { DEFAULT_SIDEBAR_WIDTH, sidebarWidthOf } from "./sidebar-width.ts";

/** @hime5 portal.sidebar-store.resizing */
const RESIZING = "data-sidebar-resizing";

/** @hime5 portal.sidebar-store.click-slop */
const CLICK_SLOP = 3;

/** @hime5 portal.sidebar-store.primary */
const PRIMARY = 0;

/** @hime5 portal.shell.sidebar-store.rail-release */
export type RailRelease = Readonly<{ moved: boolean; width: number }>;

/** @stability experimental */
export const ApplySidebarWidth = Mount.make(
  "ApplySidebarWidth",
  { args: { width: Schema.Finite } },
  (node: HTMLElement, _args, changes) =>
    Stream.runForEach(changes, ({ width }) =>
      Effect.sync(() => {
        sizeSidebar(node, width);
      }),
    ).pipe(Effect.as(Component.noop)),
);

const sidebarWidthNow = (rail: HTMLElement): number =>
  pipe(
    Option.fromNullOr(rail.parentElement),
    Option.map((container) => container.getBoundingClientRect().width),
    Option.getOrElse(() => DEFAULT_SIDEBAR_WIDTH),
  );

const expanded = (rail: HTMLElement): boolean => rail.closest('[data-state="expanded"]') !== null;

/** @hime5 portal.sidebar-store.grab */
type Grab = Readonly<{ x: number; width: number; open: boolean }>;

const draggedTo =
  (grab: Grab, x: number) =>
  ({ moved, width }: RailRelease): RailRelease => {
    const delta = x - grab.x;
    if (!moved && Math.abs(delta) <= CLICK_SLOP) {
      return { moved, width };
    }
    return {
      moved: true,
      width: pipe(
        Option.liftPredicate(grab.width + delta, () => grab.open),
        Option.match({ onNone: () => width, onSome: sidebarWidthOf }),
      ),
    };
  };

const rootOf = (rail: HTMLElement): HTMLElement => rail.ownerDocument.documentElement;

const startingDrag =
  (rail: HTMLElement, emit: (release: RailRelease) => void): ((down: PointerEvent) => void) =>
  (down) => {
    rail.setPointerCapture(down.pointerId);
    const grab: Grab = { x: down.clientX, width: sidebarWidthNow(rail), open: expanded(rail) };
    const listening = new AbortController();
    let latest: RailRelease = { moved: false, width: grab.width };
    const move = (event: PointerEvent): void => {
      latest = draggedTo(grab, event.clientX)(latest);
      if (grab.open && latest.moved) {
        sizeSidebar(rail, latest.width);
      }
    };
    const release = (event: PointerEvent): void => {
      listening.abort();
      rootOf(rail).removeAttribute(RESIZING);
      if (latest.moved || event.type === "pointerup") {
        emit(latest);
      }
    };
    rootOf(rail).setAttribute(RESIZING, "");
    rail.addEventListener("pointermove", move, { signal: listening.signal });
    rail.addEventListener("pointerup", release, { signal: listening.signal });
    rail.addEventListener("pointercancel", release, { signal: listening.signal });
  };

/** @stability experimental */
export const TrackRail = Mount.makeStream("TrackRail", {}, (rail: HTMLButtonElement) =>
  Stream.callback<RailRelease>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const drag = startingDrag(rail, (release) => {
          Queue.offerUnsafe(queue, release);
        });
        const press = (down: PointerEvent): void => {
          if (down.button === PRIMARY) {
            drag(down);
          }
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
