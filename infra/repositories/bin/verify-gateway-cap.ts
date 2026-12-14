#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runVerifyGatewayCap } = await import("#/verify-gateway-cap-command.ts");

runVerifyGatewayCap();
