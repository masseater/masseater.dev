import { CredentialsFromEnv } from "@distilled.cloud/cloudflare/Credentials";
import { deleteDatabase, listDatabases } from "@distilled.cloud/cloudflare/d1";
import { deleteBucket, deleteObjects, listObjects } from "@distilled.cloud/cloudflare/r2";
import { deleteSiteInfo, listSiteInfos } from "@distilled.cloud/cloudflare/rum";
import {
  deleteDomain,
  deleteObservabilityDestination,
  deleteRoute,
  deleteScript,
  listDomains,
  listObservabilityDestinations,
  listRoutes,
} from "@distilled.cloud/cloudflare/workers";
import {
  deleteAccessApplicationForAccount,
  listAccessApplicationsForAccount,
} from "@distilled.cloud/cloudflare/zero-trust";
import { listZones } from "@distilled.cloud/cloudflare/zones";
import { runMain } from "@r_masseater/node-repo/node-main";
import { Array as Arr, Config, Console, Effect, Layer, Option, Stream, pipe } from "effect";
import { FetchHttpClient } from "effect/http";

/** @hime5 retire-worker.retire-worker-command.page-size */
const PAGE_SIZE = 1000;

/** @hime5 retire-worker.retire-worker-command.keys-of */
const keysOf = Effect.fn(function* keysOf(accountId: string, bucketName: string) {
  const { result } = yield* listObjects({ accountId, bucketName, perPage: PAGE_SIZE });
  return pipe(
    result,
    Arr.map(({ key }) => Option.fromNullishOr(key)),
    Arr.getSomes,
  );
});

/** @hime5 retire-worker.retire-worker-command.retire-bucket */
const retireBucket = Effect.fn(function* retireBucket(accountId: string, bucketName: string) {
  let keys = yield* keysOf(accountId, bucketName);
  while (Arr.isReadonlyArrayNonEmpty(keys)) {
    yield* deleteObjects({ accountId, bucketName, body: keys });
    yield* Console.log(`deleted ${keys.length} objects from ${bucketName}`);
    keys = yield* keysOf(accountId, bucketName);
  }
  yield* deleteBucket({ accountId, bucketName });
  yield* Console.log(`deleted bucket ${bucketName}`);
});

/** @hime5 retire-worker.retire-worker-command.retire-database */
const retireDatabase = Effect.fn(function* retireDatabase(accountId: string, name: string) {
  const { result } = yield* listDatabases({ accountId, name });
  const matches = pipe(
    result,
    Arr.filter((database) => database.name === name),
    Arr.map(({ uuid }) => Option.fromNullishOr(uuid)),
    Arr.getSomes,
  );
  yield* Effect.forEach(
    matches,
    (databaseId) =>
      deleteDatabase({ accountId, databaseId }).pipe(
        Effect.andThen(Console.log(`deleted database ${name}`)),
      ),
    { concurrency: 1, discard: true },
  );
});

/** @hime5 retire-worker.retire-worker-command.retire-access-app */
const retireAccessApp = Effect.fn(function* retireAccessApp(accountId: string, domain: string) {
  const apps = yield* listAccessApplicationsForAccount
    .items({ accountId, domain })
    .pipe(Stream.runCollect);
  const matches = pipe(
    apps,
    Arr.filter((app) => "domain" in app && app.domain === domain),
    Arr.map(({ id }) => Option.fromNullishOr(id)),
    Arr.getSomes,
  );
  yield* Effect.forEach(
    matches,
    (appId) =>
      deleteAccessApplicationForAccount({ accountId, appId }).pipe(
        Effect.andThen(Console.log(`deleted access application ${domain}`)),
      ),
    { concurrency: 1, discard: true },
  );
});

/** @hime5 retire-worker.retire-worker-command.retire-web-analytics */
const retireWebAnalytics = Effect.fn(function* retireWebAnalytics(accountId: string, host: string) {
  const sites = yield* listSiteInfos.items({ accountId }).pipe(Stream.runCollect);
  const matches = pipe(
    sites,
    Arr.filter((site) => site.host === host),
    Arr.map(({ siteTag }) => Option.fromNullishOr(siteTag)),
    Arr.getSomes,
  );
  yield* Effect.forEach(
    matches,
    (siteId) =>
      deleteSiteInfo({ accountId, siteId }).pipe(
        Effect.andThen(Console.log(`deleted web analytics site ${host}`)),
      ),
    { concurrency: 1, discard: true },
  );
});

