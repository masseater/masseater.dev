import { verbatim } from "@masseater.dev/plover";
import { Image } from "@masseater.dev/plover/ui";
import type { VoidHtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import type { Picture } from "#/extraction/index.ts";

/** @stability experimental */
export const PicturePreview = <Msg>({
  html,
  picture,
}: Readonly<{ html: Html.H<Msg>; picture: Picture }>): VoidHtmlElement<Msg, "img"> =>
  Image(html, { src: picture.url, alt: verbatim(picture.name), frame: true, priority: "high" });
