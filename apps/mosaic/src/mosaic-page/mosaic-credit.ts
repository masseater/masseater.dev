import { verbatim } from "@masseater.dev/plover";
import {
  Cluster,
  Fullscreen,
  Heading,
  Link,
  Overlay,
  Text,
  MainRegion,
} from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Option } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { AppRoute, SOURCE_URL } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { mosaicTitle } from "#/mosaic/index.ts";

const creditsOf = <Msg>({
  html,
  slug,
  seed,
}: Readonly<{ html: Html.H<Msg>; slug: string; seed: Option.Option<number> }>):
  | HtmlElement<Msg, "a">
  | HtmlElement<Msg, "span"> =>
  Option.match(seed, {
    onNone: () => html.span.children(messages.text("credits")),
    onSome: (found) =>
      Link(html, {
        href: AppRoute.print(AppRoute.Credits({ params: { slug }, search: { seed: found } })),
      }).children(messages.text("credits")),
  });

const MosaicCredit = <Msg>({
  html,
  slug,
  seed,
}: Readonly<{ html: Html.H<Msg>; slug: string; seed: Option.Option<number> }>): HtmlElement<
  Msg,
  "footer"
> => {
  const frame = Overlay(Cluster(html.footer, { justify: "center", gap: "md" }), { at: "bottom" });
  const source = Link(html, { href: SOURCE_URL, external: true }).children(messages.text("source"));
  return Text(frame, { size: "xs", quiet: true, align: "center" }).children(
    html.span.children(messages.text("thumbnailRights")),
    Cluster(html.span, { gap: "md" }).children(creditsOf({ html, slug, seed }), source),
  );
};

/** @stability experimental */
export const MosaicScreen = <Msg>({
  html,
  slug,
  seed,
  body,
}: Readonly<{
  html: Html.H<Msg>;
  slug: string;
  seed: Option.Option<number>;
  body: View.Children<Msg, never>;
}>): HtmlElement<Msg, "main"> => {
  const heading = Heading(html, { level: 1, hidden: true }).children(verbatim(mosaicTitle(slug)));
  return Fullscreen(MainRegion(html)).children(
    heading,
    ...body,
    MosaicCredit({ html, slug, seed }),
  );
};
