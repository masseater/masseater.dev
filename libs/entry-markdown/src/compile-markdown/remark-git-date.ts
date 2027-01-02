import { Array as Arr, DateTime, Effect, Option, Schema, String as Str, pipe } from "effect";
import type { Root, RootContent, Yaml } from "mdast";
import { simpleGit } from "simple-git";
import type { SimpleGit } from "simple-git";
import type { Plugin } from "unified";
import type { VFile } from "vfile";
import { isMap, parseDocument, stringify } from "yaml";

/** @hime5 entry-markdown.compile-markdown.remark-git-date.dates */
export type Dates = Readonly<{ date: string; updated: string }>;

const taggedError = Schema.TaggedError;

class GitFailed extends taggedError<GitFailed, { readonly brand: unique symbol }>()("GitFailed", {
  message: Schema.String,
}) {}

/** @hime5 entry-markdown.remark-git-date.shallow */
const SHALLOW = "true";

const outputOf = (git: SimpleGit, args: readonly string[]): Effect.Effect<string, GitFailed> =>
  Effect.tryPromise({
    try: () => git.raw([...args]),
    catch: (cause) => GitFailed.make({ message: String(cause) }),
  });

const isShallow = (git: SimpleGit): Effect.Effect<boolean> =>
  outputOf(git, ["rev-parse", "--is-shallow-repository"]).pipe(
    Effect.map((stdout) => Str.trim(stdout) === SHALLOW),
    Effect.tapError((failure) => Effect.logWarning("git.shallow_unknown", failure)),
    Effect.orElseSucceed(() => false),
  );

const commitDates = (git: SimpleGit, path: string): Effect.Effect<readonly string[]> =>
  outputOf(git, ["log", "--follow", "--format=%cs", "--", path]).pipe(
    Effect.map((stdout) => pipe(stdout, Str.split("\n"), Arr.filter(Str.isNonEmpty))),
    Effect.tapError((failure) => Effect.logWarning("git.dates_unreadable", failure)),
    Effect.orElseSucceed(() => []),
  );

/** @hime5 entry-markdown.remark-git-date.today */
const today: Effect.Effect<string> = DateTime.now.pipe(Effect.map(DateTime.formatIsoDateUtc));

export const entryDatesIn = Effect.fn(function* entryDatesIn(git: SimpleGit, path: string) {
  if (yield* isShallow(git)) {
    return yield* Effect.die(
      GitFailed.make({
        message: `The dates of ${path} come from its commits, but this clone is shallow. Run git fetch --unshallow --filter=blob:none origin first.`,
      }),
    );
  }
  const commits = yield* commitDates(git, path);
  const fallback = yield* today;
  return {
    date: pipe(
      Arr.last(commits),
      Option.getOrElse(() => fallback),
    ),
    updated: pipe(
      Arr.head(commits),
      Option.getOrElse(() => fallback),
    ),
  } satisfies Dates;
});

/** @hime5 entry-markdown.remark-git-date.git */
const git = simpleGit();

export const entryDates = (path: string): Effect.Effect<Dates> => entryDatesIn(git, path);

const isYaml = (node: RootContent): node is Yaml => node.type === "yaml";

const emptyYaml = (): Yaml => ({ type: "yaml", value: "" });

const withDates = (yaml: Yaml, { date, updated }: Dates): Yaml => {
  const document = parseDocument(yaml.value);
  if (isMap(document.contents)) {
    document.set("date", date);
    document.set("updated", updated);
    return { ...yaml, value: Str.trim(document.toString()) };
  }
  return { ...yaml, value: Str.trim(stringify({ date, updated })) };
};

const dated = (tree: Root, dates: Dates): Root => ({
  ...tree,
  children: [
    withDates(pipe(tree.children, Arr.findFirst(isYaml), Option.getOrElse(emptyYaml)), dates),
    ...pipe(
      tree.children,
      Arr.filter((node) => !isYaml(node)),
    ),
  ],
});

export const remarkGitDate: Plugin<[], Root> = () => (tree: Root, file: VFile) =>
  Effect.runPromise(entryDates(file.path).pipe(Effect.map((dates) => dated(tree, dates))));
