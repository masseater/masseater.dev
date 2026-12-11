import { Array as Arr, DateTime, Effect, Option, Schema, String as Str, pipe } from "effect";
import type { Root, RootContent, Yaml } from "mdast";
import { simpleGit } from "simple-git";
import type { Plugin } from "unified";
import type { VFile } from "vfile";
import { isMap, parseDocument, stringify } from "yaml";

/** @hime5 entry-markdown.remark-git-date.git */
const git = simpleGit();

/** @hime5 entry-markdown.compile-markdown.remark-git-date.dates */
export type Dates = Readonly<{ date: string; updated: string }>;

const taggedError = Schema.TaggedError;

class GitLogFailed extends taggedError<GitLogFailed, { readonly brand: unique symbol }>()(
  "GitLogFailed",
  { message: Schema.String },
) {}

const commitDates = (path: string): Effect.Effect<readonly string[]> =>
  Effect.tryPromise({
    try: () => git.raw(["log", "--follow", "--format=%cs", "--", path]),
    catch: (cause) => GitLogFailed.make({ message: String(cause) }),
  }).pipe(
    Effect.map((stdout) => pipe(stdout, Str.split("\n"), Arr.filter(Str.isNonEmpty))),
    Effect.orElseSucceed(() => []),
  );

/** @hime5 entry-markdown.remark-git-date.today */
const today: Effect.Effect<string> = DateTime.now.pipe(Effect.map(DateTime.formatIsoDateUtc));

export const entryDates = (path: string): Effect.Effect<Dates> =>
  Effect.all({ commits: commitDates(path), fallback: today }, { concurrency: 1 }).pipe(
    Effect.map(({ commits, fallback }) => ({
      date: pipe(
        Arr.last(commits),
        Option.getOrElse(() => fallback),
      ),
      updated: pipe(
        Arr.head(commits),
        Option.getOrElse(() => fallback),
      ),
    })),
  );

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
