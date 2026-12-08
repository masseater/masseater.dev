import { PORTAL_ACTOR } from "@masseater.dev/portal-protocol";
import { Effect } from "effect";

import type { ToolFailure } from "#/api/index.ts";
import type { Database } from "#/db/index.server.ts";
import { LifeReadInput } from "#/life-record/index.ts";
import { profileDocument, readMemoryAsOwner, writeMemory } from "#/manage-memory/index.server.ts";
import { MemoryReadInput, MemoryWriteInput } from "#/memory/index.ts";
import { routeLifeRead } from "#/record-life/index.server.ts";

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

/** @hime5 watashi-mcp.portal-operations.server.profile */
export const profile: Effect.Effect<unknown, ToolFailure, Database> = profileDocument;
