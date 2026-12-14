#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runRenderMedley } = await import("#/render-medley-command.ts");

runRenderMedley();
