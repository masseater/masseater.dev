import { listReposAccessibleToInstallation } from "@distilled.cloud/github/apps";
import type { GithubOpContext } from "@distilled.cloud/github/Protocol";
import { Array as Arr, Effect, Option, Stream } from "effect";

import { OWNER } from "#/credential/index.ts";

/** @hime5 repositories.installed-repositories.page-size */
const PAGE_SIZE = 100;

/** @hime5 repositories.installed-repositories.installed-repository */
export type InstalledRepository = Readonly<{
  id: number;
  name: string;
  private: boolean;
  archived: boolean;
}>;

/**
 * @hime5 repositories.installed-repositories.installed-repositories
 * @internal
 */
export const installedRepositories: Effect.Effect<
  readonly InstalledRepository[],
  never,
  GithubOpContext
> = listReposAccessibleToInstallation
  .items({ per_page: PAGE_SIZE })
  .pipe(
    Stream.runCollect,
    Effect.orDie,
    Effect.map(
      Arr.filter((repository) =>
        Option.exists(Option.fromNullishOr(repository.owner), ({ login }) => login === OWNER),
      ),
    ),
  );
