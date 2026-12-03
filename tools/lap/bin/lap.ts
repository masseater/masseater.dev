#!/usr/bin/env node
import { runMain } from "@r_masseater/masseater-utils/node-main";
import { Effect } from "effect";

import { lap } from "#/app/lap.ts";

lap.pipe(Effect.scoped, runMain("lap"));
