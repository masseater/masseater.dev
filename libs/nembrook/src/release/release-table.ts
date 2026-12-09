import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Boolean as Bool, Option, String as Str, pipe } from "effect";

import { jst, signed } from "#/format.ts";
import { PlayButton } from "#/preview-audio/index.ts";
import type { AnyPlayback } from "#/preview-audio/index.ts";
import type { Release } from "#/project/index.ts";
import { ReleasePageMessage, releasePlayId } from "#/release/messages.ts";
import type { Markup, ReleaseMessage } from "#/release/messages.ts";
import { hasChecks } from "#/release/releases.ts";

/** @hime5 nembrook.release-table.heads */
const HEADS = ["版", "書き出し", "通った検査", "音量"] as const;

/** @hime5 nembrook.release-table.actions */
const ACTIONS = "操作";

/** @hime5 nembrook.release-table.compare */
const COMPARE = "原曲と見比べる";

/** @hime5 nembrook.release-table.secure */
const SECURE = "https://";

/**
 * @stability experimental
 * @hime5 nembrook.release.release-table.listing
 */
export interface Listing {
  readonly html: Markup;
  readonly playback: AnyPlayback;
  readonly releases: readonly Release[];
  readonly shown: Option.Option<Release>;
}

const Version = (html: Markup, release: Release): HtmlElement<ReleaseMessage, "th"> => {
  const open = html.button
    .class("link")
    .attr("type", "button")
    .on("click", ReleasePageMessage.ClickedVersion({ id: release.id }))
    .children(release.version);
  return html.th.attr("scope", "row").children(
    Bool.match(hasChecks(release), {
      onFalse: () => release.version,
      onTrue: () => open,
    }),
  );
};

const Acts = ({ html, playback }: Listing, release: Release): HtmlElement<ReleaseMessage, "td"> => {
  const play = PlayButton({
    html,
    playback,
    id: releasePlayId(release.id),
    label: `${release.version} を聴く`,
    text: Option.none(),
    onPress: ReleasePageMessage.ClickedPlayRelease({ id: release.id }),
  });
  const compare = pipe(
    Option.fromNullishOr(release.check),
    Option.filter(Str.startsWith(SECURE)),
    Option.map((href) =>
      html.a.class("btn").attrs({ href, target: "_blank", rel: "noopener" }).children(COMPARE),
    ),
    Option.toArray,
  );
  return html.td(html.div.class("acts").children(play, compare));
};

const Line = (listing: Listing, release: Release): HtmlElement<ReleaseMessage, "tr"> => {
  const { html, shown } = listing;
  const current = Option.exists(shown, (found) => found.id === release.id);
  const loudness = pipe(
    Option.fromNullishOr(release.lufs),
    Option.map((lufs) => `${signed(lufs)} LUFS`),
    Option.getOrElse(() => ""),
  );
  return html.tr
    .key(release.id)
    .class(current && "sel")
    .children(
      Version(html, release),
      html.td.class("m").children(jst(release.exported)),
      html.td.class("m").children(release.gates ?? ""),
      html.td.class("m").children(loudness),
      Acts(listing, release),
    );
};

/** @stability experimental */
export const ReleaseTable = (listing: Listing): HtmlElement<ReleaseMessage, "div"> => {
  const { html, releases } = listing;
  const heads = pipe(
    HEADS,
    Arr.map((head) => html.th.key(head).attr("scope", "col").children(head)),
  );
  const actions = html.th.attr("scope", "col").children(html.span.class("sr").children(ACTIONS));
  const lines = pipe(
    releases,
    Arr.map((release) => Line(listing, release)),
  );
  const table = html.table
    .class("rel")
    .children(html.thead(html.tr(heads, actions)), html.tbody(lines));
  return html.div.class("scroll").children(table);
};

/** @stability experimental */
export const Checks = ({
  html,
  release,
}: Readonly<{ html: Markup; release: Release }>): HtmlElement<ReleaseMessage, "section"> => {
  const items = pipe(
    release.checks ?? [],
    Arr.map(({ label, value }) => html.div.key(label).children(html.dt(label), html.dd(value))),
  );
  return html.section
    .class("checks")
    .children(html.h2(`${release.version} の検査`), html.dl(items));
};
