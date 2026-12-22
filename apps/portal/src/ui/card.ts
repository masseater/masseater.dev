import { Stack, Surface } from "@r_masseater/plover/ui";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const Card = <Msg>(html: Html.H<Msg>): ReturnType<Html.H<Msg>["section"]["attr"]> =>
  Stack(Surface(html.section, { padding: "lg" }), { gap: "md" });
