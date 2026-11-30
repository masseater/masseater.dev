#!/usr/bin/env node
import { runMain } from "@r_masseater/masseater-utils/node-main";

import { findPersistRun } from "#/features/find-persist-run/index.ts";

runMain("find-persist-run")(findPersistRun);
