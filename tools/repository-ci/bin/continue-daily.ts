#!/usr/bin/env node
import { runMain } from "@r_masseater/node-repo/node-main";

import { continueDaily } from "#/continue-daily/index.ts";

runMain("continue-daily")(continueDaily);
