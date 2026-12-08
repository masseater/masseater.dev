import { ButtonLink, RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { buttonVariants } from "@r_masseater/react-ui/button-variants";
import { Array, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/shared/config/index.ts";
import { SHARE_TARGETS, shareText } from "#/shared/share-mosaic/lib/share.ts";
import { BrandIcon } from "#/shared/ui/index.ts";

/** @hime5 mosaic.mosaic-actions.regenerate */
const REGENERATE = "再構成";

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
          .attrs({ target: "_blank", rel: "noreferrer", "aria-label": `${target.name}で共有` })
          .children(BrandIcon({ html, path: target.path, fill: "currentColor", size: "small" })),
      ),
    ),
    RouteLink({ html, routes: AppRoute, route: AppRoute.Mosaic({ params: { slug }, search: {} }) })
      .class(buttonVariants({ variant: "outline" }))
      .children(REGENERATE),
  );
};
