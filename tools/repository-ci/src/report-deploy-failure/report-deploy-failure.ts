import { getJson, patch, post } from "@r_masseater/node-repo/github-workflow";
import {
  Array as Arr,
  Config,
  Effect,
  Option,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";

/** @hime5 repository-ci.report-deploy-failure.label */
const LABEL = "deploy-failure";

/** @hime5 repository-ci.report-deploy-failure.title */
const TITLE = "main のデプロイが失敗した";

/** @hime5 repository-ci.report-deploy-failure.color */
const COLOR = "B60205";

/** @hime5 repository-ci.report-deploy-failure.failure */
const FAILURE = "failure";

/** @hime5 repository-ci.report-deploy-failure.success */
const SUCCESS = "success";

/** @hime5 repository-ci.report-deploy-failure.job-prefix */
const JOB_PREFIX = "- `";

/** @hime5 repository-ci.report-deploy-failure.job-suffix */
const JOB_SUFFIX = "`";

/** @hime5 repository-ci.report-deploy-failure.reporter */
const REPORTER = "github-actions[bot]";

/** @hime5 repository-ci.report-deploy-failure.result */
const Result = Schema.Struct({ result: Schema.String });

/** @hime5 repository-ci.report-deploy-failure.needs */
const Needs = Schema.fromJsonString(Schema.Record(Schema.String, Result));

/** @hime5 repository-ci.report-deploy-failure.numbered */
const Numbered = Schema.Struct({ number: Schema.Int });

/** @hime5 repository-ci.report-deploy-failure.issue */
const Issue = Schema.Struct({ body: Schema.NullOr(Schema.String) });

/** @hime5 repository-ci.report-deploy-failure.comment */
const Comment = Schema.Struct({
  body: Schema.String,
  user: Schema.NullOr(Schema.Struct({ login: Schema.String })),
});

/** @hime5 repository-ci.report-deploy-failure.named */
const Named = Schema.Struct({ name: Schema.String });

type Results = typeof Needs.Type;

/** @hime5 repository-ci.report-deploy-failure.run-lines */
const runLines = Effect.gen(function* runLines() {
  const url = yield* Config.String("RUN_URL");
  const sha = yield* Config.String("GITHUB_SHA");
  return `- 実行: ${url}\n- コミット: ${sha}\n`;
});

/** @hime5 repository-ci.report-deploy-failure.open-issue */
const openIssue = getJson(Schema.Array(Numbered))(
  `issues?labels=${LABEL}&state=open&per_page=1`,
).pipe(Effect.map((issues) => Option.map(Arr.head(issues), ({ number }) => number)));

/** @hime5 repository-ci.report-deploy-failure.ensure-label */
const ensureLabel = Effect.gen(function* ensureLabel() {
  const labels = yield* getJson(Schema.Array(Named))("labels?per_page=100");
  const exists = pipe(
    labels,
    Arr.some(({ name }) => name === LABEL),
  );
  if (!exists) {
    yield* post({ path: "labels", body: { name: LABEL, color: COLOR, description: TITLE } });
  }
});

const report = Effect.fn("report")(function* report(
  failed: readonly string[],
  number: Option.Option<number>,
) {
  const lines = yield* runLines;
  const jobs = pipe(
    failed,
    Arr.map((job) => `- \`${job}\``),
    Arr.join("\n"),
  );
  const body = `main の verify で、次のジョブが失敗した。\n\n${jobs}\n\n${lines}`;
  const owner = yield* Config.String("GITHUB_REPOSITORY_OWNER");
  yield* ensureLabel;
  yield* Option.match(number, {
    onNone: () =>
      post({ path: "issues", body: { title: TITLE, labels: [LABEL], assignees: [owner], body } }),
    onSome: (open) => post({ path: `issues/${String(open)}/comments`, body: { body } }),
  });
});

const isJobLine = (line: string): boolean =>
  Str.startsWith(JOB_PREFIX)(line) && Str.endsWith(JOB_SUFFIX)(line);

const isValidJob = (job: string): boolean => Str.isNonEmpty(job) && !Str.includes(JOB_SUFFIX)(job);

const jobOf = (line: string): Option.Option<string> =>
  pipe(
    Option.liftPredicate(line, isJobLine),
    Option.map(Str.slice(JOB_PREFIX.length, -JOB_SUFFIX.length)),
    Option.filter(isValidJob),
  );

const reportedJobs = Effect.fn("reportedJobs")(function* reportedJobs(number: number) {
  const issue = yield* getJson(Issue)(`issues/${String(number)}`);
  const comments = yield* getJson(Schema.Array(Comment))(
    `issues/${String(number)}/comments?per_page=100`,
  );
  const bodies = pipe(
    comments,
    Arr.filter(({ user }) =>
      pipe(
        Option.fromNullOr(user),
        Option.exists(({ login }) => login === REPORTER),
      ),
    ),
    Arr.map(({ body }) => body),
  );
  return pipe(
    [issue.body ?? "", ...bodies],
    Arr.flatMap(Str.split("\n")),
    Arr.flatMap((line) => Option.toArray(jobOf(line))),
    Arr.dedupe,
  );
});

const stillFailing =
  (results: Results) =>
  (job: string): boolean =>
    Option.exists(Rec.get(results, job), ({ result }) => result !== SUCCESS);

const closeIfPassed = Effect.fn("closeIfPassed")(function* closeIfPassed(
  results: Results,
  number: number,
) {
  const reported = yield* reportedJobs(number);
  if (pipe(reported, Arr.some(stillFailing(results)))) {
    return;
  }
  const lines = yield* runLines;
  yield* post({
    path: `issues/${String(number)}/comments`,
    body: { body: `失敗したジョブがすべて main で通った。\n\n${lines}` },
  });
  yield* patch({
    path: `issues/${String(number)}`,
    body: { state: "closed", state_reason: "completed" },
  });
});

/**
 * @hime5 repository-ci.report-deploy-failure.report-deploy-failure
 * @internal
 */
export const reportDeployFailure = Effect.gen(function* reportDeployFailure() {
  const needs = yield* Config.String("NEEDS");
  const results = yield* Schema.decodeEffect(Needs)(needs);
  const failed = pipe(
    Rec.toEntries(results),
    Arr.filter(([, { result }]) => result === FAILURE),
    Arr.map(([job]) => job),
  );
  const number = yield* openIssue;
  if (Arr.isReadonlyArrayNonEmpty(failed)) {
    yield* report(failed, number);
  } else if (Option.isSome(number)) {
    yield* closeIfPassed(results, number.value);
  }
});
