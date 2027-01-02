import { Schema } from "effect";

import { PERMISSION_LEVEL, PERMISSION_LEVELS } from "./permission-level.ts";
import type { PermissionLevel } from "./permission-level.ts";

export const permissionLevel = (): Schema.Literals<typeof PERMISSION_LEVELS> =>
  Schema.Literals(PERMISSION_LEVELS);

export const writeUnless = (level: PermissionLevel | undefined): PermissionLevel =>
  level ?? PERMISSION_LEVEL.write;
