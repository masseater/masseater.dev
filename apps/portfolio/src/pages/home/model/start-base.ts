import { mountBase } from "@masseater.dev/tactics-base";
import type { BaseEvent } from "@masseater.dev/tactics-base";
import { browserRuntime } from "@masseater.dev/ui/browser-runtime";
import { DateTime, Effect } from "effect";

import { facilities, lead, units } from "./base.ts";

const REDUCED = "(prefers-reduced-motion: reduce)";

const attributesOf = (event: BaseEvent): Readonly<Record<string, number>> => {
  if (event.event === "frames") {
    return {
      "frames.count": event.count,
      "frame.mean_ms": event.meanMillis,
      "frame.worst_ms": event.worstMillis,
    };
  }
  if (event.event === "ready") {
    return { "setup.ms": event.setupMillis };
  }
  return {};
};

const record = (event: BaseEvent): void => {
  const span = Effect.withSpan(`tactics-base.${event.event}`, { attributes: attributesOf(event) });
  browserRuntime.runFork(span(Effect.void));
};

const localHour = (): number => {
  const here = DateTime.setZone(DateTime.nowUnsafe(), DateTime.zoneMakeLocal());
  return DateTime.getPart(here, "hour");
};

const motionOf = (): "full" | "reduced" => {
  if (globalThis.matchMedia(REDUCED).matches) {
    return "reduced";
  }
  return "full";
};

export const startBase = (host: HTMLElement): (() => void) =>
  mountBase(host)({
    lead,
    units,
    facilities,
    clock: { hour: localHour(), now: () => performance.now() },
    motion: motionOf(),
    navigate: (href) => {
      globalThis.location.assign(href);
    },
    report: record,
  });
