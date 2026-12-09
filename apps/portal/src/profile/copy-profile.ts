import { Duration, Effect, Schema } from "effect";
import { Command } from "effect/ui";

import { ProfileMessage } from "./profile-message.ts";

/** @hime5 portal.copy-profile.text */
const TEXT = { copied: "コピーした", failed: "コピーできなかった" } as const;

/** @hime5 portal.copy-profile.shown-seconds */
const SHOWN_SECONDS = 2;

/** @hime5 portal.copy-profile.shown */
const SHOWN = Duration.seconds(SHOWN_SECONDS);

/**
 * @hime5 portal.copy-profile.copy-profile
 * @stability experimental
 */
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

/**
 * @hime5 portal.copy-profile.wait-before-clear
 * @stability experimental
 */
export const WaitBeforeClear = Command.make(
  "WaitBeforeClear",
  { args: { turn: Schema.Int } },
  ({ turn }) =>
    Effect.sleep(SHOWN).pipe(Effect.as(ProfileMessage.CompletedWaitBeforeClear({ turn }))),
);
