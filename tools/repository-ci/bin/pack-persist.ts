#!/usr/bin/env node
import { runMain } from "@r_masseater/masseater-utils/node-main";

import { packPersist } from "#/archive-persist/index.ts";

runMain("pack-persist")(packPersist);
