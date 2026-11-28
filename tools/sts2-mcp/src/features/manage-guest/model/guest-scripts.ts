import { BRIDGE_BASE_PORT, JOIN_CLIENT_ID_BASE } from "@masseater.dev/sts2-protocol";
import { Array as Arr, Option, pipe } from "effect";

import { list, quote } from "#/shared/lib/powershell.ts";

type DevLoop = Readonly<{
  mods: readonly string[];
  instances: number;
  launch: boolean;
  build: boolean;
}>;

export type Deploy = Readonly<{ ref: string; mods: readonly string[] }>;

export type Launch = Readonly<{ instances: number; mods: readonly string[] }>;

export type Logs = Readonly<{ instance: number; lines: number }>;

const REPOSITORY = String.raw`C:\dev\masseater.dev`;
const DEV_LOOP = String.raw`${REPOSITORY}\apps\sts2-mods\vm\dev-loop.ps1`;
const INSTANCES_FILE = String.raw`C:\dev\logs\instances.json`;
const DEPLOYED_FILE = String.raw`C:\dev\logs\deployed.json`;
export const INSTALLED_PREFIX = "INSTALLED=";
export const WANTED_PREFIX = "WANTED=";
const SINGLE = 1;

const lines = (parts: readonly string[]): string => pipe(parts, Arr.join("\n"));

const flag = (enabled: boolean, name: string): readonly string[] => {
  if (enabled) {
    return [];
  }
  return [name];
};

const modsFlag = (mods: readonly string[]): readonly string[] => {
  if (Arr.isReadonlyArrayNonEmpty(mods)) {
    return [`-Mods ${list(mods)}`];
  }
  return [];
};

const devLoop = ({ mods, instances, launch, build }: DevLoop): string =>
  pipe(
    [
      `& ${quote(DEV_LOOP)}`,
      `-BridgeBasePort ${String(BRIDGE_BASE_PORT)}`,
      `-JoinClientIdBase ${String(JOIN_CLIENT_ID_BASE)}`,
      `-Instances ${String(instances)}`,
      ...modsFlag(mods),
      ...flag(launch, "-NoLaunch"),
      ...flag(build, "-SkipBuild"),
    ],
    Arr.join(" "),
  );

const fetchRef = (ref: string): readonly string[] => [
  `git -C ${quote(REPOSITORY)} fetch --quiet origin ${quote(ref)}`,
  "if ($LASTEXITCODE -ne 0) { exit 1 }",
];

export const inspectScript = (ref: Option.Option<string>): string =>
  lines([
    "$ErrorActionPreference = 'Stop'",
    ...pipe(
      ref,
      Option.match({
        onNone: () => [`Write-Output '${WANTED_PREFIX}'`],
        onSome: (name) => [
          ...fetchRef(name),
          `Write-Output ('${WANTED_PREFIX}' + (git -C ${quote(REPOSITORY)} rev-parse FETCH_HEAD))`,
        ],
      }),
    ),
    `if (Test-Path ${quote(DEPLOYED_FILE)}) { Write-Output ('${INSTALLED_PREFIX}' + (Get-Content ${quote(DEPLOYED_FILE)} -Raw).Trim()) }`,
  ]);

export const deployScript = ({ ref, mods }: Deploy): string =>
  lines([
    "$ErrorActionPreference = 'Stop'",
    ...fetchRef(ref),
    `git -C ${quote(REPOSITORY)} checkout --quiet --force --detach FETCH_HEAD`,
    "if ($LASTEXITCODE -ne 0) { exit 1 }",
    devLoop({ mods, instances: SINGLE, launch: false, build: true }),
    "if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }",
    `$record = @{ sha = (git -C ${quote(REPOSITORY)} rev-parse HEAD); mods = @(${list(mods)}) } | ConvertTo-Json -Compress`,
    `Set-Content -Path ${quote(DEPLOYED_FILE)} -Value $record -Encoding UTF8`,
    "exit 0",
  ]);

export const launchScript = ({ instances, mods }: Launch): string =>
  lines([devLoop({ mods, instances, launch: true, build: false }), "exit $LASTEXITCODE"]);

export const stopScript = lines([
  "Get-Process SlayTheSpire2 -ErrorAction SilentlyContinue | Stop-Process -Force",
  "Start-Sleep 2",
  "'running=' + @(Get-Process SlayTheSpire2 -ErrorAction SilentlyContinue).Count",
]);

export const logScript = ({ instance, lines: tail }: Logs): string =>
  lines([
    `$entry = (Get-Content ${quote(INSTANCES_FILE)} -Raw | ConvertFrom-Json) | Where-Object { $_.instance -eq ${String(instance)} }`,
    `if (-not $entry) { Write-Output 'instance ${String(instance)} has not been launched'; exit 1 }`,
    `Get-Content $entry.log -Tail ${String(tail)} -Encoding UTF8`,
  ]);
