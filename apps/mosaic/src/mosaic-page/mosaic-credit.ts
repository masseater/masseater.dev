import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option } from "effect";
import type { Html } from "effect/ui/html";

import { AppRoute, SOURCE_URL } from "#/config/index.ts";
import { messages } from "#/messages.ts";

/** @hime5 mosaic.mosaic-credit.link */
const LINK = "pointer-events-auto underline underline-offset-2";

const creditsOf = <Msg>({
  html,
  slug,
  seed,
}: Readonly<{ html: Html.H<Msg>; slug: string; seed: Option.Option<number> }>):
  | HtmlElement<Msg, "a">
  | HtmlElement<Msg, "span"> =>
  Option.match(seed, {
    onNone: () => html.span.class("pointer-events-auto").children(messages.text("credits")),
    onSome: (found) =>
      RouteLink({
        html,
        routes: AppRoute,
        route: AppRoute.Credits({ params: { slug }, search: { seed: found } }),
      })
        .class(LINK)
        .children(messages.text("credits")),
  });

/** @stability experimental */
export const MosaicCredit = <Msg>({
  html,
  slug,
  seed,
}: Readonly<{ html: Html.H<Msg>; slug: string; seed: Option.Option<number> }>): HtmlElement<
  Msg,
  "footer"
> => {
  const rights = messages.text("thumbnailRights");
  const source = messages.text("source");
  return html.footer
    .class(
      "text-muted-foreground pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-x-4 gap-y-1 px-4 py-3 text-center text-xs sm:flex-row sm:justify-center",
    )
    .children(
      html.span.class("pointer-events-auto").children(rights),
      html.span
        .class("flex gap-4")
        .children(
          creditsOf({ html, slug, seed }),
          html.a
            .class(LINK)
            .attrs({ href: SOURCE_URL, target: "_blank", rel: "noreferrer" })
            .children(source),
        ),
    );
};
