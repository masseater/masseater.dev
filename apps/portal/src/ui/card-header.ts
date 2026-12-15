import type { LocalizedText } from "@masseater.dev/plover";
import { Cluster, Heading, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const CardHeader = <Msg>({
  html,
  title,
  meta,
}: Readonly<{
  html: Html.H<Msg>;
  title: LocalizedText;
  meta?: LocalizedText | undefined;
}>): HtmlElement<Msg, "header"> =>
  Cluster(html.header, { gap: "sm", justify: "between" }).children(
    Heading(html, { level: 2, size: "md" }).children(title),
    meta && Text(html.p, { size: "xs", quiet: true }).children(meta),
  );
