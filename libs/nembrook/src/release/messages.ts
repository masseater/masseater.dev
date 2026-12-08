import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import type { Html } from "effect/ui/html";

import { ProjectSchema } from "#/project/index.ts";

/** @stability experimental */
export const ReleasePageProps = Schema.Struct({ project: ProjectSchema });

/** @stability experimental */
export const ReleasePageModel = Schema.Struct({ selected: Schema.String });

/** @hime5 nembrook.release.messages.id */
const ID = { id: Schema.String } as const;

/** @stability experimental */
export const ReleasePageMessage = UiSchema.TaggedEnum({
  ClickedAskRelease: {},
  ClickedVersion: ID,
  ClickedPlayRelease: ID,
});

/** @stability experimental */
export type ReleaseMessage = typeof ReleasePageMessage.Type;

/** @stability experimental */
export type Markup = Html.H<ReleaseMessage>;

/** @hime5 nembrook.release.messages.release */
export const RELEASE = "release";

export const releasePlayId = (id: string): string => `rel:${id}`;
