import { ownerAccess, queryService } from "@r_masseater/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";

/** @hime5 portal.read-claude-accounts.most-accounts */
const MOST_ACCOUNTS = 50;

/** @stability experimental */
export class ReadClaudeAccounts extends queryService<ReadClaudeAccounts>()({
  access: ownerAccess(),
  success: Schema.Array(Schema.String),
  maxItems: MOST_ACCOUNTS,
  error: PortalFailed,
  ...FRESH,
}) {}
