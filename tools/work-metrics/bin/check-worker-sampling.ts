import { runMainWith } from "@r_masseater/node-repo/node-main";
import { Layer } from "effect";

import { runCheckWorkerSampling } from "#/check-worker-sampling/index.ts";
import pkg from "#package.json" with { type: "json" };

runCheckWorkerSampling(import.meta.dirname).pipe(
  runMainWith({ serviceName: pkg.name, services: Layer.empty }),
);
