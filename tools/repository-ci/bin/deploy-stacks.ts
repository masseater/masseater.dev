#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runMain } = await import("@r_masseater/node-repo/node-main");
const { planDeploys } = await import("#/plan-deploys/index.ts");

runMain("deploy-stacks")(planDeploys);
