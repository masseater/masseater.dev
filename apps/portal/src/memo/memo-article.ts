import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import {
  Button,
  Cluster,
  Disclosure,
  DisclosureSummary,
  Form,
  Heading,
  Input,
  Split,
  Stack,
  Surface,
  Text,
  TextArea,
  Tone,
} from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { shownTime } from "#/model/index.ts";
import { RowList, Section, TagList } from "#/ui/index.ts";
import { ChangeMemo, RetractedNote } from "#/watashi/index.ts";
import type { MemoValue, RevisionValue } from "#/watashi/index.ts";

import { MemoMessage } from "./memo-message.ts";
import type { MemoMessageValue } from "./memo-message.ts";

/** @hime5 portal.memo.memo-article.entries */
type Entries = readonly (readonly [string, string])[];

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
      Text(html.p, { size: "sm", tone: Tone.destructive })
        .attr("role", "alert")
        .children(verbatim(text)),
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
}>): View.Content<MemoMessageValue> =>
  Form(html, {
    key: memo.content,
    onEmit: ({ entries }) =>
      MemoMessage.SubmittedMemoForm({
        description: entryOf(entries, "description"),
        content: entryOf(entries, "content"),
      }),
    view: (form) => {
      const save = Button(html, {
        props: { type: "submit", disabled: html.isRunning(ChangeMemo) },
      }).children(messages.text("memoArticleSave"));
      return Stack(form.root(html.form), { gap: "md" }).children(
        Input(html, { props: { value: memo.description } }).attrs({
          "aria-label": messages.text("memoArticleDescription"),
          name: "description",
          required: "",
        }),
        Text(TextArea(html), { mono: true, size: "sm" })
          .attrs({
            "aria-label": messages.text("memoArticleContent"),
            name: "content",
            required: "",
          })
          .value(memo.content),
        FailedNote(html, failure),
        Cluster(html.div, { justify: "end" }).children(save),
      );
    },
  });

const RetractForm = (html: Html.H<MemoMessageValue>): View.Content<MemoMessageValue> =>
  Form(html, {
    onEmit: ({ entries }) =>
      MemoMessage.SubmittedRetractForm({ reason: entryOf(entries, "reason") }),
    view: (form) =>
      form.root(html.form).children(
        Input(html, { props: { value: "" } }).attrs({
          "aria-label": messages.text("memoArticleReason"),
          name: "reason",
          placeholder: messages.text("memoArticleReason"),
          required: "",
        }),
        Button(html, {
          tone: Tone.destructive,
          props: { type: "submit", disabled: html.isRunning(ChangeMemo) },
        }).children(messages.text("memoArticleRetract")),
      ),
  });

const Retract = ({
  html,
  memo,
}: Readonly<{
  html: Html.H<MemoMessageValue>;
  memo: MemoValue;
}>): View.Content<MemoMessageValue> | null =>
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
  const summary = DisclosureSummary(html).children(messages.text("memoArticleShown"));
  const content = Text(html.pre, { size: "xs", preserve: true }).children(
    verbatim(revision.body.content ?? ""),
  );
  const restore = Button(html, {
    variant: "outline",
    size: "sm",
    onPress: MemoMessage.ClickedRestore({ rev: revision.rev }),
    props: { disabled: html.isRunning(ChangeMemo) },
  }).children(messages.text("memoArticleRestore"));
  return Stack(html.li.key(String(revision.rev)), { gap: "xs" }).children(
    Text(html.p, { size: "xs", quiet: true, numeric: true }).children(leadOf(revision)),
    Text(html.p, { size: "sm" }).children(verbatim(revision.body.description ?? "")),
    Disclosure(html).children(summary, content),
    Cluster(html.div).children(restore),
  );
};

const MemoHeader = ({
  html,
  memo,
}: Readonly<{ html: Html.H<MemoMessageValue>; memo: MemoValue }>): HtmlElement<
  MemoMessageValue,
  "header"
> => {
  const project = Text(html.p, { size: "xs", quiet: true })
    .attr("translate", "no")
    .children(verbatim(memo.project));
  const title = Heading(html, { level: 1, size: "lg" })
    .attr("translate", "no")
    .children(verbatim(memo.name));
  return Stack(html.header, { gap: "sm" }).children(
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
  return Split(html.div, { gap: "lg", side: "end", width: "md" }).children(
    Stack(Surface(html.article, { padding: "lg" }), { gap: "lg" }).children(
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
