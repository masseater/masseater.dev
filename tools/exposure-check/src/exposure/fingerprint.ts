import { Boolean as Bool } from "effect";

import type { Inventory } from "./inventory.ts";
import type { Surface } from "./surface.ts";

/** @hime5 exposure-check.fingerprint.finding-kind */
export type FindingKind =
  | "open-host"
  | "open-mcp"
  | "unreachable"
  | "oauth-discovery"
  | "access-missing"
  | "access-policy"
  | "access-override"
  | "workers-dev"
  | "preview-urls"
  | "unprotected-entrypoint"
  | "shared-storage"
  | "public-bucket"
  | "dns-only"
  | "tunnel"
  | "pages"
  | "repository-public";

/** @hime5 exposure-check.fingerprint.finding */
export type Finding = Readonly<{ kind: FindingKind; subject: string; detail: string }>;

/** @hime5 exposure-check.fingerprint.scene */
export type Scene = Readonly<{ inventory: Inventory; surface: Surface }>;

export const finding = (found: Finding): Finding => found;

export const findingIf =
  (condition: boolean) =>
  (found: () => Finding): readonly Finding[] =>
    Bool.match(condition, { onFalse: () => [], onTrue: () => [found()] });

export const fingerprint = (found: Finding): string => `${found.kind}:${found.subject}`;
