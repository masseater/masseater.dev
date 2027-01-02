import { shown } from "@r_masseater/plover";
import type { confirmationSchema } from "@r_masseater/plover";
import { EmptyState } from "@r_masseater/plover/ui";
import { Array as Arr, Option, Schema, pipe } from "effect";
import { Command, Component, Router } from "effect/ui";
import { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { ChangeMemo, ReadMemo, RestoreMemo, RetractMemo } from "#/watashi/index.ts";
import type { MemoRetractValue } from "#/watashi/index.ts";

import { MemoArticle } from "./memo-article.ts";
import { MemoMessage } from "./memo-message.ts";

type Confirmed = ReturnType<typeof confirmationSchema>["Type"];

const retract = (
  memoRetract: MemoRetractValue,
  confirmation: Confirmed,
): Command.Issued<
  typeof MemoMessage.Type,
  RetractMemo,
  Command.Result<typeof RetractMemo>,
  "Effect",
  Command.Failure<typeof RetractMemo>
> =>
  RetractMemo.make({ ...memoRetract, confirmation }).pipe(
    Command.match({
      onSuccess: () => MemoMessage.SucceededRetractMemo({ project: memoRetract.project }),
      onFailure: () => MemoMessage.CancelledRetract(),
    }),
  );

/** @hime5 portal.memo.memo-page.quiet */
const QUIET = { onSuccess: () => Component.noop, onFailure: () => Component.noop } as const;

/** @stability experimental */
export const MemoPage = Html.component({
  name: "MemoPage",
  props: Schema.Struct({ route: AppRoute.subset(["Memo"]) }),
  model: Schema.Struct({
    retracting: Schema.Option(Schema.String),
  }),
  message: MemoMessage,
  queries: {
    detail: {
      query: ReadMemo,
      args: ({ props }) => ({
        project: props.route.params.project,
        name: props.route.params.name,
      }),
    },
  },
}).make({
  init: () => ({ retracting: Option.none() }),
  update: {
    SubmittedMemoForm: (step, { description, content }) => {
      const { project, name } = step.props.route.params;
      return step.run(
        ChangeMemo.make({ project, name, description, content }).pipe(Command.match(QUIET)),
      );
    },
    SubmittedRetractForm: (step, { reason }) => step.evolve({ retracting: Option.some(reason) }),
    ConfirmedRetract: (step, { confirmation }) => {
      const { project, name } = step.props.route.params;
      return Option.match(step.model.retracting, {
        onNone: () => step.model,
        onSome: (reason) =>
          step
            .evolve({ retracting: Option.none() })
            .run(retract({ project, name, reason }, confirmation)),
      });
    },
    CancelledRetract: (step) => step.evolve({ retracting: Option.none() }),
    ClickedRestore: (step, { rev }) => {
      const { project, name } = step.props.route.params;
      return step.run(
        RestoreMemo.make({ project, name, restoreTo: rev }).pipe(Command.match(QUIET)),
      );
    },
    SucceededRetractMemo: (step, { project }) =>
      step.run(Router.push(AppRoute, AppRoute.Memos({ search: { project } })).pipe(Command.asNoop)),
  },
  view: (html, model) =>
    shown(html, html.queries.detail, ({ memo, revisions }) =>
      pipe(
        Arr.head(memo),
        Option.match({
          onNone: () => EmptyState(html, { title: messages.text("memoPageMissing") }),
          onSome: (found) => MemoArticle({ html, memo: found, revisions, editing: model }),
        }),
      ),
    ),
});
