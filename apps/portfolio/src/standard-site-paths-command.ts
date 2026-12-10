import { AtpAgent } from "@atproto/api";
import { runMain } from "@r_masseater/node-repo/node-main";
import {
  Array as Arr,
  Config,
  Effect,
  FileSystem,
  Option,
  Redacted,
  Schema,
  String as Str,
  pipe,
} from "effect";
import type { PlatformError } from "effect/PlatformError";

import { movedDocumentPath } from "#/vite/index.ts";

/** @hime5 portfolio.standard-site-paths-command.service */
const SERVICE = "https://bsky.social";

/** @hime5 portfolio.standard-site-paths-command.document */
const DOCUMENT = "site.standard.document";

/** @hime5 portfolio.standard-site-paths-command.source-dir */
const SOURCE_DIR = "content/slogs";

/** @hime5 portfolio.standard-site-paths-command.config-file */
const CONFIG_FILE = "sequoia.json";

/** @hime5 portfolio.standard-site-paths-command.page-size */
const PAGE_SIZE = 100;

/** @hime5 portfolio.standard-site-paths-command.markdown-extension */
const MARKDOWN_EXTENSION = ".md";

/** @hime5 portfolio.standard-site-paths-command.start */
const START = 0;

/** @hime5 portfolio.standard-site-paths-command.sequoia-config */
const SequoiaConfig = Schema.fromJsonString(Schema.Struct({ publicationUri: Schema.String }));

/** @hime5 portfolio.standard-site-paths-command.document-2 */
const Document = Schema.Struct({ site: Schema.String, path: Schema.String });

const decodeConfig = Schema.decodeUnknownEffect(SequoiaConfig);

const decodeDocument = Schema.decodeUnknownOption(Document);

const taggedError = Schema.TaggedError;

class AtprotoFailed extends taggedError<AtprotoFailed, { readonly brand: unique symbol }>()(
  "AtprotoFailed",
  { step: Schema.String, message: Schema.String },
) {}

/** @hime5 portfolio.standard-site-paths-command.entry */
type Entry = Readonly<{ uri: string; cid: string; value: Readonly<Record<string, unknown>> }>;

/** @hime5 portfolio.standard-site-paths-command.page */
type Page = Readonly<{ entries: readonly Entry[]; cursor: Option.Option<string> }>;

/** @hime5 portfolio.standard-site-paths-command.change */
type Change = Readonly<{ entry: Entry; path: string }>;

/** @hime5 portfolio.standard-site-paths-command.repository */
type Repository = Readonly<{
  list: (cursor: Option.Option<string>) => Effect.Effect<Page, AtprotoFailed>;
  put: (change: Change) => Effect.Effect<void, AtprotoFailed>;
}>;

const attempt = <Value>(
  step: string,
  run: () => Promise<Value>,
): Effect.Effect<Value, AtprotoFailed> =>
  Effect.tryPromise({
    try: run,
    catch: (error) => AtprotoFailed.make({ step, message: String(error) }),
  });

const recordKey = (uri: string): string =>
  pipe(
    Str.split("/")(uri),
    Arr.last,
    Option.getOrElse(() => ""),
  );

const openRepository = (
  credentials: Readonly<{ identifier: string; password: string }>,
): Effect.Effect<Repository, AtprotoFailed> =>
  Effect.gen(function* signIn() {
    const agent = new AtpAgent({ service: SERVICE });
    const { data } = yield* attempt("login", () => agent.login(credentials));
    const repo = data.did;
    return {
      list: (cursor) =>
        attempt("listRecords", () =>
          agent.com.atproto.repo.listRecords({
            repo,
            collection: DOCUMENT,
            limit: PAGE_SIZE,
            ...Option.match(cursor, { onNone: () => ({}), onSome: (value) => ({ cursor: value }) }),
          }),
        ).pipe(
          Effect.map(({ data: page }) => ({
            entries: page.records,
            cursor: Option.fromNullishOr(page.cursor),
          })),
        ),
      put: ({ entry, path }) =>
        attempt("putRecord", () =>
          agent.com.atproto.repo.putRecord({
            repo,
            collection: DOCUMENT,
            rkey: recordKey(entry.uri),
            record: { ...entry.value, path },
            swapRecord: entry.cid,
          }),
        ).pipe(Effect.asVoid),
    };
  });

const collect = (
  repository: Repository,
  cursor: Option.Option<string>,
  seen: readonly Entry[],
): Effect.Effect<readonly Entry[], AtprotoFailed> =>
  repository.list(cursor).pipe(
    Effect.flatMap((page) => {
      const all = [...seen, ...page.entries];
      return Option.match(page.cursor, {
        onNone: () => Effect.succeed(all),
        onSome: (next) => collect(repository, Option.some(next), all),
      });
    }),
  );

const move = (repository: Repository, change: Change): Effect.Effect<void, AtprotoFailed> => {
  const logged = Effect.logInfo("standard-site.moved").pipe(
    Effect.annotateLogs({ path: change.path }),
  );
  return repository.put(change).pipe(Effect.andThen(logged));
};

const plan = (
  entries: readonly Entry[],
  slugs: readonly string[],
  publicationUri: string,
): readonly Change[] =>
  pipe(
    entries,
    Arr.map((entry) =>
      pipe(
        decodeDocument(entry.value),
        Option.filter(({ site }) => site === publicationUri),
        Option.flatMap(({ path }) => movedDocumentPath({ slugs, path })),
        Option.map((path) => ({ entry, path })),
      ),
    ),
    Arr.getSomes,
  );

const slugsIn = (
  directory: string,
): Effect.Effect<readonly string[], PlatformError, FileSystem.FileSystem> =>
  FileSystem.FileSystem.pipe(
    Effect.flatMap((fileSystem) => fileSystem.readDirectory(directory)),
    Effect.map((names) =>
      pipe(
        names,
        Arr.filter(Str.endsWith(MARKDOWN_EXTENSION)),
        Arr.map((name) => Str.slice(START, name.length - MARKDOWN_EXTENSION.length)(name)),
      ),
    ),
  );

/** @hime5 portfolio.standard-site-paths-command.program */
const program = Effect.gen(function* moveDocuments() {
  const fileSystem = yield* FileSystem.FileSystem;
  const identifier = yield* Config.String("ATP_IDENTIFIER");
  const password = yield* Config.Redacted("ATP_APP_PASSWORD");
  const { publicationUri } = yield* fileSystem
    .readFileString(CONFIG_FILE)
    .pipe(Effect.flatMap(decodeConfig));
  const slugs = yield* slugsIn(SOURCE_DIR);
  const repository = yield* openRepository({ identifier, password: Redacted.value(password) });
  const entries = yield* collect(repository, Option.none(), []);
  const changes = plan(entries, slugs, publicationUri);
  yield* Effect.forEach(changes, (change) => move(repository, change), { concurrency: 1 });
  yield* Effect.logInfo("standard-site.paths").pipe(
    Effect.annotateLogs({ documents: entries.length, moved: changes.length }),
  );
});

export const runStandardSitePaths = (): void => {
  program.pipe(
    Effect.withSpan("standard-site.paths"),
    Effect.scoped,
    runMain("standard-site-paths"),
  );
};
