#!/usr/bin/env node
import { runMain } from "@r_masseater/node-repo/node-main";

import { planDeploys } from "#/plan-deploys/index.ts";

runMain("deploy-stacks")(planDeploys);
