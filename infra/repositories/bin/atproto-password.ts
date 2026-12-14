#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runAtprotoPassword } = await import("#/atproto-password-command.ts");

runAtprotoPassword();