/** @hime5 retire-worker.retire-worker-command.retire-trace-destination */
const retireTraceDestination = Effect.fn(function* retireTraceDestination(
  accountId: string,
  name: string,
) {
  const destinations = yield* listObservabilityDestinations
    .items({ accountId })
    .pipe(Stream.runCollect);
  yield* Effect.forEach(
    pipe(
      destinations,
      Arr.filter((destination) => destination.name === name),
    ),
    ({ slug }) =>
      deleteObservabilityDestination({ accountId, slug }).pipe(
        Effect.andThen(Console.log(`deleted trace destination ${name}`)),
      ),
    { concurrency: 1, discard: true },
  );
});

/** @hime5 retire-worker.retire-worker-command.retire-routes */
const retireRoutes = Effect.fn(function* retireRoutes(accountId: string, worker: string) {
  const routes = yield* listZones.items({ account: { id: accountId } }).pipe(
    Stream.flatMap(({ id: zoneId }) =>
      listRoutes.items({ zoneId }).pipe(
        Stream.filter(({ script }) => script === worker),
        Stream.map(({ id: routeId, pattern }) => ({ zoneId, routeId, pattern })),
      ),
    ),
    Stream.runCollect,
  );
  yield* Effect.forEach(
    routes,
    ({ zoneId, routeId, pattern }) =>
      deleteRoute({ zoneId, routeId }).pipe(
        Effect.andThen(Console.log(`deleted route ${pattern}`)),
      ),
    { concurrency: 1, discard: true },
  );
});

/** @hime5 retire-worker.retire-worker-command.retire-script */
const retireScript = Effect.fn(function* retireScript(accountId: string, worker: string) {
  const keepScript = yield* Config.Boolean("KEEP_SCRIPT").pipe(Config.withDefault(false));
  const domains = yield* listDomains({ accountId, service: worker });
  yield* Effect.forEach(
    domains.result,
    ({ id, hostname }) =>
      deleteDomain({ accountId, domainId: id }).pipe(
        Effect.andThen(Console.log(`deleted domain ${hostname}`)),
      ),
    { concurrency: 1, discard: true },
  );
  yield* retireRoutes(accountId, worker).pipe(
    Effect.andThen(deleteScript({ accountId, scriptName: worker, force: true })),
    Effect.andThen(Console.log(`deleted worker ${worker}`)),
    Effect.when(Effect.succeed(!keepScript)),
  );
});

/** @hime5 retire-worker.retire-worker-command.when-set */
const whenSet = Effect.fn(function* whenSet<Result, Failure, Services>(
  setting: string,
  retire: (name: string) => Effect.Effect<Result, Failure, Services>,
) {
  const name = yield* Config.option(Config.String(setting));
  yield* name.pipe(
    Option.map(retire),
    Option.getOrElse(() => Effect.void),
  );
});

/** @hime5 retire-worker.retire-worker-command.retire-worker */
const retireWorker = Effect.gen(function* retireWorker() {
  const accountId = yield* Config.String("CLOUDFLARE_ACCOUNT_ID");
  yield* whenSet("WORKER", (name) => retireScript(accountId, name));
  yield* whenSet("BUCKET", (name) => retireBucket(accountId, name));
  yield* whenSet("DATABASE", (name) => retireDatabase(accountId, name));
  yield* whenSet("ACCESS_DOMAIN", (name) => retireAccessApp(accountId, name));
  yield* whenSet("WEB_ANALYTICS_HOST", (name) => retireWebAnalytics(accountId, name));
  yield* whenSet("TRACE_DESTINATION", (name) => retireTraceDestination(accountId, name));
});

/** @hime5 retire-worker.retire-worker-command.services */
const services = CredentialsFromEnv.pipe(Layer.provideMerge(FetchHttpClient.layer));

export const runRetireWorker = (): void => {
  services.pipe(
    Layer.build,
    Effect.flatMap((context) => Effect.provideContext(retireWorker, context)),
    Effect.scoped,
    runMain("retire-worker"),
  );
};
