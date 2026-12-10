import { Icon } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";
import { Trash2, User } from "lucide";

import { Asked } from "#/ask-claude/index.ts";
import { ExplorePageMessage, IDEA } from "#/explore/messages.ts";
import type { ExploreMessage, ExploreModel, Markup } from "#/explore/messages.ts";
import { openRequest } from "#/project/index.ts";
import type { Idea, Request } from "#/project/index.ts";

/** @hime5 nembrook.ideas.copy */
const COPY = {
  idea: "自分のアイデア",
  add: "候補に加える",
  ask: "Claude に渡す",
  drop: "この案を消す",
} as const;

/**
 * @stability experimental
 * @hime5 nembrook.explore.ideas.notes
 */
export interface Notes {
  readonly html: Markup;
  readonly ideas: readonly Idea[];
  readonly requests: readonly Request[];
}

/** @stability experimental */
export const DropIdea = ({
  html,
  id,
}: Readonly<{ html: Markup; id: string }>): HtmlElement<ExploreMessage, "button"> =>
  html.button
    .class("btn ico")
    .attrs({ type: "button", "aria-label": COPY.drop })
    .on("click", ExplorePageMessage.ClickedDropIdea({ id }))
    .children(Icon({ html, node: Trash2 }));

/** @stability experimental */
export const IdeaForm = ({
  html,
  model,
}: Readonly<{ html: Markup; model: ExploreModel }>): HtmlElement<ExploreMessage, "form"> => {
  const input = html.input
    .attrs({ id: "idea", type: "text" })
    .value(model.idea)
    .disabled(model.busy)
    .on("input", ({ value }) => ExplorePageMessage.UpdatedIdea({ value }));
  const field = html.div
    .class("grow wide")
    .children(html.label.class("cap").attr("for", "idea").children(COPY.idea), input);
  const submit = html.button
    .class("btn")
    .attr("type", "submit")
    .disabled(model.busy)
    .children(COPY.add);
  return html.form
    .class("row end")
    .on("submit", ExplorePageMessage.SubmittedIdea())
    .children(field, submit);
};

const Note = ({ html, requests }: Notes, idea: Idea): HtmlElement<ExploreMessage, "li"> => {
  const asked = openRequest({ requests, kind: IDEA, ref: Option.some(idea.id) });
  const ask = html.button
    .class("btn")
    .attr("type", "button")
    .on("click", ExplorePageMessage.ClickedAskIdea({ id: idea.id, text: idea.text }))
    .children(COPY.ask);
  const state = Option.match(asked, {
    onNone: () => ask,
    onSome: (request) => Asked({ html, request }),
  });
  const acts = html.span.class("acts").children(state, DropIdea({ html, id: idea.id }));
  return html.li.key(idea.id).children(html.span(Icon({ html, node: User }), idea.text), acts);
};

/** @stability experimental */
export const IdeaNotes = (notes: Notes): HtmlElement<ExploreMessage, "ul"> => {
  const items = pipe(
    notes.ideas,
    Arr.filter((idea) => idea.kind === "text"),
    Arr.map((idea) => Note(notes, idea)),
  );
  return notes.html.ul.class("notes").attr("data-ask", IDEA).children(items);
};
