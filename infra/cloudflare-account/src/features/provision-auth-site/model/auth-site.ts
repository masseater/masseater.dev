import { Website, Workers } from "@alchemy.run/cloudflare";
import { compatibility } from "@masseater.dev/plover/stack";
import { makeRandom } from "alchemy";
import { Array as Arr, Effect, Hash, Match, Option, pipe } from "effect";

import { JAPAN_PLACEMENT } from "#/shared/config/index.ts";

const AUTH_REQUESTS_PER_MINUTE = 60;

export type AuthSiteServing =
  | Readonly<{ kind: "domain" }>
  | Readonly<{ kind: "paths"; zoneName: string; paths: readonly string[] }>;

export type AuthSiteFramework = "start" | "plover";

export interface AuthSiteProps<Bindings> {
  readonly domain: string;
  readonly name: Option.Option<string>;
  readonly bindings: Bindings;
  readonly cpuMs: number;
  readonly framework?: AuthSiteFramework;
  readonly serving?: AuthSiteServing;
}

const DOMAIN_SERVING: AuthSiteServing = { kind: "domain" };

type ViteEnvironments = Readonly<{ viteEnvironments?: { entry: string; children: string[] } }>;

const environmentsOf = (framework: AuthSiteFramework): ViteEnvironments =>
  Match.value(framework).pipe(
    Match.when("start", () => ({ viteEnvironments: { entry: "ssr", children: ["rsc"] } })),
    Match.orElse(() => ({})),
  );

const DETACHED = Option.getOrNull(Option.none());

type ServingProps =
  | Readonly<{ domain: string }>
  | Readonly<{ domain: null; routes: { pattern: string; zoneName: string }[] }>;

const servingProps = (domain: string, serving: AuthSiteServing): ServingProps =>
  Match.value(serving).pipe(
    Match.discriminatorsExhaustive("kind")({
      domain: () => ({ domain }),
      paths: ({ zoneName, paths }) => ({
        domain: DETACHED,
        routes: pipe(
          paths,
          Arr.map((path) => ({ pattern: `${domain}${path}`, zoneName })),
        ),
      }),
    }),
  );

export const authSite = Effect.fn("authSite")(function* authSite<Bindings extends object>({
  domain,
  name,
  bindings,
  cpuMs,
  framework = "plover",
  serving = DOMAIN_SERVING,
}: AuthSiteProps<Bindings>) {
  const BETTER_AUTH_SECRET = yield* makeRandom("BetterAuthSecret");
  const AUTH_LIMITER = Workers.RateLimit("AUTH_LIMITER", {
    namespaceId: Math.abs(Hash.string(domain)),
    simple: { limit: AUTH_REQUESTS_PER_MINUTE, period: 60 },
  });
  return yield* Website.Vite("Web", {
    ...Option.match(name, { onNone: () => ({}), onSome: (siteName) => ({ name: siteName }) }),
    compatibility: { date: compatibility.date, flags: [...compatibility.flags] },
    logpush: true,
    limits: { cpuMs },
    placement: JAPAN_PLACEMENT,
    ...servingProps(domain, serving),
    workersDev: false,
    env: { ...bindings, BETTER_AUTH_SECRET, AUTH_LIMITER },
    ...environmentsOf(framework),
  });
});
