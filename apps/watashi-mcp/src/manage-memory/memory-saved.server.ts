import { Effect, Match, Option } from "effect";

import type { StoreFailure } from "#/api/index.ts";
import type { Database } from "#/db/index.server.ts";
import type { Writer } from "#/memory/index.server.ts";
import type { MemoryReviseValue, MemoryWriteToolValue } from "#/memory/index.ts";

import { readMemory } from "./memory-read.server.ts";
import type { MemoryAnswer } from "./memory-read.server.ts";
import { unrestrictMemory, writeMemory } from "./memory-write.server.ts";

/** @hime5 watashi-mcp.manage-memory.memory-saved.target */
type Target = Readonly<{ project: string; name: string; group?: string | undefined }>;

const groupOf = ({ group }: Target): Readonly<{ group?: string }> =>
  Option.match(Option.fromUndefinedOr(group), {
    onNone: () => ({}),
    onSome: (name) => ({ group: name }),
  });

const savedMemo = (target: Target): Effect.Effect<MemoryAnswer, StoreFailure, Database> =>
  readMemory({ project: target.project, name: target.name, ...groupOf(target) });

export const saveMemo =
  (writer: Writer) =>
  (input: MemoryWriteToolValue): Effect.Effect<MemoryAnswer, StoreFailure, Database> =>
    writeMemory(writer)(input).pipe(Effect.andThen(savedMemo(input)));

export const reviseMemo =
  (writer: Writer) =>
  (input: MemoryReviseValue): Effect.Effect<MemoryAnswer, StoreFailure, Database> =>
    Match.value(input).pipe(
      Match.when({ unrestrict: true }, ({ project, name, group }) =>
        unrestrictMemory(writer)({ project, name, group }),
      ),
      Match.when({ restoreTo: Match.number }, ({ project, name, group, restoreTo }) =>
        writeMemory(writer)({ project, name, restoreTo, ...groupOf({ project, name, group }) }),
      ),
      Match.orElse(({ project, name, group, reason }) =>
        writeMemory(writer)({
          project,
          name,
          retract: true,
          reason,
          ...groupOf({ project, name, group }),
        }),
      ),
      Effect.andThen(savedMemo(input)),
    );
