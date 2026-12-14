import { ButtonLink, Cluster } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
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
  const shares = pipe(
    SHARE_TARGETS,
    Array.map((target) => {
      const icon = BrandIcon({ html, path: target.path, fill: "currentColor" });
      return ButtonLink(html, { href: target.href(text), variant: "outline", size: "icon" })
        .key(target.name)
        .attrs({
          target: "_blank",
          rel: "noreferrer",
          "aria-label": messages.text("shareOn", { service: target.name }),
        })
        .children(icon);
    }),
  );
  const again = AppRoute.print(AppRoute.Mosaic({ params: { slug }, search: {} }));
  return Cluster(html.div, { gap: "sm", nowrap: true }).children(
    shares,
    ButtonLink(html, { href: again, variant: "outline" }).children(messages.text("regenerate")),
  );
};
