import { Icon } from "@masseater.dev/plover/ui";
import type { SvgIconElement } from "@masseater.dev/plover/ui";
import { Option, Record } from "effect";
import type { Html } from "effect/ui/html";
import { siNiconico, siYoutube } from "simple-icons";
import type { SimpleIcon } from "simple-icons";

/** @hime5 mosaic.service-icon.icons */
const ICONS: Readonly<Record<string, SimpleIcon>> = {
  YouTube: siYoutube,
  ニコニコ: siNiconico,
};

/** @hime5 mosaic.service-icon.size */
type IconSize = "md" | undefined;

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
  size?: IconSize;
}>): SvgIconElement<Msg> =>
  Icon(html, { node: [["path", { d: path, fill, stroke: "none" }]], size });

/** @stability experimental */
export const ServiceIcon = <Msg>({
  html,
  service,
  size,
}: Readonly<{ html: Html.H<Msg>; service: string; size?: IconSize }>):
  | SvgIconElement<Msg>
  | string =>
  Option.match(Record.get(ICONS, service), {
    onNone: () => service,
    onSome: (icon) => BrandIcon({ html, path: icon.path, fill: `#${icon.hex}`, size }),
  });
