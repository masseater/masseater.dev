import { enableCompileCache } from "node:module";

enableCompileCache();

const { runImageSizes } = await import("#/image-sizes-command.ts");

runImageSizes();
