#!/usr/bin/env node
import { runMain } from "@r_masseater/node-repo/node-main";

import { unpackPersist } from "#/archive-persist/index.ts";

runMain("unpack-persist")(unpackPersist);
