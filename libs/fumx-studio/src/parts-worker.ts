import type { Song } from "@r_masseater/fumx";
import { Effect, Function as Fn, Option, Schema, pipe } from "effect";

import { PartAskSchema } from "#/plugin/index.ts";
import type { PartAsk, PartReply, Plugins } from "#/plugin/index.ts";
import { renderPart } from "#/render-song/index.ts";
import type { Session } from "#/render-song/index.ts";
import type { Ledger, Logged } from "#/studio/index.ts";

/** @hime5 fumx-studio.parts-worker.first */
const FIRST = 0;

/** @hime5 fumx-studio.parts-worker.part-source */
export interface PartSource {
  readonly song: Song;
  readonly plugins: Plugins;
}

/** @hime5 fumx-studio.parts-worker.part-sources */
export type PartSources = (song: string) => Promise<PartSource>;

/** @hime5 fumx-studio.parts-worker.collected */
interface Collected {
  readonly ledger: Ledger;
  readonly taken: () => readonly Logged[];
}

/** @hime5 fumx-studio.parts-worker.held */
interface Held {
  readonly get: () => Option.Option<readonly [Song, Session]>;
  readonly set: (song: Song, session: Session) => void;
}

const askOf = Schema.decodeUnknownOption(PartAskSchema);

const reply = (message: PartReply, transfer: readonly ArrayBuffer[]): void => {
  globalThis.postMessage(message, { transfer: [...transfer] });
};

const collected = (): Collected => {
  const log: Logged[] = [];
  return { ledger: log, taken: () => log.splice(FIRST) };
};

const heldSession = (): Held => {
  const held: { session: Option.Option<readonly [Song, Session]> } = { session: Option.none() };
  return {
    get: () => held.session,
    set: (song, session): void => {
      held.session = Option.some([song, session]);
    },
  };
};

const answered =
  (sources: PartSources) =>
  (held: Held, log: Collected) =>
  (ask: PartAsk): Effect.Effect<void> => {
    if ("samples" in ask) {
      return Effect.map(
        Effect.promise(() => sources(ask.song)),
        ({ song, plugins }) => {
          held.set(song, {
            samples: ask.samples,
            plugins,
            log: log.ledger,
            progress: Fn.constVoid,
            parts: Option.none(),
          });
          reply({ ready: true }, []);
        },
      );
    }
    return Option.match(held.get(), {
      onNone: () => Effect.void,
      onSome: ([song, session]) =>
        renderPart(song, session, ask.key).pipe(
          Effect.orDie,
          Effect.flatMap((stem) =>
            Effect.sync(() => {
              reply({ key: ask.key, stem, logged: log.taken() }, [
                stem.data.buffer,
                stem.segments.buffer,
              ]);
            }),
          ),
        ),
    });
  };

export const serveParts = (sources: PartSources): void => {
  const answer = answered(sources)(heldSession(), collected());
  globalThis.addEventListener("message", ({ data }) => {
    pipe(
      askOf(data),
      Option.map((ask) => Effect.runFork(answer(ask))),
    );
  });
};
