import type { Html } from "@effect/ui/html";

import type { SloppediaConfig } from "#/shared/config/index.ts";

/** @stability experimental */
export type WikiView<Msg> = Readonly<{ html: Html.H<Msg>; config: SloppediaConfig }>;
