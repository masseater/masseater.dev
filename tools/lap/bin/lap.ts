#!/usr/bin/env node
import { runMain } from "@r_masseater/node-repo/node-main";
import { Effect } from "effect";

import { lap } from "#/lap.ts";

lap.pipe(Effect.scoped, runMain("lap"));
