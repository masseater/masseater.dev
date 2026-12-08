import { MCP_SERVICE_TOKEN_POLICY } from "@masseater.dev/exposure-protocol/service-token";
import { Array as Arr, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { fingerprint } from "#/exposure/index.ts";
import type { AccessApp, Inventory } from "#/exposure/index.ts";

import { accessFindings } from "./access-findings.ts";

/** @hime5 exposure-check.access-findings.test.owner */
const OWNER = { name: "owner", decision: "allow", include: ["email"] };

/** @hime5 exposure-check.access-findings.test.service-token */
const SERVICE_TOKEN = {
  name: MCP_SERVICE_TOKEN_POLICY,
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
    `access-policy:kikite/${MCP_SERVICE_TOKEN_POLICY}`,
    "access-policy:kikite/any token",
    "access-policy:kikite/with ip",
  ]);
});
