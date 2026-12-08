import { Button, ButtonLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import type { TileCrop as Crop, TileList } from "#/shared/mosaic/index.ts";
import { ServiceIcon } from "#/shared/ui/index.ts";

import { TileCrop } from "./tile-crop.ts";

/** @hime5 mosaic.tile-card.close */
const CLOSE = "閉じる";

/** @stability experimental */
export const TileCard = <Msg>({
  html,
  tile,
  crop,
  onClose,
}: Readonly<{
  html: Html.H<Msg>;
  tile: TileList[number];
  crop: Crop;
  onClose: Msg;
}>): HtmlElement<Msg, "aside"> => {
  const [, name, artist, url, service] = tile;
  const icon = ServiceIcon({ html, service, size: "medium" });
  return html.aside
    .class(
      "bg-background/90 absolute right-4 bottom-4 left-4 flex flex-col gap-3 rounded-lg border p-4 shadow-lg backdrop-blur sm:left-auto sm:w-80",
    )
    .children(
      TileCrop({ html, crop }),
      html.div
        .class("flex flex-col gap-1")
        .children(
          html.h2.class("text-base leading-snug font-bold").children(name),
          html.p.class("text-muted-foreground text-sm").children(artist),
        ),
      html.div.class("flex gap-2").children(
        ButtonLink({ html, href: url, variant: "outline", size: "icon" })
          .attrs({
            target: "_blank",
            rel: "noreferrer",
            "aria-label": `${service}で見る`,
          })
          .children(icon),
        Button({ html, variant: "outline", onPress: onClose }).children(CLOSE),
      ),
    );
};
