import { Effect } from "effect";

import { correct } from "#/shared/correct-transcript/index.ts";
import type { runners } from "#/shared/lib/runners.ts";
import { research } from "#/shared/research-leads/index.ts";

/** @internal */
export type Assisting = Readonly<
  Pick<Effect.Success<typeof runners>, "correcting" | "researching">
>;

/** @internal */
export const assistWith = ({ correcting, researching }: Assisting): Effect.Effect<void> =>
  Effect.sync(() => {
    correcting(correct(), { onlyIfMissing: true });
    researching(research(), { onlyIfMissing: true });
  });
