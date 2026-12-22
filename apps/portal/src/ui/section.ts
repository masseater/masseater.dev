import type { verbatim } from "@r_masseater/plover";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { CardHeader } from "./card-header.ts";
import { Card } from "./card.ts";

type LocalizedText = ReturnType<typeof verbatim>;

/** @stability experimental */
export const Section = <Msg>({
  html,
  title,
  meta,
  children,
}: Readonly<{
  html: Html.H<Msg>;
  title: LocalizedText;
  meta?: LocalizedText | undefined;
  children: View.Children<Msg, never>;
}>): ReturnType<Html.H<Msg>["section"]["attr"]> =>
  Card(html).children(CardHeader({ html, title, meta }), ...children);
