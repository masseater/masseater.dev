import type { verbatim } from "@r_masseater/plover";
import { Cluster, Heading, Text } from "@r_masseater/plover/ui";
import type { Html } from "effect/ui/html";

type LocalizedText = ReturnType<typeof verbatim>;

/** @stability experimental */
export const CardHeader = <Msg>({
  html,
  title,
  meta,
}: Readonly<{
  html: Html.H<Msg>;
  title: LocalizedText;
  meta?: LocalizedText | undefined;
}>): ReturnType<Html.H<Msg>["header"]["attr"]> =>
  Cluster(html.header, { gap: "sm", justify: "between" }).children(
    Heading(html, { level: 2, size: "md" }).children(title),
    meta && Text(html.p, { size: "xs", quiet: true }).children(meta),
  );
