import { Array as Arr, Clock, Console, Effect, Option, Schema } from "effect";
import { Command, Flag } from "effect/cli";

import { findCustomDomains, findPublicHosts } from "#/find-public-hosts/index.ts";
import { lineOf, sortedFindings } from "#/finding/index.ts";
import type { Finding } from "#/finding/index.ts";
import { seedOfDay } from "#/horde-seed/index.ts";
import { probeDocGenerator } from "#/probe-doc-generator/index.ts";
import { listPublishedBins, probePublishedCli } from "#/probe-published-cli/index.ts";
import { fuzzMcp, judgePortalCalls, planPortalCalls } from "#/probe-tools/index.ts";
import { readAccessTokens } from "#/read-access-tokens/index.ts";
import {
  desktopTargetsOf,
  findDesktopApps,
  siteTargetsOf,
  unleashGremlins,
} from "#/unleash-gremlins/index.ts";

const taggedError = Schema.TaggedError;

class FindingsFound extends taggedError<FindingsFound, { readonly brand: unique symbol }>()(
  "FindingsFound",
  { count: Schema.Finite },
) {}

/** @hime5 monkey-test.monkey-test.none */
const NONE = 0;

/** @hime5 monkey-test.monkey-test.any-count */
const ANY_COUNT = 0;

/** @hime5 monkey-test.monkey-test.portal */
type Portal = Readonly<{
  tools: Option.Option<string>;
  servers: readonly string[];
  outcomes: Option.Option<string>;
}>;

/** @hime5 monkey-test.monkey-test.options */
type Options = Readonly<{
  hosts: readonly string[];
  seed: Option.Option<number>;
  portal: Portal;
}>;

const judge = (findings: readonly Finding[]): Effect.Effect<number, FindingsFound> =>
  Arr.match(findings, {
    onEmpty: () => Effect.succeed(NONE),
    onNonEmpty: (some) => FindingsFound.make({ count: some.length }),
  });

const hordeSeed = (given: Option.Option<number>): Effect.Effect<number> =>
  Option.match(given, {
    onSome: (seed) => Effect.succeed(seed),
    onNone: () => Clock.currentTimeMillis.pipe(Effect.map((now) => seedOfDay(now))),
  });

const probeSites = Effect.fn("monkey.sites")(function* probeSites(options: Options, seed: number) {
  const publicHosts = yield* findPublicHosts(options.hosts);
  const tokens = yield* readAccessTokens();
  const apps = yield* findDesktopApps();
  const pages = yield* unleashGremlins([
    ...siteTargetsOf({ publicHosts, tokens, seed }),
    ...desktopTargetsOf({ apps, seed }),
  ]);
  const domains = yield* findCustomDomains(options.hosts);
  const tools = yield* fuzzMcp({ domains, tokens, seed });
  return [...pages, ...tools];
});

const report = Effect.fn("monkey.report")(function* report(
  input: Readonly<{ seed: number; findings: readonly Finding[] }>,
) {
  yield* Effect.forEach(input.findings, (found) => Console.log(`monkey.finding ${lineOf(found)}`), {
    concurrency: 1,
  });
  yield* Console.log(
    `monkey.done seed=${String(input.seed)} findings=${String(input.findings.length)}`,
  );
});

const throughPortal = Effect.fn("monkey.portal")(function* throughPortal(
  input: Readonly<{ toolsFile: string; portal: Portal; seed: number }>,
) {
  const relay = { toolsFile: input.toolsFile, servers: input.portal.servers, seed: input.seed };
  return yield* Option.match(input.portal.outcomes, {
    onNone: () =>
      planPortalCalls(relay).pipe(
        Effect.flatMap((plan) => Console.log(plan)),
        Effect.as(NONE),
      ),
    onSome: (outcomesFile) =>
      judgePortalCalls({ ...relay, outcomesFile }).pipe(
        Effect.map(sortedFindings),
        Effect.tap((findings) => report({ seed: input.seed, findings })),
        Effect.flatMap(judge),
      ),
  });
});

const everything = Effect.fn("monkey.all")(function* everything(options: Options, seed: number) {
  const published = yield* listPublishedBins();
  const cli = yield* probePublishedCli(published);
  const docs = yield* probeDocGenerator({ published, seed });
  const sites = yield* probeSites(options, seed);
  const findings = sortedFindings([...cli, ...docs, ...sites]);
  yield* report({ seed, findings });
  return yield* judge(findings);
});

const monkey = Effect.fn("monkey.run")(function* monkey(options: Options) {
  const seed = yield* hordeSeed(options.seed);
  return yield* Option.match(options.portal.tools, {
    onNone: () => everything(options, seed),
    onSome: (toolsFile) => throughPortal({ toolsFile, portal: options.portal, seed }),
  });
});

/** @hime5 monkey-test.monkey-test.command */
const command = Command.make(
  "monkey-test",
  {
    hosts: Flag.String("host").pipe(Flag.atLeast(ANY_COUNT)),
    seed: Flag.Int("seed").pipe(Flag.optional),
    portal: {
      tools: Flag.String("portal-tools").pipe(Flag.optional),
      servers: Flag.String("portal-server").pipe(Flag.atLeast(ANY_COUNT)),
      outcomes: Flag.String("portal-outcomes").pipe(Flag.optional),
    },
  },
  monkey,
);

/**
 * @hime5 monkey-test.monkey-test.monkey-test
 * @internal
 */
export const monkeyTest = Command.run(command, { version: "0.0.0" });
