import { verbatim } from "@r_masseater/plover";
import {
  Button,
  Cluster,
  Disclosure,
  DisclosureSummary,
  CommandForm,
  ConfirmDialog,
  Heading,
  Input,
  Split,
  Stack,
  Surface,
  Text,
  TextArea,
  tones,
} from "@r_masseater/plover/ui";
import { Array as Arr, Option, Record as Rec, pipe } from "effect";
import type { Router, View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { shownTime } from "#/model/index.ts";
import { RowList, Section, TagList } from "#/ui/index.ts";
import { ChangeMemo, RetractMemo, RetractedNote } from "#/watashi/index.ts";
import type { MemoValue, RevisionValue } from "#/watashi/index.ts";

import { MemoMessage } from "./memo-message.ts";
import type { MemoMessageValue } from "./memo-message.ts";

type LocalizedText = ReturnType<typeof verbatim>;

const FailedNote = (
  html: Html.H<MemoMessageValue>,
  failure: Option.Option<string>,
): ReturnType<Html.H<MemoMessageValue>["p"]["attr"]> | null =>
  pipe(
    failure,
    Option.map((text) =>
      Text(html.p, { size: "sm", tone: tones().destructive })
        .attr("role", "alert")
        .children(verbatim(text)),
    ),
    Option.getOrNull,
  );

/** @hime5 portal.memo.memo-article.editing */
export type Editing = Readonly<{
  failure: Option.Option<string>;
  description: Option.Option<string>;
  content: Option.Option<string>;
  reason: string;
  retracting: Option.Option<string>;
}>;

const fieldOf = (fields: Readonly<Record<string, string>>, name: string): string =>
  Option.getOrElse(Rec.get(fields, name), () => "");

const Editor = ({
  html,
  memo,
  editing,
}: Readonly<{
  html: Html.H<MemoMessageValue>;
  memo: MemoValue;
  editing: Editing;
}>): View.Content<MemoMessageValue, Router.Router | Router.Retry> => {
  const content = TextArea(html, {
    label: messages.text("memoArticleContent"),
    name: "content",
    value: Option.getOrElse(editing.content, () => memo.content),
    required: true,
    onUpdate: (value) => MemoMessage.EditedContent({ value }),
  });
  return CommandForm(html, {
    command: ChangeMemo,
    key: memo.content,
    submit: messages.text("memoArticleSave"),
    dirty: Option.isSome(editing.description) || Option.isSome(editing.content),
    onSubmit: (fields) =>
      MemoMessage.SubmittedMemoForm({
        description: fieldOf(fields, "description"),
        content: fieldOf(fields, "content"),
      }),
    children: [
      Input(html, {
        label: messages.text("memoArticleDescription"),
        autocomplete: "off",
        name: "description",
        value: Option.getOrElse(editing.description, () => memo.description),
        required: true,
        onUpdate: (value) => MemoMessage.EditedDescription({ value }),
      }),
      Text(content, { mono: true, size: "sm" }),
      FailedNote(html, editing.failure),
    ],
  });
};

const reasonInput = (
  html: Html.H<MemoMessageValue>,
  reason: string,
): Html.H<MemoMessageValue>["input"] =>
  Input(html, {
    label: messages.text("memoArticleReason"),
    autocomplete: "off",
    name: "reason",
    value: reason,
    required: true,
    onUpdate: (value) => MemoMessage.EditedReason({ value }),
  });

const RetractForm = (
  html: Html.H<MemoMessageValue>,
  editing: Editing,
): View.Content<MemoMessageValue, Router.Router | Router.Retry> =>
  Stack(html.div, { gap: "sm" }).children(
    CommandForm(html, {
      command: RetractMemo,
      submit: messages.text("memoArticleRetract"),
      dirty: false,
      onSubmit: (fields) => MemoMessage.SubmittedRetractForm({ reason: fieldOf(fields, "reason") }),
      children: [reasonInput(html, editing.reason)],
    }),
    ConfirmDialog(html, {
      open: Option.isSome(editing.retracting),
      title: messages.text("memoArticleRetractTitle"),
      description: messages.text("memoArticleRetractDescription"),
      confirm: messages.text("memoArticleRetract"),
      onConfirm: (confirmation) => MemoMessage.ConfirmedRetract({ confirmation }),
      onCancel: MemoMessage.CancelledRetract(),
    }),
  );

const Retract = ({
  html,
  memo,
  editing,
}: Readonly<{
  html: Html.H<MemoMessageValue>;
  memo: MemoValue;
  editing: Editing;
}>): View.Content<MemoMessageValue, Router.Router | Router.Retry> | null =>
  pipe(
    Option.liftPredicate(html, () => Option.isNone(Option.fromUndefinedOr(memo.retracted))),
    Option.map((shown) => RetractForm(shown, editing)),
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
}: Readonly<{ html: Html.H<MemoMessageValue>; revision: RevisionValue }>): ReturnType<
  Html.H<MemoMessageValue>["li"]["attr"]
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
    Text(html.p, { size: "xs", quiet: true }).children(leadOf(revision)),
    Text(html.p, { size: "sm" }).children(verbatim(revision.body.description ?? "")),
    Disclosure(html).children(summary, content),
    Cluster(html.div).children(restore),
  );
};

const MemoHeader = ({
  html,
  memo,
}: Readonly<{ html: Html.H<MemoMessageValue>; memo: MemoValue }>): ReturnType<
  Html.H<MemoMessageValue>["header"]["attr"]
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
}>): readonly ReturnType<Html.H<MemoMessageValue>["li"]["attr"]>[] =>
  pipe(
    revisions,
    Arr.map((revision) => RevisionRow({ html, revision })),
  );

/** @stability experimental */
export const MemoArticle = ({
  html,
  memo,
  revisions,
  editing,
}: Readonly<{
  html: Html.H<MemoMessageValue>;
  memo: MemoValue;
  revisions: readonly RevisionValue[];
  editing: Editing;
}>): View.Content<MemoMessageValue, Router.Router | Router.Retry> => {
  const history = RowList({ html, label: messages.text("memoArticleHistory") }).children(
    revisionRows({ html, revisions }),
  );
  return Split(html.div, { gap: "lg", side: "end", width: "md" }).children(
    Stack(Surface(html.article, { padding: "lg" }), { gap: "lg" }).children(
      MemoHeader({ html, memo }),
      Editor({ html, memo, editing }),
      Retract({ html, memo, editing }),
    ),
    Section({
      html,
      title: messages.text("memoArticleHistory"),
      children: [history],
    }),
  );
};
