#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runDeleteAccessPolicies } = await import("#/delete-access-policies-command.ts");

runDeleteAccessPolicies();
