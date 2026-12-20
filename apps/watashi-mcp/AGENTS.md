# watashi-mcp

This workspace is the MCP server `watashi.masseater.dev/mcp`. It holds the owner's personal data: life records, AI agents' work notes and the household ledger.

The whole of `watashi.masseater.dev` sits behind Cloudflare Access (`ownerMcpAccess` with `serviceToken: true`). Its Managed OAuth signs in MCP clients and the local CLI, and agents without a browser, such as the cloud hook that sends conversations, pass the shared MCP service token (policy `mcp-portal-service-token`) with the `CF-Access-Client-Id` and `CF-Access-Client-Secret` headers. The app keeps no login or tokens of its own: the API reads the Access JWT and treats one without an email as the service token. Do not add a bypass to the Access app.

Do not write life records from work notes. The reverse is fine; keep the grounds in `evidence`. Tools for what the owner makes and publishes go in sundries, not here.

The ledger tables (`ledger_*`) take bank and card CSVs as the source of truth, so writes keep no revisions. They are therefore exempt from the lint rule that limits writes to `*-writer.server.ts`. The data shape is based on team-mirai/marumie (AGPL-3.0).

- Searched tables have a `search_key` column that SQLite triggers in the migrations keep up to date (see `@masseater.dev/like-pattern`). When a searched column changes, recreate its triggers in a new migration.

- Do not split tools by table. A tool takes the record or view as an argument.
- Fill the life records from imports such as Twilog by having an AI search, read and organize them, then write with `life_write` (`source: imported`, the post URL as evidence). Add no table or sync job for it.
- Record names have two words or more. Store datetimes in UTC and return them labeled UTC with the JST beside them. Define the external IDs of books, anime and films as fields from the start. A kind or metric is a free word, but when a new one duplicates an existing one, the return value of the write says so.
- Records about other people are allowed. Keep them where nobody outside can see them.
- Use an `owner_trait` as soon as it is extracted, without waiting for approval. An LLM only decides which trait a case is about and writes one English sentence; candidates, checks, scope and revocation are mechanical. It runs on Workers AI inside a Durable Object, which is the one exception to the ban on LLM apps there.
- The summary of the owner (USER.md) is about 6,000 characters, written in two passes: merge the rules, then edit the whole. Rule IDs are strings such as `R12`.
