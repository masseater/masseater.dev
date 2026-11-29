import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { SongsPageMessage } from "#/pages/songs/model/messages.ts";
import type { SongsMessage } from "#/pages/songs/model/messages.ts";

const COPY = {
  link: "YouTube かニコニコのリンク",
  add: "曲を追加",
  invalid: "YouTube かニコニコのリンクを入れてください",
} as const;

/** @stability experimental */
export const LinkForm = ({
  html,
  link,
  invalid,
  ask,
}: Readonly<{
  html: Html.H<SongsMessage>;
  link: string;
  invalid: boolean;
  ask: string;
}>): HtmlElement<SongsMessage, "form"> => {
  const input = html.input
    .attrs({ id: "link", type: "url" })
    .value(link)
    .on("input", ({ value }) => SongsPageMessage.UpdatedLink({ value }));
  const field = html.div
    .class("grow")
    .children(
      html.label.class("cap").attr("for", "link").children(COPY.link),
      input,
      invalid && html.p.class("cap bad").attr("role", "alert").children(COPY.invalid),
    );
  return html.form
    .class("row end")
    .attr("data-ask", ask)
    .on("submit", SongsPageMessage.SubmittedLink())
    .children(field, html.button.class("btn").attr("type", "submit").children(COPY.add));
};
