import { createMcpHandler } from "@modelcontextprotocol/server";
import type { McpServer } from "@modelcontextprotocol/server";
import {
  Array as Arr,
  Effect,
  MutableRef,
  Option,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";
import type { DefaultBodyType, StrictRequest } from "msw";
import { http } from "msw/http";
import { setupServer } from "msw/node";

import type { ContentBroker } from "#/api/index.ts";

import { serverOf } from "./tools.ts";

/** @hime5 sundries.mcp.tools.test.support.answer */
export type Answer = Readonly<{ status: number; body: unknown }>;

/** @hime5 sundries.mcp.tools.test.support.scene */
export type Scene = Readonly<{
  branches: readonly string[];
  files: Readonly<Record<string, string>>;
  openPulls: Readonly<Record<string, number>>;
  commit: Answer;
  graphql: Answer;
  sashi: Answer;
}>;

/** @hime5 sundries.tools.test.support.sent-request */
export type Sent = Readonly<{ method: string; path: string; body: unknown }>;

/** @hime5 sundries.tools.test.support.path-matcher */
type PathMatcher = (path: string) => Option.Option<Readonly<Record<string, string>>>;

/** @hime5 sundries.tools.test.support.route */
type Route = Readonly<{
  method: string;
  match: PathMatcher;
  answer: (
    scene: Scene,
    groups: Readonly<Record<string, string | undefined>>,
    body: unknown,
  ) => Answer;
}>;

/** @hime5 sundries.tools.test.support.repo */
export const REPO = "/repos/masseater/masseater.dev";

/** @hime5 sundries.tools.test.support.main-sha */
export const MAIN_SHA = "main-sha";

/** @hime5 sundries.tools.test.support.new-pull */
export const NEW_PULL = 41;

/** @hime5 sundries.tools.test.support.ok */
const OK = 200;

/** @hime5 sundries.tools.test.support.created */
const CREATED = 201;

/** @hime5 sundries.tools.test.support.not-found */
const NOT_FOUND = 404;

/** @hime5 sundries.tools.test.support.unprocessable */
const UNPROCESSABLE = 422;

const ok = (body: unknown): Answer => ({ status: OK, body });

const created = (body: unknown): Answer => ({ status: CREATED, body });

/** @hime5 sundries.tools.test.support.missing */
const missing: Answer = { status: NOT_FOUND, body: { message: "Not Found" } };

const refAt = (ref: string, sha: string): unknown => ({
  ref: `refs/heads/${ref}`,
  node_id: `REF_${ref}`,
  url: `https://api.github.com${REPO}/git/refs/heads/${ref}`,
  object: { sha, type: "commit", url: "https://api.github.com/commit" },
});

const pullNumbered = (number: number): unknown => ({
  number,
  node_id: `PR_${String(number)}`,
  html_url: `https://github.com/masseater/masseater.dev/pull/${String(number)}`,
});

/** @hime5 sundries.tools.test.support.ref-body */
const RefBody = Schema.Struct({ ref: Schema.String });

/** @hime5 sundries.tools.test.support.heads-prefix */
const HEADS_PREFIX = "refs/heads/";

const refNameOf = (body: unknown): string =>
  pipe(
    Schema.decodeUnknownOption(RefBody)(body),
    Option.match({
      onNone: () => "",
      onSome: ({ ref }) => {
        if (Str.startsWith(HEADS_PREFIX)(ref)) {
          return Str.slice(HEADS_PREFIX.length)(ref);
        }
        return ref;
      },
    }),
  );

/** @hime5 sundries.tools.test.support.default-scene */
const DEFAULT_SCENE: Scene = {
  branches: [],
  files: {},
  openPulls: {},
  commit: created({ content: { sha: "file-sha" }, commit: { sha: "commit-sha" } }),
  graphql: ok({ data: { enablePullRequestAutoMerge: {} } }),
  sashi: ok({ references: [] }),
};

/** @hime5 sundries.tools.test.support.scene */
const scene = MutableRef.make(DEFAULT_SCENE);

/** @hime5 sundries.tools.test.support.sent */
const sent = MutableRef.make<readonly Sent[]>([]);

/** @hime5 sundries.tools.test.support.digits */
const DIGITS = /^[0-9]+$/u;

/** @hime5 sundries.tools.test.support.pull-merge-prefix */
const PULL_MERGE_PREFIX = `${REPO}/pulls/`;

/** @hime5 sundries.tools.test.support.pull-merge-suffix */
const PULL_MERGE_SUFFIX = "/merge";

const exactPath =
  (expected: string): PathMatcher =>
  (path) =>
    Option.liftPredicate({}, () => path === expected);

const prefixPath =
  (prefix: string, key: string): PathMatcher =>
  (path) => {
    if (!Str.startsWith(prefix)(path) || path.length === prefix.length) {
      return Option.none();
    }
    return Option.some({ [key]: Str.slice(prefix.length)(path) });
  };

const mergePullPath: PathMatcher = (path) => {
  if (!Str.startsWith(PULL_MERGE_PREFIX)(path) || !Str.endsWith(PULL_MERGE_SUFFIX)(path)) {
    return Option.none();
  }
  const number = Str.slice(PULL_MERGE_PREFIX.length, path.length - PULL_MERGE_SUFFIX.length)(path);
  return Option.liftPredicate({ number }, () => DIGITS.test(number));
};

/** @hime5 sundries.tools.test.support.routes */
const routes: readonly Route[] = [
  {
    method: "GET",
    match: exactPath(`${REPO}/git/ref/heads/main`),
    answer: () => ok(refAt("main", MAIN_SHA)),
  },
  {
    method: "GET",
    match: prefixPath(`${REPO}/git/ref/heads/`, "branch"),
    answer: ({ branches }, { branch = "" }) =>
      Option.match(
        Option.liftPredicate(branch, (name) => Arr.contains(branches, name)),
        {
          onNone: () => missing,
          onSome: (name) => ok(refAt(name, "old-sha")),
        },
      ),
  },
  {
    method: "POST",
    match: exactPath(`${REPO}/git/refs`),
    answer: ({ branches }, _groups, body) =>
      Option.match(
        Option.liftPredicate(refNameOf(body), (name) => !Arr.contains(branches, name)),
        {
          onNone: () => ({ status: UNPROCESSABLE, body: { message: "Reference already exists" } }),
          onSome: (name) => created(refAt(name, MAIN_SHA)),
        },
      ),
  },
  {
    method: "PATCH",
    match: prefixPath(`${REPO}/git/refs/heads/`, "branch"),
    answer: (_scene, { branch = "" }) => ok(refAt(branch, MAIN_SHA)),
  },
  {
    method: "GET",
    match: prefixPath(`${REPO}/contents/`, "path"),
    answer: ({ files }, { path = "" }) =>
      Option.match(Rec.get(files, path), {
        onNone: () => missing,
        onSome: (sha) => ok({ type: "file", sha, path, name: path }),
      }),
  },
  {
    method: "PUT",
    match: prefixPath(`${REPO}/contents/`, "path"),
    answer: ({ commit }) => commit,
  },
  {
    method: "GET",
    match: exactPath(`${REPO}/pulls`),
    answer: ({ openPulls }) => ok(pipe(Rec.values(openPulls), Arr.map(pullNumbered))),
  },
  {
    method: "POST",
    match: exactPath(`${REPO}/pulls`),
    answer: () => created(pullNumbered(NEW_PULL)),
  },
  {
    method: "PUT",
    match: mergePullPath,
    answer: () => ok({ merged: true, sha: "merge-sha", message: "merged" }),
  },
  {
    method: "POST",
    match: exactPath("/graphql"),
    answer: ({ graphql }) => graphql,
  },
  {
    method: "GET",
    match: exactPath("/sashi/references.json"),
    answer: ({ sashi }) => sashi,
  },
];

/** @hime5 sundries.tools.test.support.json-body */
const JsonBody = Schema.fromJsonString(Schema.Unknown);

const bodyOf = (request: Request): Effect.Effect<unknown> =>
  Effect.promise(() => request.text()).pipe(
    Effect.flatMap((text) =>
      Option.match(Option.liftPredicate(text, Str.isNonEmpty), {
        onNone: () => Effect.succeedNone,
        onSome: (value) => Schema.decodeEffect(JsonBody)(value).pipe(Effect.option),
      }),
    ),
    Effect.map(Option.getOrUndefined),
  );

const answerFor = (method: string, path: string, body: unknown): Answer =>
  pipe(
    routes,
    Arr.findFirst((route) =>
      pipe(
        Option.liftPredicate(route, () => route.method === method),
        Option.flatMap(({ match }) => match(path)),
        Option.map((groups) => route.answer(MutableRef.get(scene), groups, body)),
      ),
    ),
    Option.getOrElse(() => missing),
  );

const fakeGithub = (request: Request): Promise<Response> =>
  Effect.runPromise(
    Effect.gen(function* answerGithub() {
      const path = decodeURIComponent(new URL(request.url).pathname);
      const body = yield* bodyOf(request);
      MutableRef.update(sent, Arr.append({ method: request.method, path, body }));
      const { status, body: answer } = answerFor(request.method, path, body);
      return Response.json(answer, { status });
    }),
  );

/** @hime5 sundries.tools.test.support.empty */
const EMPTY = 0;

const workerRequestOf = (request: StrictRequest<DefaultBodyType>, body: ArrayBuffer): Request =>
  new Request(request.url, {
    method: request.method,
    headers: [...request.headers],
    body: Option.getOrNull(Option.liftPredicate(body, (bytes) => bytes.byteLength > EMPTY)),
  });

const answering =
  (answer: (request: Request) => Promise<Response>) =>
  ({ request }: Readonly<{ request: StrictRequest<DefaultBodyType> }>): Promise<Response> =>
    Effect.runPromise(
      Effect.promise(() => request.arrayBuffer()).pipe(
        Effect.map((body) => workerRequestOf(request, body)),
        Effect.flatMap((worker) => Effect.promise(() => answer(worker))),
      ),
    );

/** @hime5 sundries.tools.test.support.github */
export const github = setupServer(http.all("*", answering(fakeGithub)));

export const setScene = (overrides: Partial<Scene>): void => {
  MutableRef.set(scene, { ...DEFAULT_SCENE, ...overrides });
  MutableRef.set(sent, []);
};

export const sentRequests = (): readonly Sent[] => MutableRef.get(sent);

/** @hime5 sundries.tools.test.support.broker */
export const broker: ContentBroker = {
  fetch: (): Promise<Response> => Promise.resolve(new Response("token")),
};

/** @hime5 sundries.tools.test.support.text-content */
const TextContent = Schema.Struct({ type: Schema.String, text: Schema.String });

/** @hime5 sundries.tools.test.support.call-result */
const CallResult = Schema.Struct({
  content: Schema.Array(TextContent),
  isError: Schema.optionalKey(Schema.Boolean),
});

/** @hime5 sundries.tools.test.support.tool-result */
const ToolResult = Schema.fromJsonString(Schema.Struct({ result: CallResult }));

const decodeToolResult = Schema.decodeEffect(ToolResult);

/** @hime5 sundries.tools.test.support.data-prefix */
const DATA_PREFIX = "data: ";

const dataLineOf = (line: string): Option.Option<string> => {
  if (!Str.startsWith(DATA_PREFIX)(line) || line.length === DATA_PREFIX.length) {
    return Option.none();
  }
  return Option.some(Str.slice(DATA_PREFIX.length)(line));
};

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

export const callTool = ({
  register,
  name,
  arguments: input,
}: Readonly<{
  register: (server: McpServer) => McpServer;
  name: string;
  arguments: unknown;
}>): Effect.Effect<Readonly<{ isError: boolean; text: string }>> =>
  Effect.gen(function* callRegisteredTool() {
    const body = yield* encodeJson({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: input },
    });
    const response = yield* Effect.promise(() =>
      createMcpHandler(() => register(serverOf())).fetch(
        new Request("https://sundries.masseater.dev/mcp", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: "application/json, text/event-stream",
          },
          body,
        }),
      ),
    );
    const text = yield* Effect.promise(() => response.text());
    const json = pipe(
      text,
      Str.split("\n"),
      Arr.findFirst(dataLineOf),
      Option.getOrElse(() => text),
    );
    const { result } = yield* decodeToolResult(json);
    return {
      isError: result.isError ?? false,
      text: pipe(
        result.content,
        Arr.map((item) => item.text),
        Arr.join("\n"),
      ),
    };
  }).pipe(Effect.orDie);
