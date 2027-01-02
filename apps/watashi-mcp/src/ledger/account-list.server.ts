import { asc } from "drizzle-orm";

import { query } from "#/db/index.server.ts";

import { accounts } from "./ledger.table.ts";

/** @hime5 watashi-mcp.account-store.server.list-accounts */
export const listAccounts = query((db) => db.select().from(accounts).orderBy(asc(accounts.id)));
