import { Array as Arr, Effect, Option } from "effect";

import type { ToolFailure } from "#/api/index.ts";
import type { Database } from "#/db/index.server.ts";
import type { ProfileValue } from "#/memory/index.ts";
import type { Embedder } from "#/trait/index.server.ts";
import { embedTexts, profileTraits } from "#/trait/index.server.ts";

import { userMd } from "./user-md.server.ts";

/** @hime5 watashi-mcp.manage-memory.profile-read.profile-services */
export type ProfileServices = Database | Embedder;

/** @hime5 watashi-mcp.manage-memory.profile-read.related-traits */
type RelatedTraits = Readonly<{ traits: Effect.Success<ReturnType<typeof profileTraits>> }>;

/** @hime5 watashi-mcp.manage-memory.profile-read.whole-profile */
type WholeProfile = Readonly<{ document: string }>;

const nearTopic = (
  input: ProfileValue,
  topic: string,
): Effect.Effect<RelatedTraits, ToolFailure, ProfileServices> =>
  embedTexts([topic]).pipe(
    Effect.map(Arr.head),
    Effect.flatMap((vector) =>
      profileTraits({ scope: Option.fromUndefinedOr(input.scope), topic: vector }).pipe(
        Effect.map((traits) => ({ traits })),
      ),
    ),
  );

export const watashiProfile = (
  input: ProfileValue,
): Effect.Effect<WholeProfile | RelatedTraits, ToolFailure, ProfileServices> =>
  Option.match(Option.fromUndefinedOr(input.topic), {
    onNone: () =>
      userMd(Option.fromUndefinedOr(input.scope)).pipe(Effect.map((document) => ({ document }))),
    onSome: (topic) => nearTopic(input, topic),
  });
