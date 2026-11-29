import { PORTAL_ACTOR } from "@masseater.dev/portal-protocol";
import { Effect } from "effect";

import { LifeReadInput } from "#/entities/life-record/index.ts";
import { MemoryReadInput, MemoryWriteInput } from "#/entities/memory/index.ts";
import {
  profileDocument,
  readMemoryAsOwner,
  writeMemory,
} from "#/features/manage-memory/index.server.ts";
import { routeLifeRead } from "#/features/record-life/index.server.ts";
import type { ToolFailure } from "#/shared/api/index.ts";
import type { Database } from "#/shared/db/index.server.ts";

import { decoded } from "./portal-decode.ts";

const ownerWrite = writeMemory({ actor: PORTAL_ACTOR, owner: true });

export const lifeRead: (input: unknown) => Effect.Effect<unknown, ToolFailure, Database> = (
  input,
) => decoded(LifeReadInput)(input).pipe(Effect.flatMap(routeLifeRead));

export const memoryRead: (input: unknown) => Effect.Effect<unknown, ToolFailure, Database> = (
  input,
) => decoded(MemoryReadInput)(input).pipe(Effect.flatMap(readMemoryAsOwner));

export const memoryWrite: (input: unknown) => Effect.Effect<unknown, ToolFailure, Database> = (
  input,
) => decoded(MemoryWriteInput)(input).pipe(Effect.flatMap(ownerWrite));

export const profile: Effect.Effect<unknown, ToolFailure, Database> = profileDocument;
