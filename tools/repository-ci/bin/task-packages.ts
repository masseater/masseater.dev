#!/usr/bin/env node
import { runMain } from "@r_masseater/node-repo/node-main";

import { listTaskPackages } from "#/list-task-packages/index.ts";

runMain("task-packages")(listTaskPackages);
