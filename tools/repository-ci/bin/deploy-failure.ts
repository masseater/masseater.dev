#!/usr/bin/env node
import { runMain } from "@r_masseater/masseater-utils/node-main";

import { reportDeployFailure } from "#/report-deploy-failure/index.ts";

runMain("deploy-failure")(reportDeployFailure);
