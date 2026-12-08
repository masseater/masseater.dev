import { Component } from "effect/ui";

import { services } from "#/config/index.ts";

import { NembrookNoDeps } from "./frame.ts";

/** @stability experimental */
export const Nembrook = NembrookNoDeps.pipe(Component.provide(services));
