import {
  MCP_SERVICE_TOKEN_POLICY,
  SERVICE_TOKEN_APP_TYPES,
  SERVICE_TOKEN_HOSTS,
} from "@masseater.dev/exposure-protocol/service-token";
import { Array as Arr, pipe } from "effect";

import { finding, accessApps, hostOf, isCovered } from "#/exposure/index.ts";
import type { Finding, Scene, AccessApp, AccessPolicy, Inventory } from "#/exposure/index.ts";

/** @hime5 exposure-check.access-findings.allowing-decisions */
const ALLOWING_DECISIONS: readonly string[] = ["allow"];

/** @hime5 exposure-check.access-findings.restricting-decisions */
const RESTRICTING_DECISIONS: readonly string[] = ["deny"];

/** @hime5 exposure-check.access-findings.owner-rules */
const OWNER_RULES: readonly string[] = ["email", "emailList", "group"];

/** @hime5 exposure-check.access-findings.service-decision */
const SERVICE_DECISION = "non_identity";

/** @hime5 exposure-check.access-findings.service-token-rule */
const SERVICE_TOKEN_RULE = "serviceToken";

const isServed =
  (inventory: Inventory) =>
  (host: string): boolean =>
    pipe(
      inventory.domains,
      Arr.some((domain) => domain.hostname === host),
    ) ||
    pipe(
      inventory.routes,
      Arr.some((route) => hostOf(route.pattern) === host),
    ) ||
    pipe(
      inventory.records,
      Arr.some((record) => record.name === host),
    );

const missingAccess = ({ inventory, surface }: Scene): readonly Finding[] =>
  pipe(
    surface.hosts,
    Arr.filter(isServed(inventory)),
    Arr.filter((host) => !isCovered(inventory)(host)),
    Arr.map((host) =>
      finding({
        kind: "access-missing",
        subject: host,
        detail: `${host} を丸ごと守る Access のアプリが無い`,
      }),
    ),
  );

const isOwnerOnly = (policy: AccessPolicy): boolean =>
  Arr.contains(ALLOWING_DECISIONS, policy.decision) &&
  Arr.isReadonlyArrayNonEmpty(policy.include) &&
  pipe(
    policy.include,
    Arr.every((rule) => Arr.contains(OWNER_RULES, rule)),
  );

const admitsServiceToken = (app: AccessApp): boolean =>
  Arr.contains(SERVICE_TOKEN_APP_TYPES, app.type) ||
  (Arr.isReadonlyArrayNonEmpty(app.destinations) &&
    pipe(
      app.destinations,
      Arr.every((destination) => Arr.contains(SERVICE_TOKEN_HOSTS, hostOf(destination))),
    ));

const isDeclaredServiceToken =
  (app: AccessApp) =>
  (policy: AccessPolicy): boolean =>
    admitsServiceToken(app) &&
    policy.name === MCP_SERVICE_TOKEN_POLICY &&
    policy.decision === SERVICE_DECISION &&
    Arr.join(policy.include, " ") === SERVICE_TOKEN_RULE;

const isOpenPolicy =
  (app: AccessApp) =>
  (policy: AccessPolicy): boolean =>
    !Arr.contains(RESTRICTING_DECISIONS, policy.decision) &&
    !isOwnerOnly(policy) &&
    !isDeclaredServiceToken(app)(policy);

const openPolicies = (app: AccessApp): readonly Finding[] =>
  pipe(
    app.policies,
    Arr.filter(isOpenPolicy(app)),
    Arr.map((policy) =>
      finding({
        kind: "access-policy",
        subject: `${app.name}/${policy.name}`,
        detail: `Access のアプリ ${app.name} のポリシー ${policy.name}（${policy.decision}、${Arr.join(policy.include, "・")}）が持ち主以外を通す`,
      }),
    ),
  );

const publicOverrides = (app: AccessApp): readonly Finding[] =>
  pipe(
    app.publicPaths,
    Arr.map((path) =>
      finding({
        kind: "access-override",
        subject: `${app.name}${path}`,
        detail: `Access のアプリ ${app.name} が ${path} を認証なしで通す`,
      }),
    ),
  );

export const accessFindings = (scene: Scene): readonly Finding[] => [
  ...missingAccess(scene),
  ...pipe(accessApps(scene.inventory), Arr.flatMap(openPolicies)),
  ...pipe(accessApps(scene.inventory), Arr.flatMap(publicOverrides)),
];
