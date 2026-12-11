import { post, postJson } from "@r_masseater/node-repo/github-workflow";
import { runMain } from "@r_masseater/node-repo/node-main";
import {
  Array as Arr,
  Console,
  Duration,
  Effect,
  FileSystem,
  Option,
  Path,
  Schedule,
  Schema,
  Stream,
  String as Str,
  pipe,
} from "effect";
import { ChildProcess } from "effect/process";

import { REGISTRY, RawManifest, isOnRegistry, missingNames } from "./missing-names.ts";
import type { Candidate } from "./missing-names.ts";

/** @hime5 npm-publish.claim-names-command.workflow */
const WORKFLOW = "publish.yml";

/** @hime5 npm-publish.claim-names-command.success */
const SUCCESS = 0;

/** @hime5 npm-publish.claim-names-command.environment */
const ENVIRONMENT = "npm";

/** @hime5 npm-publish.claim-names-command.repository */
const REPOSITORY = "masseater/masseater.dev";

/** @hime5 npm-publish.claim-names-command.placeholder-version */
const PLACEHOLDER_VERSION = "0.0.0";

/** @hime5 npm-publish.claim-names-command.tty-seconds */
const TTY_SECONDS = 3600;

/** @hime5 npm-publish.claim-names-command.approval-minutes */
const APPROVAL_MINUTES = 5;

/** @hime5 npm-publish.claim-names-command.approval-window */
const APPROVAL_WINDOW = Duration.minutes(APPROVAL_MINUTES);

/** @hime5 npm-publish.claim-names-command.attempts */
const ATTEMPTS = 6;

/** @hime5 npm-publish.claim-names-command.visible-attempts */
const VISIBLE_ATTEMPTS = 20;

/** @hime5 npm-publish.claim-names-command.visible-seconds */
const VISIBLE_SECONDS = 15;

/** @hime5 npm-publish.claim-names-command.visible-interval */
const VISIBLE_INTERVAL = Duration.seconds(VISIBLE_SECONDS);

/** @hime5 npm-publish.claim-names-command.auth-host */
const AUTH_HOST = "www.npmjs.com";

const taggedError = Schema.TaggedError;

class ClaimFailed extends taggedError<ClaimFailed, { readonly brand: unique symbol }>()(
  "ClaimFailed",
  { message: Schema.String },
) {}

/** @hime5 npm-publish.claim-names-command.issue */
const Issue = Schema.Struct({ number: Schema.Int });

/** @hime5 npm-publish.claim-names-command.session */
interface Session {
  readonly directory: string;
  readonly issue: number;
}

const openIssue = Effect.fn("openIssue")(function* openIssue(names: readonly string[]) {
  const issue = yield* postJson(Issue)({
    path: "issues",
    body: {
      title: "npm: approve the first publish of new package names",
      body: pipe(
        names,
        Arr.map((name) => `- ${name}`),
        Arr.join("\n"),
      ),
    },
  });
  return issue.number;
});

const note = Effect.fn("note")(function* note(session: Session, text: string) {
  yield* Console.log(text);
  yield* post({
    path: `issues/${String(session.issue)}/comments`,
    body: { body: text },
  }).pipe(
    Effect.catch((error) => Console.error(`could not comment on the issue: ${String(error)}`)),
  );
});

const authUrlOf = (line: string): Option.Option<string> =>
  pipe(
    line,
    Str.replaceAll("\t", " "),
    Str.split(" "),
    Arr.findFirst((token) =>
      pipe(
        Option.liftThrowable((raw: string) => new URL(raw))(token),
        Option.filter((parsed) => parsed.protocol === "https:" && parsed.hostname === AUTH_HOST),
        Option.map((parsed) => parsed.href),
      ),
    ),
  );

const announce = Effect.fn("announce")(function* announce(
  session: Session,
  label: string,
  line: string,
) {
  yield* Console.log(line);
  const url = authUrlOf(line);
  if (Option.isSome(url)) {
    yield* note(session, `${label}: ${url.value}`);
  }
});

const quoted = (args: readonly string[]): string =>
  pipe(
    args,
    Arr.map((arg) => `'${arg}'`),
    Arr.join(" "),
  );

