import { Button } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { shownTime } from "#/model/index.ts";
import { Row, RowList, Section, TagList } from "#/ui/index.ts";
import { ChangeMemo, RetractedNote } from "#/watashi/index.ts";
import type { MemoValue, RevisionValue } from "#/watashi/index.ts";

import { MemoMessage } from "./memo-message.ts";
import type { MemoMessageValue } from "./memo-message.ts";

/** @hime5 portal.memo.memo-article.entries */
type Entries = readonly (readonly [string, string])[];

/** @hime5 portal.memo-article.field */
const FIELD =
  "border-input focus-visible:ring-ring w-full rounded-md border bg-white px-3 py-2 outline-hidden focus-visible:ring-2";

const entryOf = (entries: Entries, name: string): string =>
  pipe(
    Arr.findFirst(entries, ([key]) => key === name),
    Option.map(([, value]) => value),
    Option.getOrElse(() => ""),
  );

const FailedNote = (
  html: Html.H<MemoMessageValue>,
  failure: Option.Option<string>,
): HtmlElement<MemoMessageValue, "p"> | null =>
  pipe(
    failure,
    Option.map((text) =>
      html.p.class("text-destructive text-sm").attr("role", "alert").children(text),
    ),
    Option.getOrNull,
  );

const Editor = ({
  html,
  memo,
  failure,
}: Readonly<{
  html: Html.H<MemoMessageValue>;
  memo: MemoValue;
  failure: Option.Option<string>;
}>): HtmlElement<MemoMessageValue, "form"> =>
  html.form
    .key(memo.content)
    .class("flex flex-col gap-4")
    .on("submit", ({ entries }) =>
      MemoMessage.SubmittedMemoForm({
        description: entryOf(entries, "description"),
        content: entryOf(entries, "content"),
      }),
    )
    .children(
      html.input
        .class(FIELD, "text-sm")
        .attrs({
          "aria-label": messages.text("memoArticleDescription"),
          name: "description",
          required: "",
        })
        .value(memo.description),
      html.textarea
        .class(FIELD, "field-sizing-content min-h-60 font-mono text-sm leading-relaxed")
        .attrs({ "aria-label": messages.text("memoArticleContent"), name: "content", required: "" })
        .value(memo.content),
      FailedNote(html, failure),
      Button({ html })
        .class("self-end")
        .attr("type", "submit")
        .disabled(html.isRunning(ChangeMemo))
        .children(messages.text("memoArticleSave")),
    );

const RetractForm = (html: Html.H<MemoMessageValue>): HtmlElement<MemoMessageValue, "form"> =>
  html.form
    .class("flex items-center gap-2")
    .on("submit", ({ entries }) =>
      MemoMessage.SubmittedRetractForm({ reason: entryOf(entries, "reason") }),
    )
    .children(
      html.input
        .class(
          "border-input focus-visible:ring-ring h-10 min-w-0 flex-1 rounded-md border bg-white px-3 text-sm outline-hidden focus-visible:ring-2",
        )
        .attrs({
          "aria-label": messages.text("memoArticleReason"),
          name: "reason",
          placeholder: messages.text("memoArticleReason"),
          required: "",
        }),
      Button({ html, variant: "destructive" })
        .attr("type", "submit")
        .disabled(html.isRunning(ChangeMemo))
        .children(messages.text("memoArticleRetract")),
    );

const Retract = ({
  html,
  memo,
}: Readonly<{ html: Html.H<MemoMessageValue>; memo: MemoValue }>): HtmlElement<
  MemoMessageValue,
  "form"
> | null =>
  pipe(
    Option.liftPredicate(html, () => Option.isNone(Option.fromUndefinedOr(memo.retracted))),
    Option.map(RetractForm),
    Option.getOrNull,
  );

const leadOf = (revision: RevisionValue): LocalizedText =>
  messages.text("revisionLead", {
    time: verbatim(shownTime(revision.at)),
    rev: revision.rev,
    op: verbatim(revision.op),
    actor: verbatim(revision.actor),
  });

const RevisionRow = ({
  html,
  revision,
}: Readonly<{ html: Html.H<MemoMessageValue>; revision: RevisionValue }>): HtmlElement<
  MemoMessageValue,
  "li"
> => {
  const summary = html.summary
    .class("text-muted-foreground cursor-pointer text-xs")
    .children(messages.text("memoArticleShown"));
  const content = html.pre
    .class("text-foreground mt-2 text-xs leading-relaxed break-words whitespace-pre-wrap")
    .children(verbatim(revision.body.content ?? ""));
  return Row({
    html,
    lead: leadOf(revision),
    children: [
      html.p
        .class("text-muted-foreground text-sm")
        .children(verbatim(revision.body.description ?? "")),
      html.details.children(summary, content),
      Button({
        html,
        variant: "outline",
        size: "sm",
        onPress: MemoMessage.ClickedRestore({ rev: revision.rev }),
      })
        .class("self-start")
        .attr("type", "button")
        .disabled(html.isRunning(ChangeMemo))
        .children(messages.text("memoArticleRestore")),
    ],
  }).key(String(revision.rev));
};

const MemoHeader = ({
  html,
  memo,
}: Readonly<{ html: Html.H<MemoMessageValue>; memo: MemoValue }>): HtmlElement<
  MemoMessageValue,
  "header"
> => {
  const project = html.p
    .class("text-muted-foreground text-xs")
    .attr("translate", "no")
    .children(verbatim(memo.project));
  const title = html.h1
    .class("text-std-24B-150 break-words")
    .attr("translate", "no")
    .children(verbatim(memo.name));
  return html.header
    .class("flex flex-col gap-2")
    .children(
      project,
      title,
      TagList({ html, tags: memo.evidence }),
      RetractedNote({ html, memo }),
    );
};

const revisionRows = ({
  html,
  revisions,
}: Readonly<{
  html: Html.H<MemoMessageValue>;
  revisions: readonly RevisionValue[];
}>): readonly HtmlElement<MemoMessageValue, "li">[] =>
  pipe(
    revisions,
    Arr.map((revision) => RevisionRow({ html, revision })),
  );

/** @stability experimental */
export const MemoArticle = ({
  html,
  memo,
  revisions,
  failure,
}: Readonly<{
  html: Html.H<MemoMessageValue>;
  memo: MemoValue;
  revisions: readonly RevisionValue[];
  failure: Option.Option<string>;
}>): HtmlElement<MemoMessageValue, "div"> => {
  const history = RowList({ html, label: messages.text("memoArticleHistory") }).children(
    revisionRows({ html, revisions }),
  );
  return html.div.class("grid items-start gap-5 xl:grid-cols-3").children(
    html.article
      .class("bg-card flex min-w-0 flex-col gap-6 rounded-xl border p-5 sm:p-6 xl:col-span-2")
      .children(
        MemoHeader({ html, memo }),
        Editor({ html, memo, failure }),
        Retract({ html, memo }),
      ),
    Section({
      html,
      title: messages.text("memoArticleHistory"),
      children: [history],
    }),
  );
};
