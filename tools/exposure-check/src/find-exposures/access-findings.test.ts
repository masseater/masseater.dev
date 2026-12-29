import { mcpServiceTokenPolicy } from "@masseater.dev/exposure-protocol/service-token";
import { ownerPaths, signInPaths } from "@masseater.dev/exposure-protocol/sign-in-path";
import { Array as Arr, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { fingerprint, privateSurface } from "#/exposure/index.ts";
import type { AccessApp, Inventory } from "#/exposure/index.ts";

import { accessFindings } from "./access-findings.ts";

/** @hime5 exposure-check.access-findings.test.owner */
const OWNER = { name: "owner", decision: "allow", include: ["email"] };

/** @hime5 exposure-check.access-findings.test.service-token */
const SERVICE_TOKEN = {
  name: mcpServiceTokenPolicy(),
  decision: "non_identity",
  include: ["serviceToken"],
};

/** @hime5 exposure-check.access-findings.test.any-token */
const ANY_TOKEN = {
  name: "any token",
  decision: "non_identity",
  include: ["anyValidServiceToken"],
};

/** @hime5 exposure-check.access-findings.test.looser */
const LOOSER = { name: "with ip", decision: "non_identity", include: ["serviceToken", "ip"] };

const appOf = (name: string, type: string): AccessApp => ({
  name,
  type,
  destinations: [`${name}.masseater.dev`],
  publicPaths: [],
  policies: [OWNER, SERVICE_TOKEN, ANY_TOKEN, LOOSER],
  oauth: true,
});

/** @hime5 exposure-check.access-findings.test.inventory */
const inventory: Inventory = {
  zones: ["masseater.dev"],
  workersSubdomain: "owner",
  apps: [
    appOf("portal", "mcp_portal"),
    appOf("holon", "mcp"),
    appOf("watashi", "self_hosted"),
    appOf("kikite", "self_hosted"),
  ],
  scripts: [],
  domains: [],
  routes: [],
  buckets: [],
  records: [],
  mcpServers: [],
  pages: [],
  repositories: [],
};

test("宣言した service token のポリシーは MCP のアプリと宣言したホストでだけ通し、ほかの機械向けポリシーは見つける", () => {
  const found = pipe(
    accessFindings({ inventory, surface: { hosts: [], workers: [], repositories: [] } }),
    Arr.map(fingerprint),
  );

  expect(found).toStrictEqual([
    "access-policy:portal/any token",
    "access-policy:portal/with ip",
    "access-policy:holon/any token",
    "access-policy:holon/with ip",
    "access-policy:watashi/any token",
    "access-policy:watashi/with ip",
    `access-policy:kikite/${mcpServiceTokenPolicy()}`,
    "access-policy:kikite/any token",
    "access-policy:kikite/with ip",
  ]);
});

test("だれでもサインインできると宣言したパスは見つけず、同じホストのほかのパスは見つける", () => {
  const anyone = { name: "anyone", decision: "allow", include: ["everyone"] };
  const signIn = { ...appOf("sign-in", "self_hosted"), policies: [anyone] };
  const [path = ""] = signInPaths();
  const scene = (destinations: readonly string[]): readonly string[] => {
    const seen = { ...inventory, apps: [{ ...signIn, destinations }] };
    const remembered = { hosts: [], workers: [], repositories: [] };
    const surface = privateSurface({ inventory: seen, remembered });
    return [
      ...surface.hosts,
      ...pipe(accessFindings({ inventory: seen, surface }), Arr.map(fingerprint)),
    ];
  };

  expect(scene([path])).toStrictEqual([]);
  expect(scene([path, `${path}/admin`])).toStrictEqual([
    "artifacts.masseater.dev",
    "access-policy:sign-in/anyone",
  ]);
});

test("持ち主だけのパスと宣言した所は、ホストを丸ごと守ることを求めず、だれを通すかは見る", () => {
  const app = { ...appOf("agents", "self_hosted"), destinations: ownerPaths() };
  const findingsOf = (policies: AccessApp["policies"]): readonly string[] => {
    const seen = { ...inventory, apps: [{ ...app, policies }] };
    const surface = privateSurface({
      inventory: seen,
      remembered: { hosts: [], workers: [], repositories: [] },
    });
    return [
      ...surface.hosts,
      ...pipe(accessFindings({ inventory: seen, surface }), Arr.map(fingerprint)),
    ];
  };

  expect(findingsOf([OWNER])).toStrictEqual([]);
  expect(findingsOf([OWNER, ANY_TOKEN])).toStrictEqual(["access-policy:agents/any token"]);
});
