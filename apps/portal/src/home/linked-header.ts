import type { verbatim } from "@r_masseater/plover";
import { Link, Text, tones, hrefOf } from "@r_masseater/plover/ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/routes/index.ts";
import type { AppRouteValue } from "#/routes/index.ts";
import { CardHeader } from "#/ui/index.ts";

type LocalizedText = ReturnType<typeof verbatim>;

/** @stability experimental */
export const LinkedHeader = <Msg>({
  html,
  title,
  meta,
  label,
  route,
}: Readonly<{
  html: Html.H<Msg>;
  title: LocalizedText;
  meta?: LocalizedText | undefined;
  label: LocalizedText;
  route: AppRouteValue;
}>): ReturnType<Html.H<Msg>["header"]["attr"]> => {
  const link = Link(html, { href: hrefOf(AppRoute, route), tone: tones().primary });
  return CardHeader({ html, title, meta }).children(Text(link, { size: "sm" }).children(label));
};
