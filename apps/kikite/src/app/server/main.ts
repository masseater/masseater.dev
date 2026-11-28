import { runMain } from "@r_masseater/node-main";
import { Layer } from "effect";

import { API_PORT } from "#/shared/config/index.ts";

import { serveApi } from "./serve.ts";

serveApi(API_PORT).pipe(Layer.launch, runMain("kikite-server"));
