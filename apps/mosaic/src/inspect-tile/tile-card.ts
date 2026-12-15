import { verbatim } from "@masseater.dev/plover";
import {
  Button,
  ButtonLink,
  Cluster,
  Heading,
  Overlay,
  Stack,
  Surface,
  Text,
} from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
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
  const icon = ServiceIcon({ html, service, size: "md" });
  const shownName = verbatim(name);
  const shownArtist = verbatim(artist);
  const watchOn = messages.text("watchOn", { service });
  const close = messages.text("close");
  return Overlay(Surface(html.aside, { padding: "md", gap: "sm" }), {
    at: "bottom-end",
    width: "sm",
  }).children(
    TileCrop({ html, crop }),
    Stack(html.div, { gap: "xs" }).children(
      Heading(html, { level: 2, size: "sm" }).children(shownName),
      Text(html.p, { size: "sm", quiet: true }).children(shownArtist),
    ),
    Cluster(html.div, { gap: "sm" }).children(
      ButtonLink(html, { href: url, variant: "outline", size: "icon" })
        .attrs({
          target: "_blank",
          rel: "noreferrer",
          "aria-label": watchOn,
        })
        .children(icon),
      Button(html, { variant: "outline", onPress: onClose }).children(close),
    ),
  );
};
