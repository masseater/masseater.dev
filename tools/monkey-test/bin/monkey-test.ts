#!/usr/bin/env node
import { start } from "@r_masseater/node-repo/command";

import manifest from "#package.json" with { type: "json" };

const { CredentialsFromEnv } = await import("@distilled.cloud/github/Credentials");
const { Command } = await import("effect/cli");
const { monkeyTest } = await import("#/monkey-test.ts");

start(manifest, { command: monkeyTest.pipe(Command.provide(CredentialsFromEnv)) });
