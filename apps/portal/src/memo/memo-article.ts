import { verbatim } from "@r_masseater/plover";
import {
  Button,
  Cluster,
  Disclosure,
  DisclosureSummary,
  CommandForm,
  ConfirmDialog,
  Heading,
  Split,
  Stack,
  Surface,
  Text,
} from "@r_masseater/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Router, View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { shownTime } from "#/show-time/index.ts";
import { RowList, Section, TagList } from "#/ui/index.ts";
import { ChangeMemo, RestoreMemo, RetractMemo, RetractedNote } from "#/watashi/index.ts";
import type { MemoValue, RevisionValue } from "#/watashi/index.ts";

import { MemoMessage } from "./memo-message.ts";
import type { MemoMessageValue } from "./memo-message.ts";

type LocalizedText = ReturnType<typeof verbatim>;

/** @hime5 portal.memo.memo-article.editing */
export type Editing = Readonly<{ retracting: Option.Option<string> }>;

const Editor = ({
  html,
  memo,
}: Readonly<{ html: Html.H<MemoMessageValue>; memo: MemoValue }>): View.Content<
  MemoMessageValue,
  Router.Router | Router.Retry
> =>
  CommandForm(html, {
    command: ChangeMemo,
    key: memo.content,
    given: { project: memo.project, name: memo.name },
    fields: {
      description: {
        label: messages.text("memoArticleDescription"),
        autocomplete: "off",
        initial: memo.description,
      },
      content: { label: messages.text("memoArticleContent"), initial: memo.content },
    },
    submit: messages.text("memoArticleSave"),
    onSubmit: ({ description, content }) => MemoMessage.SubmittedMemoForm({ description, content }),
  });

const RetractForm = ({
  html,
  memo,
  editing,
}: Readonly<{
  html: Html.H<MemoMessageValue>;
  memo: MemoValue;
  editing: Editing;
}>): View.Content<MemoMessageValue, Router.Router | Router.Retry> =>
  Stack(html.div, { gap: "sm" }).children(
    CommandForm(html, {
      command: RetractMemo,
      given: { project: memo.project, name: memo.name },
      fields: { reason: { label: messages.text("memoArticleReason"), autocomplete: "off" } },
      submit: messages.text("memoArticleRetract"),
      onSubmit: ({ reason }) => MemoMessage.SubmittedRetractForm({ reason }),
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
    Option.map((shown) => RetractForm({ html: shown, memo, editing })),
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
    props: { disabled: html.isRunning(RestoreMemo) },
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
      Editor({ html, memo }),
      Retract({ html, memo, editing }),
    ),
    Section({
      html,
      title: messages.text("memoArticleHistory"),
      children: [history],
    }),
  );
};
