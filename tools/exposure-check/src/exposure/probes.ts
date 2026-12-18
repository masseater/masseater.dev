import { Array as Arr, Boolean as Bool, Option, String as Str, pipe } from "effect";
import type { HttpMethod } from "effect/http";

import type { Scene } from "./fingerprint.ts";
import type { Inventory } from "./inventory.ts";
import { WILDCARD, coveringApp } from "./surface.ts";

/** @hime5 exposure-check.probes.probe-purpose */
export type ProbePurpose = "access" | "mcp" | "oauth-discovery";

/** @hime5 exposure-check.probes.probe */
export type Probe = Readonly<{
  purpose: ProbePurpose;
  subject: string;
  method: Extract<HttpMethod.HttpMethod, "GET" | "POST">;
  url: string;
}>;

/** @hime5 exposure-check.probes.probe-outcome */
export type ProbeOutcome =
  | Readonly<{ _tag: "Answered"; status: number; location: string }>
  | Readonly<{ _tag: "Gone" }>
  | Readonly<{ _tag: "Unreachable"; reason: string }>;

/** @hime5 exposure-check.probes.probe-result */
export type ProbeResult = Readonly<{ probe: Probe; outcome: ProbeOutcome }>;

/** @hime5 exposure-check.probes.mcp-path */
const MCP_PATH = "/mcp";

/** @hime5 exposure-check.probes.oauth-discovery-path */
const OAUTH_DISCOVERY_PATH = "/.well-known/oauth-protected-resource";

/** @hime5 exposure-check.probes.mcp-portal */
const MCP_PORTAL = "mcp_portal";

/** @hime5 exposure-check.probes.mcp-list-tools */
export const MCP_LIST_TOOLS = '{"jsonrpc":"2.0","id":1,"method":"tools/list"}';

/** @hime5 exposure-check.probes.access-login-suffix */
const ACCESS_LOGIN_SUFFIX = ".cloudflareaccess.com";

/** @hime5 exposure-check.probes.unauthorized */
const UNAUTHORIZED = 401;

/** @hime5 exposure-check.probes.forbidden */
const FORBIDDEN = 403;

/** @hime5 exposure-check.probes.moved */
const MOVED = 301;

/** @hime5 exposure-check.probes.found */
const FOUND = 302;

/** @hime5 exposure-check.probes.see-other */
const SEE_OTHER = 303;

/** @hime5 exposure-check.probes.temporary-redirect */
const TEMPORARY_REDIRECT = 307;

/** @hime5 exposure-check.probes.permanent-redirect */
const PERMANENT_REDIRECT = 308;

/** @hime5 exposure-check.probes.ok */
export const OK = 200;

/** @hime5 exposure-check.probes.refused */
const REFUSED: readonly number[] = [UNAUTHORIZED, FORBIDDEN];

/** @hime5 exposure-check.probes.redirects */
const REDIRECTS: readonly number[] = [
  MOVED,
  FOUND,
  SEE_OTHER,
  TEMPORARY_REDIRECT,
  PERMANENT_REDIRECT,
];

const inZones =
  (zones: readonly string[]) =>
  (host: string): boolean =>
    pipe(
      zones,
      Arr.some((zone) => host === zone || Str.endsWith(`.${zone}`)(host)),
    );

const accessProbes = (host: string, nonce: string): readonly Probe[] => [
  { purpose: "access", subject: host, method: "GET", url: `https://${host}/` },
  { purpose: "access", subject: host, method: "POST", url: `https://${host}/` },
  { purpose: "access", subject: host, method: "GET", url: `https://${host}/${nonce}` },
];

const mcpProbe = (url: string): Probe => ({ purpose: "mcp", subject: url, method: "POST", url });

const discoveryProbe = (host: string): Probe => ({
  purpose: "oauth-discovery",
  subject: host,
  method: "GET",
  url: `https://${host}${OAUTH_DISCOVERY_PATH}`,
});

const hostProbes =
  (inventory: Inventory, nonce: string) =>
  (host: string): readonly Probe[] => {
    const apps = coveringApp(inventory)(host);
    const portal = pipe(
      apps,
      Arr.some((app) => app.type === MCP_PORTAL),
    );
    const oauth = pipe(
      apps,
      Arr.some((app) => app.oauth),
    );
    return [
      ...Bool.match(portal, {
        onFalse: () => accessProbes(host, nonce),
        onTrue: () => [mcpProbe(`https://${host}${MCP_PATH}`)],
      }),
      ...Bool.match(oauth, {
        onFalse: (): readonly Probe[] => [],
        onTrue: () => [discoveryProbe(host)],
      }),
    ];
  };

const hostnameOf = (url: string): Option.Option<string> =>
  Option.liftThrowable((text: string) => Str.toLowerCase(new URL(text).hostname))(url);

const mcpServerProbes = (inventory: Inventory): readonly Probe[] =>
  pipe(
    inventory.mcpServers,
    Arr.map((server) => server.url),
    Arr.filter((url) => Option.exists(hostnameOf(url), inZones(inventory.zones))),
    Arr.dedupe,
    Arr.map(mcpProbe),
  );

export const planProbes = ({
  inventory,
  surface,
  nonce,
}: Scene & Readonly<{ nonce: string }>): readonly Probe[] => [
  ...pipe(
    surface.hosts,
    Arr.filter((host) => !Str.startsWith(WILDCARD)(host)),
    Arr.flatMap(hostProbes(inventory, nonce)),
  ),
  ...mcpServerProbes(inventory),
];

const redirectsToAccess = (location: string): boolean =>
  pipe(
    Option.liftThrowable(() => new URL(location))(),
    Option.exists((url) => Str.endsWith(ACCESS_LOGIN_SUFFIX)(url.hostname)),
  );

export const isRefused = ({
  status,
  location,
}: Readonly<{ status: number; location: string }>): boolean =>
  Arr.contains(REFUSED, status) || (Arr.contains(REDIRECTS, status) && redirectsToAccess(location));
