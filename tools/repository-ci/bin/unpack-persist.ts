#!/usr/bin/env node
import { runMain } from "@r_masseater/masseater-utils/node-main";

import { unpackPersist } from "#/features/archive-persist/index.ts";

runMain("unpack-persist")(unpackPersist);
