import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { DawStage } from "#/pages/song/model/daw-stage.ts";

/** @stability experimental */
export const SongView = <Msg>({
  html,
  slug,
}: Readonly<{ html: Html.H<Msg>; slug: string }>): HtmlElement<Msg, "main"> =>
  html.main.class("min-h-dvh").onMount(DawStage({ slug }));
