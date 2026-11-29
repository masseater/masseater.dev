import { Array as Arr, Option, pipe } from "effect";
import type { Camera, Vector2 } from "three";

import { createPanel } from "#/features/brief-target/index.ts";
import type { Card, Panel, Placement } from "#/features/brief-target/index.ts";
import { pickAt } from "#/features/pick-target/index.ts";
import { steerView } from "#/features/steer-view/index.ts";

import type { Target } from "./cast.ts";
import type { Focus } from "./focus.ts";
import type { Lookout } from "./lookout.ts";

export type Controls = Readonly<{
  focus: () => Focus;
  place: (placement: Placement) => void;
  dispose: () => void;
}>;

export type Desk = Readonly<{
  host: HTMLElement;
  camera: Camera;
  lookout: Lookout;
  targets: readonly Target[];
  now: () => number;
  invalidate: () => void;
}>;

const IDLE: Focus = { status: "idle" };
const PRESSABLE = "a, button";
const FIRST = 0;
const STEP = { next: 1, back: -1 } as const;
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

type Mind = Readonly<{
  focus: () => Focus;
  turnTo: (next: Focus) => void;
  select: (target: Option.Option<Target>) => void;
  follow: () => void;
}>;

const mindOf = (desk: Desk, card: Panel): Mind => {
  let focus: Focus = IDLE;
  const turnTo = (next: Focus): void => {
    focus = next;
    card.show(pipe(selectedOf(next), Option.map(cardOf)));
    desk.host.style.cursor = cursorOf(next);
    desk.invalidate();
  };
  return {
    focus: () => focus,
    turnTo,
    follow: card.follow,
    select: (target) => {
      const next = pipe(
        target,
        Option.map((chosen): Focus => ({ status: "selected", target: chosen, since: desk.now() })),
      );
      turnTo(Option.getOrElse(next, () => IDLE));
    },
  };
};

const cycle = (desk: Desk, mind: Mind, step: number): void => {
  const next = neighbourOf(desk, mind.focus(), step);
  for (const { at } of Option.toArray(next)) {
    desk.lookout.move((framing) => ({ ...framing, focus: at.clone() }));
  }
  mind.select(next);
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
      mind.select(found(point));
    },
    hover: (point) => {
      if (mind.focus().status !== "selected") {
        const next = pipe(
          found(point),
          Option.map((target): Focus => ({ status: "hovering", target })),
        );
        mind.turnTo(Option.getOrElse(next, () => IDLE));
      }
    },
  });
};

export const createControls = (desk: Desk): Controls => {
  const panel = createPanel(desk.host);
  const mind = mindOf(desk, panel);
  const key = typing(desk, mind);
  const stop = pointing(desk, mind);
  const unlisten = panel.listen({
    back: () => {
      mind.select(Option.none());
    },
  });
  globalThis.addEventListener("keydown", key);
  return {
    focus: mind.focus,
    place: panel.place,
    dispose: () => {
      globalThis.removeEventListener("keydown", key);
      stop();
      unlisten();
      panel.dispose();
    },
  };
};
