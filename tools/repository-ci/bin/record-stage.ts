#!/usr/bin/env node
import { runMain } from "@r_masseater/masseater-utils/node-main";

import { recordStage } from "#/record-stage/index.ts";

runMain("record-stage")(recordStage);
