#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runSecretKeys } = await import("#/secret-keys-command.ts");

runSecretKeys();
