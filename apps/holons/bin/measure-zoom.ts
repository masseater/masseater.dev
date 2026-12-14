#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runMeasureZoom } = await import("#/measure-zoom-command.ts");

runMeasureZoom();
