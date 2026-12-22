import { Command } from "effect/cli";

import { githubCredentials } from "#/api/index.ts";

import { ciCommand } from "./ci-command.ts";
import { claudeCommand } from "./claude-command.ts";
import { cloudflareCommand } from "./cloudflare-command.ts";
import { cloudflareGovernorCommand } from "./cloudflare-governor-command.ts";
import { lintCommand } from "./lint-command.ts";
import { pullRequestsCommand } from "./pull-requests-command.ts";
import { spansCommand } from "./spans-command.ts";
import { translationsCommand } from "./translations-command.ts";

/**
 * @hime5 work-metrics.cli.cli
 * @internal
 */
export const cli = Command.make("work-metrics").pipe(
  Command.withSubcommands([
    pullRequestsCommand,
    cloudflareCommand,
    cloudflareGovernorCommand,
    translationsCommand,
    lintCommand,
    claudeCommand,
    spansCommand,
    ciCommand,
  ]),
  Command.provide(githubCredentials),
);
