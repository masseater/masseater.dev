#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runDeleteRepositories } = await import("#/delete-repositories-command.ts");

runDeleteRepositories();
