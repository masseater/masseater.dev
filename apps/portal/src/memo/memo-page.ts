import { shown } from "@r_masseater/plover";
import type { confirmationSchema } from "@r_masseater/plover";
import { EmptyState } from "@r_masseater/plover/ui";
import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";
import { Command, Router } from "effect/ui";
import { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { ChangeMemo, ReadMemo, RetractMemo } from "#/watashi/index.ts";
import type { MemoChangeValue, MemoRetractValue } from "#/watashi/index.ts";

import { MemoArticle } from "./memo-article.ts";
import { MemoMessage } from "./memo-message.ts";

type Confirmed = ReturnType<typeof confirmationSchema>["Type"];

type MemoCommand = Command.Issued<
  typeof MemoMessage.Type,
  ChangeMemo,
  Command.Result<typeof ChangeMemo>,
  "Effect",
  Command.Failure<typeof ChangeMemo>
>;

const failed = ({ text }: Readonly<{ text: string }>): typeof MemoMessage.Type =>
  MemoMessage.FailedChangeMemo({ text });

const change = (memoChange: MemoChangeValue): MemoCommand =>
  ChangeMemo.make({ change: memoChange }).pipe(
    Command.match({ onSuccess: () => MemoMessage.SucceededChangeMemo(), onFailure: failed }),
  );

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
  RetractMemo.make({ retract: memoRetract, confirmation }).pipe(
    Command.match({
      onSuccess: () => MemoMessage.SucceededRetractMemo({ project: memoRetract.project }),
      onFailure: failed,
    }),
  );

/** @stability experimental */
export const MemoPage = Html.component({
  name: "MemoPage",
  props: Schema.Struct({ route: AppRoute.subset(["Memo"]) }),
  model: Schema.Struct({
    failure: Schema.Option(Schema.String),
    description: Schema.Option(Schema.String),
    content: Schema.Option(Schema.String),
    reason: Schema.String,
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
  init: () => ({
    failure: Option.none(),
    description: Option.none(),
    content: Option.none(),
    reason: "",
    retracting: Option.none(),
  }),
  update: {
    SubmittedMemoForm: (step, { description, content }) => {
      const { project, name } = step.props.route.params;
      if (Str.isEmpty(description) || Str.isEmpty(content)) {
        return step.evolve({ failure: Option.some(messages.text("memoPageEmpty")) });
      }
      return step
        .evolve({ failure: Option.none() })
        .run(change({ project, name, description, content }));
    },
    EditedDescription: (step, { value }) => step.evolve({ description: Option.some(value) }),
    EditedContent: (step, { value }) => step.evolve({ content: Option.some(value) }),
    EditedReason: (step, { value }) => step.evolve({ reason: value }),
    SubmittedRetractForm: (step, { reason }) => {
      if (Str.isEmpty(reason)) {
        return step.evolve({ failure: Option.some(messages.text("memoPageEmpty")) });
      }
      return step.evolve({ failure: Option.none(), retracting: Option.some(reason) });
    },
    ConfirmedRetract: (step, { confirmation }) => {
      const { project, name } = step.props.route.params;
      return Option.match(step.model.retracting, {
        onNone: () => step.model,
        onSome: (reason) =>
          step
            .evolve({ retracting: Option.none() })
            .run(retract({ project, name, retract: true, reason }, confirmation)),
      });
    },
    CancelledRetract: (step) => step.evolve({ retracting: Option.none() }),
    ClickedRestore: (step, { rev }) => {
      const { project, name } = step.props.route.params;
      return step.evolve({ failure: Option.none() }).run(change({ project, name, restoreTo: rev }));
    },
    SucceededChangeMemo: (step) =>
      step.evolve({ failure: Option.none(), description: Option.none(), content: Option.none() }),
    SucceededRetractMemo: (step, { project }) =>
      step.run(Router.push(AppRoute, AppRoute.Memos({ search: { project } })).pipe(Command.asNoop)),
    FailedChangeMemo: (step, { text }) => step.evolve({ failure: Option.some(text) }),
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
