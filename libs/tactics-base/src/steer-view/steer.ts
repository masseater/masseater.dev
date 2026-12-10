import { Option } from "effect";
import { MathUtils, Vector2, Vector3 } from "three";

import type { Framing } from "#/view/index.ts";

/** @hime5 tactics-base.steer.steering */
export type Steering = Readonly<{
  host: HTMLElement;
  move: (change: (framing: Framing) => Framing) => void;
  tap: (point: Vector2) => void;
  hover: (point: Vector2) => void;
}>;

/** @hime5 tactics-base.steer.slop */
const SLOP = 4;

/** @hime5 tactics-base.steer.pair */
const PAIR = 2;

/** @hime5 tactics-base.steer.zoom */
const ZOOM = { step: 1.12, notch: 40 } as const;

/** @hime5 tactics-base.steer.tilt-floor */
const TILT_FLOOR = 0.2;

/** @hime5 tactics-base.steer.nudge */
const NUDGE = 24;

/** @hime5 tactics-base.steer.still */
const STILL = 0;

/** @hime5 tactics-base.steer.unit */
const UNIT = 1;

/** @hime5 tactics-base.steer.keys */
const KEYS: Readonly<Record<string, Vector2>> = {
  ArrowLeft: new Vector2(NUDGE, STILL),
  ArrowRight: new Vector2(-NUDGE, STILL),
  ArrowUp: new Vector2(STILL, NUDGE),
  ArrowDown: new Vector2(STILL, -NUDGE),
};

/** @hime5 tactics-base.steer.scales */
const SCALES: Readonly<Record<string, number>> = {
  "+": UNIT / ZOOM.step,
  "=": UNIT / ZOOM.step,
  "-": ZOOM.step,
};

const panned =
  (drag: Vector2, height: number) =>
  (framing: Framing): Framing => {
    const perPixel = (PAIR * framing.zoom) / height;
    const turn = MathUtils.degToRad(framing.yaw);
    const tilt = Math.sin(Math.max(TILT_FLOOR, MathUtils.degToRad(framing.pitch)));
    const across = drag.x * perPixel;
    const along = (drag.y * perPixel) / tilt;
    const shift = new Vector3(
      -Math.cos(turn) * across - Math.sin(turn) * along,
      STILL,
      Math.sin(turn) * across - Math.cos(turn) * along,
    );
    return { ...framing, focus: framing.focus.clone().add(shift) };
  };

const zoomed =
  (scale: number) =>
  (framing: Framing): Framing => ({ ...framing, zoom: framing.zoom * scale });

const pointOf = (host: HTMLElement, event: PointerEvent): Vector2 => {
  const box = host.getBoundingClientRect();
  return new Vector2(
    ((event.clientX - box.left) / box.width) * PAIR - UNIT,
    UNIT - ((event.clientY - box.top) / box.height) * PAIR,
  );
};

const isOnMap = (host: HTMLElement, event: PointerEvent): boolean =>
  event.target === host || event.target instanceof HTMLCanvasElement;

const spreadOf = (touches: ReadonlyMap<number, Vector2>): number => {
  const [first = new Vector2(), second = first] = [...touches.values()];
  return first.distanceTo(second);
};

const touching = ({ host, move, tap, hover }: Steering): (() => void) => {
  const touches = new Map<number, Vector2>();
  let travelled = STILL;
  const down = (event: PointerEvent): void => {
    if (isOnMap(host, event)) {
      touches.set(event.pointerId, new Vector2(event.clientX, event.clientY));
      travelled = STILL;
      host.setPointerCapture(event.pointerId);
    }
  };
  const pull = (id: number, from: Vector2, at: Vector2): void => {
    const before = spreadOf(touches);
    touches.set(id, at);
    travelled += at.distanceTo(from);
    const after = Math.max(spreadOf(touches), UNIT);
    if (touches.size >= PAIR) {
      move(zoomed(before / after));
    } else if (travelled > SLOP) {
      move(panned(at.clone().sub(from), host.clientHeight));
    }
  };
  const drag = (event: PointerEvent): void => {
    const held = Option.fromNullishOr(touches.get(event.pointerId));
    if (Option.isSome(held)) {
      pull(event.pointerId, held.value, new Vector2(event.clientX, event.clientY));
    } else if (isOnMap(host, event)) {
      hover(pointOf(host, event));
    }
  };
  const up = (event: PointerEvent): void => {
    if (touches.delete(event.pointerId) && travelled <= SLOP && event.type === "pointerup") {
      tap(pointOf(host, event));
    }
  };
  const handlers = [
    ["pointerdown", down],
    ["pointermove", drag],
    ["pointerup", up],
    ["pointercancel", up],
  ] as const;
  for (const [name, handler] of handlers) {
    host.addEventListener(name, handler);
  }
  return () => {
    for (const [name, handler] of handlers) {
      host.removeEventListener(name, handler);
    }
  };
};

const scrolling = ({ host, move }: Steering): (() => void) => {
  let turned = STILL;
  const wheel = (event: WheelEvent): void => {
    event.preventDefault();
    turned += event.deltaY;
    if (Math.abs(turned) >= ZOOM.notch) {
      move(zoomed(ZOOM.step ** Math.sign(turned)));
      turned = STILL;
    }
  };
  host.addEventListener("wheel", wheel, { passive: false });
  return () => {
    host.removeEventListener("wheel", wheel);
  };
};

const typing = ({ host, move }: Steering): (() => void) => {
  const key = (event: KeyboardEvent): void => {
    for (const nudge of Option.toArray(Option.fromNullishOr(KEYS[event.key]))) {
      event.preventDefault();
      move(panned(nudge, host.clientHeight));
    }
    for (const scale of Option.toArray(Option.fromNullishOr(SCALES[event.key]))) {
      move(zoomed(scale));
    }
  };
  globalThis.addEventListener("keydown", key);
  return () => {
    globalThis.removeEventListener("keydown", key);
  };
};

export const steerView = (steering: Steering): (() => void) => {
  const stops = [touching(steering), scrolling(steering), typing(steering)];
  return () => {
    for (const stop of stops) {
      stop();
    }
  };
};
