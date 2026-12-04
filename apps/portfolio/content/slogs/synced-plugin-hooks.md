---
title: "The coordinator did not ignore mstyle. Its hooks never ran (as of 2026-12-04)"
description: "Agents seemed to skip the mstyle plugin, so a gate went in, and it showed no effect. In sessions with no repository, the hooks of the synced plugin failed on a missing dependency and exited without a trace. Installing the dependencies at session start and finding the synced principles plugin fixed it."
tags: ["Claude Code", "mstyle", "Plugins"]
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

## What changes in the numbers

Two things look the same in the telemetry: a model that ignores an instruction, and a hook that never ran. Before this fix the coordinator left no record, so it was in neither count. The promptfoo runs used the marketplace copy and could not show the difference either.

When this was written, no thread had started after the fix. The only new sessions were four short scheduled runs, and each of them read the entry skill. Whether the share of sessions that read a playbook before editing rises has to be measured again on threads that start from now on.

[^skills-630]: masseater/skills #630. https://github.com/masseater/skills/pull/630

[^plugin-dependencies]: Claude Code Docs, plugin loading. https://code.claude.com/docs/en/plugins/loading

[^skills-635]: masseater/skills #635. https://github.com/masseater/skills/pull/635

[^ecosystems-380]: masseater/ecosystems #380. https://github.com/masseater/ecosystems/pull/380

[^skills-637]: masseater/skills #637. https://github.com/masseater/skills/pull/637
