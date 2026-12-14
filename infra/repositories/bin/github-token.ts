#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runGithubToken } = await import("#/github-token-command.ts");

runGithubToken();
