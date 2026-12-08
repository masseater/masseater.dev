#!/usr/bin/env node
import { runMain } from "@r_masseater/node-repo/node-main";

import { findPersistRun } from "#/find-persist-run/index.ts";

runMain("find-persist-run")(findPersistRun);
