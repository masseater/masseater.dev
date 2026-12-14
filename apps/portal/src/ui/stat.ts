import type { LocalizedText } from "@masseater.dev/plover";
import { Cluster, Heading, Stack, Surface, Text } from "@masseater.dev/plover/ui";
import type { HeadingElement, HtmlElement } from "@masseater.dev/plover/ui";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

/** @hime5 portal.ui.stat.tone */
export type Tone = "income" | "expense" | "plain";

/** @stability experimental */
export const Stat = <Msg>({
  html,
  label,
  value,
  unit,
  tone = "plain",
  note = [],
}: Readonly<{
  html: Html.H<Msg>;
  label: LocalizedText;
  value: LocalizedText;
  unit?: LocalizedText;
  tone?: Tone;
  note?: View.Children<Msg, never>;
}>): HtmlElement<Msg, "section"> => {
  const heading = Heading(html, { level: 2, size: "sm" });
  const amount = Text(html.span, {
    size: "xl",
    bold: true,
    numeric: true,
    ...(tone !== "plain" && { tone }),
  }).children(value);
  return Stack(Surface(html.section, { padding: "lg" }), { gap: "sm" }).children(
    Text<HeadingElement<Msg>>(heading, { quiet: true }).children(label),
    Cluster(html.p, { gap: "xs", align: "baseline" }).children(
      amount,
      unit && Text(html.span, { size: "sm", quiet: true }).children(unit),
    ),
    Text(html.div, { size: "sm", quiet: true }).children(...note),
  );
};
