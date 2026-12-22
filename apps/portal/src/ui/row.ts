import type { verbatim } from "@r_masseater/plover";
import { Split, Stack, Text } from "@r_masseater/plover/ui";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

type LocalizedText = ReturnType<typeof verbatim>;

/** @stability experimental */
export const Row = <Msg>({
  html,
  lead,
  children,
}: Readonly<{
  html: Html.H<Msg>;
  lead: LocalizedText;
  children: View.Children<Msg, never>;
}>): ReturnType<Html.H<Msg>["li"]["attr"]> =>
  Split(html.li, { gap: "md", width: "xs" }).children(
    Text(html.div, { size: "sm", quiet: true, numeric: true }).children(lead),
    Stack(html.div, { gap: "xs" }).children(...children),
  );
