import { runMain } from "@r_masseater/masseater-utils/node-main";
import { Layer } from "effect";

import { API_PORT } from "#/shared/config/index.ts";

import { serveApi } from "./serve.ts";

runMain("kikite")(serveApi(API_PORT).pipe(Layer.launch));
