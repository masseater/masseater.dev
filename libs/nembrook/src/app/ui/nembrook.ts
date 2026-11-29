import { Component } from "@effect/ui";

import { services } from "#/app/config/services.ts";

import { NembrookNoDeps } from "./frame.ts";

/** @stability experimental */
// oxlint-disable-next-line effecttsgo/missing-pipeable-signature -- Effect UI components are called as (html, options)
export const Nembrook = NembrookNoDeps.pipe(Component.provide(services));
