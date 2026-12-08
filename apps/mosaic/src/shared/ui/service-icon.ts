import type { SvgIconElement } from "@masseater.dev/effect-ui";
import { Option, Record } from "effect";
import type { Html } from "effect/ui/html";
import { siNiconico, siYoutube } from "simple-icons";
import type { SimpleIcon } from "simple-icons";

/** @hime5 mosaic.service-icon.icons */
const ICONS: Readonly<Record<string, SimpleIcon>> = {
  YouTube: siYoutube,
  ニコニコ: siNiconico,
};

/** @hime5 mosaic.service-icon.sizes */
const SIZES = { small: "size-4", medium: "size-5" } as const;

/** @stability experimental */
export const BrandIcon = <Msg>({
  html,
  path,
  fill,
  size,
}: Readonly<{
  html: Html.H<Msg>;
  path: string;
  fill: string;
  size: keyof typeof SIZES;
}>): SvgIconElement<Msg> =>
  html.svg
    .class(SIZES[size])
    .attrs({ viewBox: "0 0 24 24", "aria-hidden": "true" })
    .children(html.path.attr("d", path).attr("fill", fill));

/** @stability experimental */
export const ServiceIcon = <Msg>({
  html,
  service,
  size,
}: Readonly<{ html: Html.H<Msg>; service: string; size: keyof typeof SIZES }>):
  | SvgIconElement<Msg>
  | string =>
  Option.match(Record.get(ICONS, service), {
    onNone: () => service,
    onSome: (icon) => BrandIcon({ html, path: icon.path, fill: `#${icon.hex}`, size }),
  });
