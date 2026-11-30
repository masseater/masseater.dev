#!/usr/bin/env node
import { runMain } from "@r_masseater/masseater-utils/node-main";

import { continueDaily } from "#/features/continue-daily/index.ts";

runMain("continue-daily")(continueDaily);