const runApproved = Effect.fn("runApproved")(function* runApproved(
  session: Session,
  label: string,
  args: readonly string[],
) {
  const command = `script -qfec "npm ${quoted(args)}" /dev/null < <(sleep ${String(TTY_SECONDS)})`;
  const handle = yield* ChildProcess.make("bash", ["-c", command], {
    cwd: session.directory,
    env: { NPM_CONFIG_USERCONFIG: `${session.directory}/.npmrc` },
    extendEnv: true,
    stderr: "inherit",
  });
  const [, exitCode] = yield* Effect.all(
    [
      handle.stdout.pipe(
        Stream.decodeText(),
        Stream.splitLines,
        Stream.runForEach((line) => announce(session, label, line)),
      ),
      handle.exitCode,
    ],
    { concurrency: "unbounded" },
  );
  if (Number(exitCode) !== SUCCESS) {
    return yield* ClaimFailed.make({ message: `${label} exited with ${String(exitCode)}` });
  }
  return exitCode;
}, Effect.scoped);

const approved = Effect.fn("approved")(function* approved(
  session: Session,
  label: string,
  args: readonly string[],
) {
  yield* runApproved(session, label, args).pipe(
    Effect.timeoutOrElse({
      duration: APPROVAL_WINDOW,
      orElse: () => ClaimFailed.make({ message: `${label} was not approved in time` }),
    }),
    Effect.retry({ times: ATTEMPTS }),
  );
});

const writePlaceholder = Effect.fn("writePlaceholder")(function* writePlaceholder(
  session: Session,
  candidate: Candidate,
) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const directory = path.join(session.directory, Str.replaceAll("/", "__")(candidate.name));
  yield* fileSystem.makeDirectory(directory, { recursive: true });
  const text = yield* Schema.encodeEffect(RawManifest)({
    ...candidate.fields,
    name: candidate.name,
    version: PLACEHOLDER_VERSION,
    description: "Reserves the name until the first release from CI.",
  });
  yield* fileSystem.writeFileString(path.join(directory, "package.json"), text);
  return directory;
});

const visible = Effect.fn("visible")(function* visible(name: string) {
  if (!(yield* isOnRegistry(`${name}@${PLACEHOLDER_VERSION}`))) {
    return yield* ClaimFailed.make({ message: `${name} is not visible on the registry yet` });
  }
  return name;
});

const waitUntilVisible = Effect.fn("waitUntilVisible")(function* waitUntilVisible(name: string) {
  const schedule = Schedule.spaced(VISIBLE_INTERVAL);
  return yield* visible(name).pipe(Effect.retry({ schedule, times: VISIBLE_ATTEMPTS }));
});

const claim = Effect.fn("claim")(function* claim(session: Session, candidate: Candidate) {
  const directory = yield* writePlaceholder(session, candidate);
  yield* approved(session, `publish ${candidate.name}`, [
    "publish",
    directory,
    "--access",
    "public",
    "--provenance=false",
    "--auth-type=web",
    "--registry",
    REGISTRY,
  ]);
  yield* waitUntilVisible(candidate.name);
  yield* approved(session, `trust ${candidate.name}`, [
    "trust",
    "github",
    candidate.name,
    "--file",
    WORKFLOW,
    "--repository",
    REPOSITORY,
    "--environment",
    ENVIRONMENT,
    "--yes",
    "--registry",
    REGISTRY,
  ]);
  yield* note(session, `claimed ${candidate.name}`);
});

const claimMissing = Effect.fn("claimMissing")(function* claimMissing(
  missing: readonly Candidate[],
) {
  const fileSystem = yield* FileSystem.FileSystem;
  const names = pipe(
    missing,
    Arr.map(({ name }) => name),
  );
  yield* Console.log(`claiming ${Arr.join(names, ", ")}`);
  const directory = yield* fileSystem.makeTempDirectoryScoped();
  const issue = yield* openIssue(names);
  const session: Session = { directory, issue };
  yield* approved(session, "login", ["login", "--auth-type=web", "--registry", REGISTRY]);
  yield* Effect.forEach(missing, (candidate) => claim(session, candidate), {
    concurrency: 1,
    discard: true,
  });
  yield* note(session, "every name is claimed");
});

const claimAll = Effect.fn("claimAll")(function* claimAll() {
  const missing = yield* missingNames();
  if (Arr.isReadonlyArrayEmpty(missing)) {
    return yield* Console.log("every public package name already exists on npm");
  }
  return yield* claimMissing(missing);
});

export const runClaimNames = (): void => {
  claimAll().pipe(Effect.scoped, runMain("claim-names"));
};
