import { enableCompileCache } from "node:module";

enableCompileCache();

const { runMainWith } = await import("@r_masseater/node-repo/node-main");
const { Layer } = await import("effect");
const { runCheckWorkerSampling } = await import("#/check-worker-sampling/index.ts");
const { default: pkg } = await import("#package.json", { with: { type: "json" } });

runCheckWorkerSampling(import.meta.dirname).pipe(
  runMainWith({ serviceName: pkg.name, services: Layer.empty }),
);
