import { Array as Arr, Option, String as Str, pipe } from "effect";
import { Base64Url } from "effect/encoding";

import type { VerifyToken } from "#/features/admit-caller/index.ts";

/** @hime5 task-cache.token.test.support.namespace */
export const NAMESPACE = "repository";

/** @hime5 task-cache.token.test.support.far-future */
const FAR_FUTURE = 4_102_444_800;

/** @hime5 task-cache.token.test.support.header */
const HEADER = Base64Url.encode('{"alg":"RS256","typ":"JWT"}');

/** @hime5 task-cache.token.test.support.signature */
const SIGNATURE = Base64Url.encode("signature");

const tokenFor = (subject: string): string =>
  `${HEADER}.${Base64Url.encode(`{"exp":${String(FAR_FUTURE)},"sub":"${subject}"}`)}.${SIGNATURE}`;

/** @hime5 task-cache.token.test.support.ci-token */
export const CI_TOKEN = tokenFor("ci-run");

/** @hime5 task-cache.token.test.support.private-ci-token */
export const PRIVATE_CI_TOKEN = tokenFor("private-ci-run");

/** @hime5 task-cache.token.test.support.branch-ci-token */
export const BRANCH_CI_TOKEN = tokenFor("branch-ci-run");

/** @hime5 task-cache.token.test.support.comment-ci-token */
export const COMMENT_CI_TOKEN = tokenFor("comment-ci-run");

/** @hime5 task-cache.token.test.support.storing-events */
export const STORING_EVENTS = ["schedule", "workflow_dispatch", "repository_dispatch"] as const;

export const eventToken = (event: string): string => tokenFor(`${event}-ci-run`);

/** @hime5 task-cache.token.test.support.main-run */
const MAIN_RUN = { repository_visibility: "public", ref: "refs/heads/main" };

/** @hime5 task-cache.token.test.support.runs */
const RUNS = new Map<string, Readonly<Record<string, string>>>([
  [CI_TOKEN, MAIN_RUN],
  [COMMENT_CI_TOKEN, { ...MAIN_RUN, event_name: "issue_comment" }],
  ...pipe(
    STORING_EVENTS,
    Arr.map((event): [string, Readonly<Record<string, string>>] => [
      eventToken(event),
      { ...MAIN_RUN, event_name: event },
    ]),
  ),
  [PRIVATE_CI_TOKEN, { repository_visibility: "private", ref: "refs/heads/main" }],
  [BRANCH_CI_TOKEN, { repository_visibility: "public", ref: "refs/heads/feature" }],
]);

export const verifyToken: VerifyToken = ({ token, audience }) => {
  const run = pipe(
    Option.fromNullishOr(RUNS.get(token)),
    Option.filter(() => Str.endsWith(`/projects/${NAMESPACE}`)(audience)),
  );
  return Option.match(run, {
    onNone: () => Promise.reject(new Error("invalid token")),
    onSome: (found) =>
      Promise.resolve({
        payload: {
          repository: `masseater/${NAMESPACE}`,
          repository_owner_id: "62135405",
          event_name: "push",
          ...found,
        },
      }),
  });
};
