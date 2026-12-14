import { EmptyState } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";
import { Command, Router } from "effect/ui";
import { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { Loaded } from "#/ui/index.ts";
import { ChangeMemo, ReadMemo } from "#/watashi/index.ts";
import type { MemoChangeValue } from "#/watashi/index.ts";

import { MemoArticle } from "./memo-article.ts";
import { MemoMessage } from "./memo-message.ts";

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

const retract = (memoChange: MemoChangeValue & Readonly<{ project: string }>): MemoCommand =>
  ChangeMemo.make({ change: memoChange }).pipe(
    Command.match({
      onSuccess: () => MemoMessage.SucceededRetractMemo({ project: memoChange.project }),
      onFailure: failed,
    }),
  );

/** @stability experimental */
export const MemoPage = Html.component({
  name: "MemoPage",
  props: Schema.Struct({ route: AppRoute.subset(["Memo"]) }),
  model: Schema.Struct({ failure: Schema.Option(Schema.String) }),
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
  init: () => ({ failure: Option.none() }),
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
    SubmittedRetractForm: (step, { reason }) => {
      const { project, name } = step.props.route.params;
      if (Str.isEmpty(reason)) {
        return step.evolve({ failure: Option.some(messages.text("memoPageEmpty")) });
      }
      return step
        .evolve({ failure: Option.none() })
        .run(retract({ project, name, retract: true, reason }));
    },
    ClickedRestore: (step, { rev }) => {
      const { project, name } = step.props.route.params;
      return step.evolve({ failure: Option.none() }).run(change({ project, name, restoreTo: rev }));
    },
    SucceededChangeMemo: (step) => step.evolve({ failure: Option.none() }),
    SucceededRetractMemo: (step, { project }) =>
      step.run(Router.push(AppRoute, AppRoute.Memos({ search: { project } })).pipe(Command.asNoop)),
    FailedChangeMemo: (step, { text }) => step.evolve({ failure: Option.some(text) }),
  },
  view: (html, model) =>
    Loaded({
      html,
      result: html.queries.detail,
      onSuccess: ({ memo, revisions }) =>
        pipe(
          Arr.head(memo),
          Option.match({
            onNone: () => EmptyState(html, { title: messages.text("memoPageMissing") }),
            onSome: (found) =>
              MemoArticle({ html, memo: found, revisions, failure: model.failure }),
          }),
        ),
    }),
});
