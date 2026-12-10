import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";

import type { Samples } from "#/plugin/index.ts";
import type { Bus, Desk, Ledger, Logged } from "#/studio/index.ts";
import { pasteOn } from "#/studio/index.ts";

import type { Send } from "./params.ts";
import type { Placed } from "./placements.ts";
import { routesOf } from "./routes.ts";

/** @hime5 fumx-studio.desk.zero */
const ZERO = 0;

/** @hime5 fumx-studio.desk.one */
const ONE = 1;

/** @hime5 fumx-studio.desk.unnamed */
const UNNAMED = "";

const sampleName = (path: string): string => {
  const base = pipe(
    Str.lastIndexOf("/")(path),
    Option.match({ onNone: () => path, onSome: (slash) => Str.slice(slash + ONE)(path) }),
  );
  return pipe(
    Str.lastIndexOf(".")(base),
    Option.filter((dot) => dot > ZERO),
    Option.match({ onNone: () => base, onSome: (dot) => Str.slice(ZERO, dot)(base) }),
  );
};

export const deskOf =
  (frames: number) =>
  (samples: Samples) =>
  (labels: ReadonlyMap<Float32Array, string>) =>
  (log: Ledger): Desk => {
    const names = new Map(
      pipe(
        Rec.toEntries(samples),
        Arr.map(([name, sample]): readonly [Float32Array, string] => [sample, sampleName(name)]),
      ),
    );
    return {
      frames,
      samples,
      table: {},
      labelOf: (sample) => ({ name: labels.get(sample) ?? names.get(sample) ?? UNNAMED }),
      log: Option.some(log),
      quiet: () => false,
    };
  };

export const pasted =
  (desk: Desk) =>
  (buses: ReadonlyMap<string, Bus>) =>
  (bus: Bus) =>
  (placed: Placed): void => {
    const paste = pasteOn(desk);
    paste({ bus, source: placed.source, time: placed.time, placement: placed.placement });
    for (const { into, amount } of routesOf(buses)(placed.sends)) {
      paste({
        bus: { ...into, name: UNNAMED },
        source: placed.source,
        time: placed.time,
        placement: { ...placed.placement, gain: (placed.placement.gain ?? ONE) * amount },
      });
    }
  };

export const loggedWithSends =
  (log: Ledger) =>
  (held: readonly Logged[]) =>
  (sends: readonly Send[]): void => {
    log.push(...held);
    for (const send of sends) {
      for (const entry of held) {
        log.push({ ...entry, track: send.bus, gain: entry.gain * send.amount });
      }
    }
  };
