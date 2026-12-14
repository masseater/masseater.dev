import { Button, ButtonLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import type { TileCrop as Crop, TileList } from "#/mosaic/index.ts";
import { ServiceIcon } from "#/ui/index.ts";

import { TileCrop } from "./tile-crop.ts";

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
  const shownName = verbatim(name);
  const shownArtist = verbatim(artist);
  const watchOn = messages.text("watchOn", { service });
  const close = messages.text("close");
  return html.aside
    .class(
      "bg-background/90 absolute end-4 bottom-4 start-4 flex flex-col gap-3 rounded-lg border p-4 shadow-lg backdrop-blur sm:start-auto sm:w-80",
    )
    .children(
      TileCrop({ html, crop }),
      html.div
        .class("flex flex-col gap-1")
        .children(
          html.h2.class("text-base leading-snug font-bold").children(shownName),
          html.p.class("text-muted-foreground text-sm").children(shownArtist),
        ),
      html.div.class("flex gap-2").children(
        ButtonLink({ html, href: url, variant: "outline", size: "icon" })
          .attrs({
            target: "_blank",
            rel: "noreferrer",
            "aria-label": watchOn,
          })
          .children(icon),
        Button({ html, variant: "outline", onPress: onClose }).children(close),
      ),
    );
};
