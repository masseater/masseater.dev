import { Cluster, Link, Overlay, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Option } from "effect";
import type { Html } from "effect/ui/html";

import { AppRoute, SOURCE_URL } from "#/config/index.ts";
import { messages } from "#/messages.ts";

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

/** @stability experimental */
export const MosaicCredit = <Msg>({
  html,
  slug,
  seed,
}: Readonly<{ html: Html.H<Msg>; slug: string; seed: Option.Option<number> }>): HtmlElement<
  Msg,
  "footer"
> =>
  Text(Overlay(Cluster(html.footer, { justify: "center", gap: "md" }), { at: "bottom" }), {
    size: "xs",
    quiet: true,
    align: "center",
  }).children(
    html.span.children(messages.text("thumbnailRights")),
    Cluster(html.span, { gap: "md" }).children(
      creditsOf({ html, slug, seed }),
      Link(html, { href: SOURCE_URL, external: true }).children(messages.text("source")),
    ),
  );
