import { Array as Arr, Duration, Effect, Option, Schema, String as Str, pipe } from "effect";

import { isBroken } from "#/land-queued-pulls/model/pull-request.ts";
import type { Check, PullRequest } from "#/land-queued-pulls/model/pull-request.ts";

/** @hime5 repositories.batch-pull.batch-branch */
export const BATCH_BRANCH = "queue/batch";

/** @hime5 repositories.batch-pull.batch-timeout */
export const BATCH_TIMEOUT = Duration.toMillis(Duration.fromInputUnsafe("10 minutes"));

/** @hime5 repositories.batch-pull.min-batch */
export const MIN_BATCH = 2;

/** @hime5 repositories.model.batch-pull.member-shape */
const MemberShape = Schema.Struct({
  number: Schema.Finite,
  head: Schema.String,
  branch: Schema.String,
  squash: Schema.String,
});

export type Member = typeof MemberShape.Type;

/** @hime5 repositories.model.batch-pull.batch */
export type Batch = Readonly<{
  number: number;
  tip: string;
  createdAt: number;
  members: readonly Member[];
  checks: readonly Check[];
}>;

/** @hime5 repositories.model.batch-pull.verdict */
export type Verdict = Readonly<{ status: "pending" | "passed" | "failed"; reason: string }>;

/** @hime5 repositories.model.batch-pull.evidence */
export type Evidence = Readonly<{
  checks: readonly Check[];
  required: ReadonlySet<string>;
  age: number;
}>;

/** @hime5 repositories.batch-pull.opening */
const OPENING = "<!-- update-branches:batch:";

/** @hime5 repositories.batch-pull.closing */
const CLOSING = " -->";

/** @hime5 repositories.model.batch-pull.member-list */
const MemberList = MemberShape.pipe(Schema.Array, Schema.fromJsonString);

const encodeMembers = Schema.encodeEffect(MemberList);

const decodeMembers = Schema.decodeOption(MemberList);

/** @hime5 repositories.batch-pull.success */
const SUCCESS: ReadonlySet<string> = new Set(["SUCCESS", "SKIPPED", "NEUTRAL"]);

export const bodyOf = (members: readonly Member[]): Effect.Effect<string> =>
  encodeMembers(members).pipe(
    Effect.map(
      (json) =>
        `${OPENING}${json}${CLOSING}\nThe merge queue tests these pull requests together, then moves \`main\` to the result in one push.`,
    ),
    Effect.orDie,
  );

export const membersIn = (body: string): readonly Member[] => {
  const start = Str.indexOf(OPENING)(body);
  const end = Str.indexOf(CLOSING)(body);
  return pipe(
    Option.all({ start, end }),
    Option.map(({ start: from, end: to }) => Str.slice(from + OPENING.length, to)(body)),
    Option.flatMap(decodeMembers),
    Option.getOrElse((): readonly Member[] => []),
  );
};

export const titleOf = (pulls: readonly PullRequest[]): string =>
  `chore(ci): land ${pipe(
    pulls,
    Arr.map(({ number }) => `#${String(number)}`),
    Arr.join(", "),
  )} together`;

const passed = (check: Check): boolean => SUCCESS.has(check.result);

export const unmetChecks = ({
  checks,
  required,
}: Pick<Evidence, "checks" | "required">): readonly string[] =>
  pipe(
    [...required],
    Arr.filter(
      (name) =>
        !pipe(
          checks,
          Arr.some((check) => check.name === name && passed(check)),
        ),
    ),
  );

export const verdictOf = ({ checks, required, age }: Evidence): Verdict => {
  const broken = pipe(checks, Arr.findFirst(isBroken));
  if (Option.isSome(broken)) {
    return { status: "failed", reason: `\`${broken.value.name}\` failed on the batch` };
  }
  const missing = unmetChecks({ checks, required });
  if (!Arr.isReadonlyArrayNonEmpty(missing)) {
    return { status: "passed", reason: "" };
  }
  if (age > BATCH_TIMEOUT) {
    return { status: "failed", reason: `${Arr.join(missing, ", ")} did not finish in time` };
  }
  return { status: "pending", reason: "" };
};

export const intact = ({
  batch,
  open,
  defaultBranch,
}: Readonly<{ batch: Batch; open: readonly PullRequest[]; defaultBranch: string }>): boolean =>
  pipe(
    batch.members,
    Arr.every((member) =>
      pipe(
        open,
        Arr.some(
          (pull) =>
            pull.number === member.number &&
            (pull.head === member.head || pull.head === member.squash) &&
            pull.base === defaultBranch &&
            !pull.draft,
        ),
      ),
    ),
  );
