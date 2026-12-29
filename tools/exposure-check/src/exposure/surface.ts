import { publishingRepositories } from "@masseater.dev/exposure-protocol/public-repository";
import { ownerPaths, signInPaths } from "@masseater.dev/exposure-protocol/sign-in-path";
import { Array as Arr, Order, String as Str, pipe } from "effect";

import type { AccessApp, Inventory } from "./inventory.ts";

/** @hime5 exposure-check.surface.surface */
export type Surface = Readonly<{
  hosts: readonly string[];
  workers: readonly string[];
  repositories: readonly string[];
}>;

/** @hime5 exposure-check.surface.observed */
export type Observed = Readonly<{ inventory: Inventory; remembered: Surface }>;

/** @hime5 exposure-check.surface.access-types */
const ACCESS_TYPES: readonly string[] = ["self_hosted", "mcp_portal", "mcp"];

/** @hime5 exposure-check.surface.wildcard */
export const WILDCARD = "*.";

export const hostOf = (destination: string): string =>
  pipe(Str.split("/")(destination), Arr.headNonEmpty, Str.toLowerCase);

const isSignInOnly = (app: AccessApp): boolean =>
  Arr.isReadonlyArrayNonEmpty(app.destinations) &&
  pipe(
    app.destinations,
    Arr.every((destination) => Arr.contains(signInPaths(), destination)),
  );

const isAccessApp = (app: AccessApp): boolean =>
  Arr.contains(ACCESS_TYPES, app.type) && !isSignInOnly(app);

export const accessApps = (inventory: Inventory): readonly AccessApp[] =>
  pipe(inventory.apps, Arr.filter(isAccessApp));

const covers =
  (destination: string) =>
  (host: string): boolean =>
    destination === host ||
    (Str.startsWith(WILDCARD)(destination) &&
      Str.endsWith(Str.replace(WILDCARD, ".")(destination))(host));

const wholeHostDestinations = (app: AccessApp): readonly string[] =>
  pipe(
    app.destinations,
    Arr.filter((destination) => !Str.includes("/")(destination)),
    Arr.map(Str.toLowerCase),
  );

const coversHost =
  (host: string) =>
  (app: AccessApp): boolean =>
    pipe(
      wholeHostDestinations(app),
      Arr.some((destination) => covers(destination)(host)),
    );

export const coveringApp =
  (inventory: Inventory) =>
  (host: string): readonly AccessApp[] =>
    pipe(accessApps(inventory), Arr.filter(coversHost(host)));

export const isCovered =
  (inventory: Inventory) =>
  (host: string): boolean =>
    Arr.isReadonlyArrayNonEmpty(coveringApp(inventory)(host));

const union = (...lists: readonly (readonly string[])[]): readonly string[] =>
  pipe(
    lists,
    Arr.flatten,
    Arr.dedupe,
    Arr.sortWith((item: string) => item, Order.String),
  );

const privateHosts = ({ inventory, remembered }: Observed): readonly string[] =>
  union(
    pipe(
      accessApps(inventory),
      Arr.flatMap((app) => app.destinations),
      Arr.filter((destination) => !Arr.contains(ownerPaths(), destination)),
      Arr.map(hostOf),
    ),
    remembered.hosts,
  );

const privateWorkers = (
  { inventory, remembered }: Observed,
  hosts: readonly string[],
): readonly string[] => {
  const isPrivateHost = (host: string): boolean => Arr.contains(hosts, Str.toLowerCase(host));
  return union(
    pipe(
      inventory.domains,
      Arr.filter((domain) => isPrivateHost(domain.hostname)),
      Arr.map((domain) => domain.service),
    ),
    pipe(
      inventory.routes,
      Arr.filter((route) => isPrivateHost(hostOf(route.pattern))),
      Arr.map((route) => route.script),
    ),
    remembered.workers,
  );
};

const isPublished = (id: string): boolean => publishingRepositories().has(Number(id));

const privateIds = (inventory: Inventory): readonly string[] =>
  pipe(
    inventory.repositories,
    Arr.filter((repository) => repository.private),
    Arr.map((repository) => repository.id),
  );

const privateRepositories = ({ inventory, remembered }: Observed): readonly string[] =>
  pipe(
    union(privateIds(inventory), remembered.repositories),
    Arr.filter((id) => !isPublished(id)),
  );

export const privateSurface = (observed: Observed): Surface => {
  const hosts = privateHosts(observed);
  return {
    hosts,
    workers: privateWorkers(observed, hosts),
    repositories: privateRepositories(observed),
  };
};
