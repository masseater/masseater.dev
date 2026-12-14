#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runMain } = await import("@r_masseater/node-repo/node-main");
const { reportDeployFailure } = await import("#/report-deploy-failure/index.ts");

runMain("deploy-failure")(reportDeployFailure);
