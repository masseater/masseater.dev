import { Command } from "@effect/ui";
import { Duration, Effect, Schema } from "effect";

import { ProfileMessage } from "./profile-message.ts";

const TEXT = { copied: "コピーした", failed: "コピーできなかった" } as const;

const SHOWN_SECONDS = 2;

const SHOWN = Duration.seconds(SHOWN_SECONDS);

/** @stability experimental */
export const CopyProfile = Command.make(
  "CopyProfile",
  { args: { markdown: Schema.String } },
  ({ markdown }) =>
    Effect.tryPromise({
      try: () => navigator.clipboard.writeText(markdown),
      catch: () => TEXT.failed,
    }).pipe(
      Effect.match({
        onSuccess: () => ProfileMessage.CompletedCopyProfile({ text: TEXT.copied }),
        onFailure: (text) => ProfileMessage.CompletedCopyProfile({ text }),
      }),
    ),
);

/** @stability experimental */
export const WaitBeforeClear = Command.make(
  "WaitBeforeClear",
  { args: { turn: Schema.Int } },
  ({ turn }) =>
    Effect.sleep(SHOWN).pipe(Effect.as(ProfileMessage.CompletedWaitBeforeClear({ turn }))),
);
