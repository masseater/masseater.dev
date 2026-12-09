import { Array as Arr, Option, pipe } from "effect";
import type { Camera, Vector2 } from "three";

import { createPanel } from "#/brief-target/index.ts";
import type { Card, Panel, Placement } from "#/brief-target/index.ts";
import { pickAt } from "#/pick-target/index.ts";
import { steerView } from "#/steer-view/index.ts";

import type { Target } from "./cast.ts";
import { isCalm } from "./focus.ts";
import type { Focus } from "./focus.ts";
import type { Lookout } from "./lookout.ts";
import { dueOf, ticketFor } from "./transition.ts";

/** @hime5 tactics-base.controls.controls */
export type Controls = Readonly<{
  focus: () => Focus;
  watch: (time: number) => Focus;
  place: (placement: Placement) => void;
  dispose: () => void;
}>;

/** @hime5 tactics-base.controls.desk */
export type Desk = Readonly<{
  host: HTMLElement;
  camera: Camera;
  lookout: Lookout;
  targets: readonly Target[];
  now: () => number;
  still: boolean;
  invalidate: () => void;
}>;

/** @hime5 tactics-base.controls.idle */
const IDLE: Focus = { status: "idle" };

/** @hime5 tactics-base.controls.unseen */
const UNSEEN: Focus = { status: "unseen" };

/** @hime5 tactics-base.controls.pressable */
const PRESSABLE = "a, button";

/** @hime5 tactics-base.controls.first */
const FIRST = 0;

/** @hime5 tactics-base.controls.primary */
const PRIMARY = 0;

/** @hime5 tactics-base.controls.step */
const STEP = { next: 1, back: -1 } as const;

/** @hime5 tactics-base.controls.cycle */
const CYCLE: ReadonlyMap<string, number> = new Map([
  ["d", STEP.next],
  ["a", STEP.back],
]);

const cardOf = (target: Target): Card => ({ ...target, go: target.href });

const markOf = (target: Target): Option.Option<Target["root"]> =>
  Option.fromNullishOr(target.root.getObjectByName(target.id));

const selectedOf = (focus: Focus): Option.Option<Target> => {
  if (focus.status === "selected") {
    return Option.some(focus.target);
  }
  return Option.none();
};

const neighbourOf = (desk: Desk, focus: Focus, step: number): Option.Option<Target> => {
  const at = pipe(
    selectedOf(focus),
    Option.flatMap((target) => Arr.findFirstIndex(desk.targets, ({ id }) => id === target.id)),
    Option.getOrElse(() => Math.min(-step, FIRST)),
  );
  const count = desk.targets.length;
  return Arr.get(desk.targets, (((at + step) % count) + count) % count);
};

const cursorOf = (focus: Focus): string => {
  if (focus.status === "hovering") {
    return "pointer";
  }
  return "";
};

/** @hime5 tactics-base.controls.mind */
type Mind = Readonly<{
  focus: () => Focus;
  watch: (time: number) => Focus;
  turnTo: (next: Focus) => void;
  select: (target: Option.Option<Target>) => void;
  follow: () => void;
}>;

const isAway = (focus: Focus): boolean => focus.status === "leaving" || focus.status === "left";

const firstOf = ({ still }: Desk): Focus => {
  if (still) {
    return IDLE;
  }
  return UNSEEN;
};

const mindOf = (desk: Desk, card: Panel): Mind => {
  let focus = firstOf(desk);
  const turnTo = (next: Focus): void => {
    focus = next;
    if (!isAway(next)) {
      card.show(pipe(selectedOf(next), Option.map(cardOf)));
    }
    desk.host.style.cursor = cursorOf(next);
    desk.invalidate();
  };
  return {
    focus: () => focus,
    turnTo,
    follow: card.follow,
    watch: (time): ReturnType<Mind["watch"]> => {
      const due = dueOf(focus, time);
      if (due === "follow") {
        card.follow();
      }
      if (due === "return") {
        turnTo(IDLE);
      }
      if (due === "open") {
        turnTo({ status: "opening", since: time });
      }
      return focus;
    },
    select: (target): void => {
      const next = pipe(
        target,
        Option.map((chosen): Focus => ({ status: "selected", target: chosen, since: desk.now() })),
      );
      next.pipe(
        Option.getOrElse(() => IDLE),
        turnTo,
      );
    },
  };
};

const cycle = (desk: Desk, mind: Mind, step: number): void => {
  const next = neighbourOf(desk, mind.focus(), step);
  if (isAway(mind.focus())) {
    return;
  }
  for (const { at } of Option.toArray(next)) {
    desk.lookout.move((framing) => ({ ...framing, focus: at.clone() }));
  }
  mind.select(next);
};

const isPlain = (event: MouseEvent): boolean =>
  event.button === PRIMARY && !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);

const going =
  (desk: Desk, mind: Mind) =>
  (event: MouseEvent): void => {
    const focus = mind.focus();
    const { next, passes } = ticketFor(focus, { now: desk.now(), still: desk.still });
    if (focus.status === "selected" && !isPlain(event)) {
      return;
    }
    if (!passes) {
      event.preventDefault();
    }
    if (next !== focus) {
      mind.turnTo(next);
    }
  };

const typing =
  (desk: Desk, mind: Mind) =>
  (event: KeyboardEvent): void => {
    for (const step of Option.toArray(Option.fromNullishOr(CYCLE.get(event.key)))) {
      cycle(desk, mind, step);
    }
    if (event.key === "Escape") {
      mind.select(Option.none());
    }
    if (
      event.key === "Enter" &&
      !(event.target instanceof HTMLElement && event.target.matches(PRESSABLE))
    ) {
      mind.follow();
    }
  };

const pointing = (desk: Desk, mind: Mind): (() => void) => {
  const marks = pipe(desk.targets, Arr.map(markOf), Arr.getSomes);
  const found = (point: Vector2): Option.Option<Target> =>
    pipe(
      pickAt({ camera: desk.camera, marks }, point),
      Option.flatMap((id) => Arr.findFirst(desk.targets, (target) => target.id === id)),
    );
  return steerView({
    host: desk.host,
    move: (change) => {
      desk.lookout.move(change);
      desk.invalidate();
    },
    tap: (point) => {
      if (!isAway(mind.focus())) {
        mind.select(found(point));
      }
    },
    hover: (point) => {
      if (isCalm(mind.focus())) {
        const next = pipe(
          found(point),
          Option.map((target): Focus => ({ status: "hovering", target })),
        );
        mind.turnTo(Option.getOrElse(next, () => IDLE));
      }
    },
  });
};

const hearing = (desk: Desk, mind: Mind): (() => void) => {
  const key = typing(desk, mind);
  const restore = (event: PageTransitionEvent): void => {
    if (event.persisted) {
      mind.select(Option.none());
    }
  };
  globalThis.addEventListener("keydown", key);
  globalThis.addEventListener("pageshow", restore);
  return () => {
    globalThis.removeEventListener("keydown", key);
    globalThis.removeEventListener("pageshow", restore);
  };
};

export const createControls = (desk: Desk): Controls => {
  const panel = createPanel(desk.host);
  const mind = mindOf(desk, panel);
  const deafen = hearing(desk, mind);
  const stop = pointing(desk, mind);
  const unlisten = panel.listen({
    go: going(desk, mind),
    back: () => {
      mind.select(Option.none());
    },
  });
  return {
    focus: mind.focus,
    watch: mind.watch,
    place: panel.place,
    dispose: (): void => {
      deafen();
      stop();
      unlisten();
      panel.dispose();
    },
  };
};
