import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option } from "effect";
import type { Html } from "effect/ui/html";

import type { PersonDetail } from "#/shared/catalog-views/index.ts";
import { SongLink } from "#/shared/song/index.ts";
import { Badge, Cell, Row } from "#/shared/ui/index.ts";
import type { HtmlRow } from "#/shared/ui/index.ts";
import { VideoLink } from "#/shared/video/index.ts";

/** @hime5 med-db.credit-row.role-label */
const ROLE_LABEL = { audio: "音声", video: "映像", other: "その他" } as const;

/** @hime5 med-db.credit-row.role-variant */
const ROLE_VARIANT = { audio: "cyan", video: "pink", other: "secondary" } as const;

/** @stability experimental */
export type Credit = PersonDetail["credits"][number];

const songCell = <Msg>(html: Html.H<Msg>, part: Credit["part"]): HtmlElement<Msg, "td"> =>
  Cell(html, "default").children(
    Option.match(Option.fromNullOr(part.song), {
      onNone: () => part.label ?? "",
      onSome: (song) => SongLink(html, song),
    }),
  );

/** @stability experimental */
export const creditRow = <Msg>(html: Html.H<Msg>, { role, part }: Credit): HtmlRow<Msg> => {
  const badge = Badge(html, ROLE_VARIANT[role]).children(ROLE_LABEL[role]);
  return Row(html)
    .key(`${part.id.toString()}-${role}`)
    .children(
      Cell(html, "default").children(VideoLink(html, part.video)),
      Cell(html, "number").children(part.position.toString()),
      songCell(html, part),
      Cell(html, "default").children(badge),
    );
};
