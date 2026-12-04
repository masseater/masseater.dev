---
title: "The coordinator did not ignore mstyle. Its hooks never ran (as of 2026-12-04)"
description: "Agents seemed to skip the mstyle plugin, so a gate went in, and it showed no effect. In sessions with no repository, the hooks of the synced plugin failed on a missing dependency and let everything through. Once they ran, they refused everything instead, because the check for a read skill and the dependencies lived where those sessions could not keep them."
tags: ["Claude Code", "プラグイン", "計測"]
published: true
---

mstyle is a Claude Code plugin in [masseater/skills](https://github.com/masseater/skills). It tells every agent which playbook to read for each kind of task, and its hooks stop the agent until it has read the entry skill. The owner kept finding agents that worked without reading it.

:::masseater
まーやっぱ君も読んでくれないんだよな どうしたもんかなあ
:::

The first guess was the usual one: the model reads the instructions and still skips them. A gate that blocks edits until a playbook is open went in on that guess[^skills-630]. The cause turned out to be different. In one kind of session the hooks had never run at all.

## The playbook gate showed no effect

The gate was measured with promptfoo and the Claude Agent SDK. The same 20 requests ran against the plugin before and after the gate, three times each. Two of the 20 were controls that should not lead to a playbook. The test cost 23 US dollars.

| Measure (18 cases × 3 runs = 54) | Before the gate | After the gate |
| --- | --- | --- |
| A playbook was suggested | 28 | 28 |
| A playbook was read | 51 | 48 |
| A playbook was read before the first edit | 51 | 47 |
| The reply named the playbook | 43 | 40 |

The version without the gate scored slightly higher. Fisher's exact test puts every difference between p = 0.32 and p = 0.65, so the gate made no difference that this sample can see. In these runs the model already read a playbook more than 90 percent of the time.

Real sessions did not look like that. The telemetry of the plugin records each skill and file a session touches and sends it at the end of the session. For sessions that started in the hours before the gate, only 3 of the 6 sessions that edited a file had opened a playbook first. Something that the test did not reproduce was missing in real use.

## One session type left no trace

The telemetry had records from 17 of the 18 threads in the project. The missing one was the coordinator, the session that talks with the owner and starts the other threads.

:::masseater
なんで効かないのかが問題じゃん
:::

Thread sessions and the coordinator load plugins from different places. A thread works in a repository, and the repository settings enable the plugins from the marketplace. Claude Code copies a marketplace plugin into its cache and installs the dependencies in its `package.json`. The coordinator has no repository. It loads only the copies that claude.ai syncs from the account into `~/.claude/plugins/synced/`. Those copies contain the files of the plugin and no `node_modules`.

Every hook of mstyle is TypeScript that imports `@r_masseater/masseater-utils`. In the synced copy each hook stopped with `ERR_MODULE_NOT_FOUND` and exited with code 1. Claude Code treats exit code 1 from a hook as a non-blocking error, so the session went on as if no hook existed. The gate that should have stopped the coordinator, the telemetry that should have recorded it and the check at the end of the turn all failed the same way.

## Installing the dependencies at session start

The plugin documentation of Claude Code covers this case: when the automatic install cannot provide a dependency, a hook installs it into the persistent data directory of the plugin[^plugin-dependencies]. That directory is `${CLAUDE_PLUGIN_DATA}`, and it survives across sessions.

Each plugin that has dependencies now carries `hooks/install-deps.sh` and runs it on `SessionStart`[^skills-635]. When the plugin has no `node_modules`, the script copies `package.json` into the data directory, runs `npm install --omit=dev` there and links `node_modules` in the plugin to it. A lock directory makes parallel sessions wait for one install, and a copy of the installed `package.json` marks a finished install. A marketplace copy already has `node_modules`, so the script does nothing there. On a synced copy with no dependencies, the install took about 5 seconds.

The script is a shell script because it has to run before any TypeScript can. msch, the repository checker, rejects shell scripts except the `SessionStart` hook of a repository. It now also accepts a script that the `SessionStart` hook of a plugin calls[^ecosystems-380].

## The first working hook blocked everything

Once the hooks ran, the coordinator could not start threads. A different hook of mstyle stops commands and edits when the principles plugin is not enabled. It decided that from `enabledPlugins` in the settings files. The coordinator has no settings that name the plugin, because it gets the principles plugin from the account sync. The hook treated a loaded plugin as missing.

The check before the merge had missed this. In the test container, the user settings enabled the principles plugin from the marketplace, so the hook found it there. Turning off the marketplace plugins with `--settings` does not change what the hook reads from the settings file. With empty settings and only the synced copy in place, the old hook blocked `date` and the fixed one let it through. The hook now falls back to the `manifest.json` of the account sync when the settings do not name the plugin[^skills-637].

## Reading the skill did not count

The next morning the coordinator was stopped again, this time by the hook that asks the agent to read mstyle first. It had called the Skill tool with `mstyle:mstyle` and loaded the body, yet every later call, including the tools it uses to reply to the owner, was refused for about 40 minutes.

:::masseater
「読んだ」の判定」をどう持ってんのかを技術的に説明しろいうてんの
:::

The hook ran on every tool call and decided "read" in this order:

1. If the call itself is the Skill tool, let it through without checking.
2. If the marker file `/tmp/mstyle-read/<session_id>` exists, let it through.
3. Otherwise read the transcript at `transcript_path` from the hook input, and let it through if a line calls the Skill tool with `mstyle`.
4. Otherwise refuse with "mstyle スキルを読むこと。".

The marker was meant to be written when the Skill call loads mstyle. In the code, step 1 returned before the marker was ever written, so the Skill call never left a marker. Thread sessions hid this, because step 3 found the Skill call in their transcript. The coordinator had neither: it had no `/tmp/mstyle-read/` and no transcript file at that path. So the hook refused every tool forever.

The block lifted at about 02:55 UTC, but not because the check passed. The account sync had rebuilt the plugin folder during the session and removed the `node_modules` link that the session start had made. Every hook then failed on the missing module again and let everything through without a word. The same rebuild happened in the test container at 01:30 UTC.

## Keeping the state where the hook can always find it

The owner's suggestion was simpler than any fix to the transcript search:

:::masseater
jsonとセッションidで管理でいいんじゃねーかな
:::

The hook no longer reads the transcript. When a call reads mstyle or one of its playbooks, the hook records it in `reads/<session_id>.json` in the data directory of the plugin, and every later call checks only that file[^skills-reads]. The Skill call writes the record before it is let through. Calls to `mcp__hearthbot__*`, which the coordinator uses to answer the owner, are never refused, so a wrong decision can no longer make it unable to say what went wrong.

Every hook of these plugins now starts through the same install script, not only the session start hook. The script restores the `node_modules` link when a sync has removed it, which takes a few milliseconds when the dependencies are already in the data directory. msch now accepts a script that any hook of a plugin calls[^ecosystems-391].

## What changes in the numbers

Two things look the same in the telemetry: a model that ignores an instruction, and a hook that never ran. Before this fix the coordinator left no record, so it was in neither count. The promptfoo runs used the marketplace copy and could not show the difference either.

A hook can fail in two directions, and both happened here. When its dependencies were missing it failed open and said nothing, so the coordinator looked like a model that ignored the rules. When its state was missing it failed closed and refused everything, so the coordinator could not even report the problem. In both cases the cause was where the plugin kept what it needed: dependencies in a folder that the sync replaces, and the "read" state in a transcript that some sessions do not have.

Whether the share of sessions that read a playbook before editing rises has to be measured again on threads that start after these fixes.

[^skills-630]: masseater/skills #630. https://github.com/masseater/skills/pull/630

[^plugin-dependencies]: Claude Code Docs, plugin loading. https://code.claude.com/docs/en/plugins/loading

[^skills-635]: masseater/skills #635. https://github.com/masseater/skills/pull/635

[^ecosystems-380]: masseater/ecosystems #380. https://github.com/masseater/ecosystems/pull/380

[^skills-637]: masseater/skills #637. https://github.com/masseater/skills/pull/637

[^skills-reads]: masseater/skills #641. https://github.com/masseater/skills/pull/641

[^ecosystems-391]: masseater/ecosystems #391. https://github.com/masseater/ecosystems/pull/391
