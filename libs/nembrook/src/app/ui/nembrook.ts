import { Component } from "@effect/ui";

import { services } from "#/app/config/services.ts";

import { NembrookNoDeps } from "./frame.ts";

/** @stability experimental */
export const Nembrook = NembrookNoDeps.pipe(Component.provide(services));
