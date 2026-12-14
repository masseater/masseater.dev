#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runDeleteSecrets } = await import("#/delete-secrets-command.ts");

runDeleteSecrets();
