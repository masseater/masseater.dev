---
title: "Starting Claude Project work from an API (as of 2026-11-29)"
description: "A Claude Project has no API that starts a thread. A request queue, schedules defined in code, and a read-only portal page now start its work on time, with the request row written about 9 seconds after the slot."
tags: ["Claude", "MCP", "Cloudflare"]
published: true
---

A Claude Project has no API that starts a thread. The only public entry point is the routine fire endpoint, which wakes one routine and returns a session[^routines-fire]. This note covers what now sits on top of it: a request queue, schedules defined in code, and a page that shows both. How the endpoint treats Project routines, and why it cannot carry the request text, is in [the earlier note](/slog/start-project-task-from-outside). The 403 described there is still open on 2026-11-29, and no maintainer has replied[^issue-102874].

## A request is a row and the routine only wakes a session

Every request is a row in a D1 table owned by [sundries](github:masseater/masseater.dev/apps/sundries), the MCP server that the project's sessions reach through the owner's portal. A row holds the text, the sender, the project, and the times at which it was created, taken and answered. Senders are other AIs through `send_to_claude`, CI notices such as a failed check on main, and schedules.

The queue exists because the fire call cannot carry text. After a row is written, the Worker fires the project's receiver routine with an empty body. The session that starts calls `take_claude_requests`, which stamps every untaken row as taken so that no second session picks it up. The session hands each request to the project's coordinator, and the coordinator starts a work thread for it. When the work ends, `reply_to_request` writes the answer and the thread URL back to the row, and the sender reads both with `list_claude_replies`.

The Worker re-fires a project only when it holds an untaken row that was last woken more than 10 minutes ago. That caps the cron's fires at 6 per hour for each project, well under the limit of 30 per hour for one routine[^routines-fire]. A row that was taken and never answered stays as it is. Nothing queues it again, so the missing reply is the only sign of the failure.

## Schedules are a constant in the source

Until 2026-11-29 the schedule definitions lived in a D1 table that was edited through MCP tools. The owner found the split awkward:

:::masseater
あと定期実行のスケジュールタスクの定義もalchemyでやりたいよな。DBに分離してあるの不便そう
:::

The definitions are now [an array in the sundries source](github:masseater/masseater.dev/apps/sundries/src/shared/config/schedules.ts), and the Alchemy stack deploys it with the Worker. The same stack gives the Worker one cron trigger that runs every minute. Each definition has an id, a name, a description, a cron expression, a time zone, a prompt, an enabled flag, and optionally a model and a project. A test decodes the whole array against a schema, so a cron expression or a time zone that does not parse fails the test.

Most prompts are one line that names a skill to run. The procedure stays in the skill, and the definition says only when and with which model. A change is a pull request, and git keeps the history that a revisions table used to keep.

## One cron expands every definition

The Worker does not register a trigger per schedule. Every minute it reads the enabled definitions, expands each cron expression in its own time zone with Effect's `Cron`, and takes the slots that fall in the last 10 minutes. It inserts one row for each slot. A unique index on the schedule id and the slot makes the insert idempotent. The overlapping windows of consecutive minutes create no duplicates, and a minute in which the Worker failed is covered by the next ones. Then the Worker wakes every project that holds untaken rows.

## Six runs measured on 2026-11-29

The rows of six runs were read through `list_schedules` on 2026-11-29. The three time columns are the gaps from the slot to the insert, from the insert to the take, and from the take to the reply.

| Schedule                  | Slot (JST)  | Row written after slot | Taken after row | Answered after taken |
| ------------------------- | ----------- | ---------------------- | --------------- | -------------------- |
| smoke-test                | 11-28 23:45 | 9.2 s                  | 122.2 s         | 13.6 s               |
| dependency-updates        | 04:00       | 9.3 s                  | 80.7 s          | 3 h 29 min           |
| marketplace-install-check | 04:38       | 9.5 s                  | 66.5 s          | 89 s                 |
| memory-tidy               | 09:09       | 9.4 s                  | 77.2 s          | 150 s                |
| integrated-audit          | 09:40       | 9.2 s                  | 76.8 s          | 508 s                |
| daily-check               | 14:10       | 9.0 s                  | 63.1 s          | 5.5 s                |

The row appeared 9.0 to 9.5 seconds after every slot. A session took it 63 to 122 seconds later. The last column measures the work and not the path, so it ranges from seconds to hours.

## The portal shows the same rows

The owner's portal has a read-only `/schedules` page behind Cloudflare Access. The list gives each schedule's time in Japanese, its next run, its last result and whether it is enabled. The detail page adds the prompt exactly as the model receives it, the next three runs, the record of each slot, the reply text and the thread link. It has no edit control, because a schedule changes through a pull request. `list_schedules` returns the same data to an AI through MCP.

[^routines-fire]: Trigger a routine through the API. Claude Platform Docs. https://platform.claude.com/docs/en/api/claude-code/routines-fire

[^issue-102874]: Routines API: firing a Project's routine returns 403 "this project is paused" although the Project is active. anthropics/claude-code#102874. https://github.com/anthropics/claude-code/issues/102874
