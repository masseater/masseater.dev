import { Effect, Match } from "effect";

import type { Body } from "#/entities/life-record/index.ts";
import type { Writer } from "#/entities/memory/index.server.ts";
import type { MemoryReviseValue, MemoryWriteToolValue } from "#/entities/memory/index.ts";
import type { StoreFailure } from "#/shared/api/index.ts";
import type { Database } from "#/shared/db/index.server.ts";

import { readMemory } from "./memory-read.server.ts";
import { writeMemory } from "./memory-write.server.ts";

type Target = Readonly<{ project: string; name: string }>;

const savedMemo = (target: Target): Effect.Effect<Body, StoreFailure, Database> =>
  readMemory({ project: target.project, name: target.name });

export const saveMemo =
  (writer: Writer) =>
  (input: MemoryWriteToolValue): Effect.Effect<Body, StoreFailure, Database> =>
    writeMemory(writer)(input).pipe(Effect.andThen(savedMemo(input)));

export const reviseMemo =
  (writer: Writer) =>
  (input: MemoryReviseValue): Effect.Effect<Body, StoreFailure, Database> =>
    Match.value(input).pipe(
      Match.when({ restoreTo: Match.number }, ({ project, name, restoreTo }) =>
        writeMemory(writer)({ project, name, restoreTo }),
      ),
      Match.orElse(({ project, name, reason }) =>
        writeMemory(writer)({ project, name, retract: true, reason }),
      ),
      Effect.andThen(savedMemo(input)),
    );
