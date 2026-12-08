#!/usr/bin/env node
import { runMain } from "@r_masseater/node-repo/node-main";

import { packPersist } from "#/archive-persist/index.ts";

runMain("pack-persist")(packPersist);
