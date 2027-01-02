import { Array as Arr, Option, pipe } from "effect";

import { isBroken } from "./pull-request.ts";
import type { PullRequest } from "./pull-request.ts";

/** @hime5 repositories.pull-rules.judged */
export type Judged = Readonly<{ pull: PullRequest; defaultBranch: string }>;

const conflict = (pull: PullRequest): string =>
  `it conflicts with \`${pull.base}\`. GitHub runs no checks on a conflicting pull request, so it cannot move until the conflict is resolved`;

const failure = (pull: PullRequest): Option.Option<string> =>
  pipe(
    pull.checks,
    Arr.filter(isBroken),
    Arr.map((check) => `\`${check.name}\``),
    Arr.match({
      onEmpty: () => Option.none<string>(),
      onNonEmpty: (names) => Option.some(`a required check failed: ${Arr.join(names, ", ")}`),
    }),
  );

export const problemOf = ({ pull, defaultBranch }: Judged): Option.Option<string> => {
  if (pull.draft) {
    return Option.none();
  }
  if (pull.state === "DIRTY") {
    return Option.some(conflict(pull));
  }
  return pipe(
    failure(pull),
    Option.filter(() => pull.base === defaultBranch),
  );
};

export const hasUnwantedAutoMerge = (pull: PullRequest): boolean => pull.autoMerge && !pull.bot;
