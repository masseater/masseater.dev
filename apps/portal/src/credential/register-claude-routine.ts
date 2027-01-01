import { commandService, ownerAccess } from "@r_masseater/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";

import { ReadClaudeAccounts } from "./read-claude-accounts.ts";

/** @stability experimental */
export class RegisterClaudeRoutine extends commandService<RegisterClaudeRoutine>()({
  access: ownerAccess(),
  impact: "reversible",
  args: {
    account: Schema.String,
    triggerId: Schema.String,
    token: Schema.RedactedFromValue(Schema.String),
  },
  success: Schema.Boolean,
  error: PortalFailed,
  invalidates: () => [ReadClaudeAccounts],
}) {}
