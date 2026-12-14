#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runPrivateNames } = await import("#/private-names-command.ts");

runPrivateNames();
