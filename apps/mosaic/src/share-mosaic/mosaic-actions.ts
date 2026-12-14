import { ButtonLink, RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { buttonVariants } from "@r_masseater/react-ui/button-variants";
import { Array, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { SHARE_TARGETS, shareText } from "#/share-mosaic/share.ts";
import { BrandIcon } from "#/ui/index.ts";

/** @stability experimental */
export const MosaicActions = <Msg>({
  html,
  slug,
  seed,
}: Readonly<{ html: Html.H<Msg>; slug: string; seed: number }>): HtmlElement<Msg, "div"> => {
  const text = shareText({ slug, seed });
  return html.div.class("flex shrink-0 gap-2").children(
    pipe(
      SHARE_TARGETS,
      Array.map((target) =>
        ButtonLink({ html, href: target.href(text), variant: "outline", size: "icon" })
          .key(target.name)
          .attrs({
            target: "_blank",
            rel: "noreferrer",
            "aria-label": messages.text("shareOn", { service: target.name }),
          })
          .children(BrandIcon({ html, path: target.path, fill: "currentColor", size: "small" })),
      ),
    ),
    RouteLink({ html, routes: AppRoute, route: AppRoute.Mosaic({ params: { slug }, search: {} }) })
      .class(buttonVariants({ variant: "outline" }))
      .children(messages.text("regenerate")),
  );
};
