#!/usr/bin/env node
import { runMain } from "@r_masseater/masseater-utils/node-main";

import { planDeploys } from "#/features/plan-deploys/index.ts";

runMain("deploy-stacks")(planDeploys);
