import { listForUser } from "@distilled.cloud/github/repos";
import { mustSucceed } from "@r_masseater/node-repo/process";
import { Array as Arr, Effect, FileSystem, Path, Stream, pipe } from "effect";

/** @hime5 public-checkouts.owner */
const OWNER = "masseater";

/** @hime5 public-checkouts.page-size */
const PAGE_SIZE = 100;

/** @hime5 public-checkouts.concurrency */
const CONCURRENCY = 4;

/** @hime5 public-checkouts.clone */
const CLONE = ["clone", "--quiet", "--depth", "1", "--no-tags"];

/** @hime5 public-checkouts.checkout */
export type Checkout = Readonly<{ repository: string; directory: string }>;

/** @hime5 public-checkouts.active-names */
const activeNames = listForUser.items({ username: OWNER, type: "owner", per_page: PAGE_SIZE }).pipe(
  Stream.runCollect,
  Effect.map((repositories) =>
    pipe(
      repositories,
      Arr.filter(({ archived, fork }) => archived !== true && !fork),
      Arr.map(({ name }) => name),
    ),
  ),
);

const cloned = Effect.fn(function* cloned(repository: string, parent: string) {
  const path = yield* Path.Path;
  const directory = path.join(parent, repository);
  yield* mustSucceed({
    command: "git",
    args: [...CLONE, `https://github.com/${OWNER}/${repository}.git`, directory],
  });
  return { repository, directory } satisfies Checkout;
});

/**
 * @hime5 public-checkouts.public-checkouts
 * @internal
 */
export const publicCheckouts = Effect.gen(function* publicCheckouts() {
  const fileSystem = yield* FileSystem.FileSystem;
  const parent = yield* fileSystem.makeTempDirectoryScoped();
  const names = yield* activeNames;
  return yield* Effect.forEach(names, (repository) => cloned(repository, parent), {
    concurrency: CONCURRENCY,
  });
});
