import { Array as Arr, Effect, Option } from "effect";

import type { ToolFailure } from "#/api/index.ts";
import type { Database } from "#/db/index.server.ts";
import type { Body } from "#/life-record/index.ts";
import type { ProfileValue } from "#/memory/index.ts";
import type { Embedder } from "#/trait/index.server.ts";
import { embedTexts, profileTraits } from "#/trait/index.server.ts";

import { userMd } from "./profile-document.server.ts";

/** @hime5 watashi-mcp.manage-memory.profile-read.profile-services */
export type ProfileServices = Database | Embedder;

const nearTopic = (
  input: ProfileValue,
  topic: string,
): Effect.Effect<Body, ToolFailure, ProfileServices> =>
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
): Effect.Effect<Body, ToolFailure, ProfileServices> =>
  Option.match(Option.fromUndefinedOr(input.topic), {
    onNone: () =>
      userMd(Option.fromUndefinedOr(input.scope)).pipe(Effect.map((document) => ({ document }))),
    onSome: (topic) => nearTopic(input, topic),
  });
