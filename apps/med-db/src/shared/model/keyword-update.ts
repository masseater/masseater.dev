import { Command, Router } from "@effect/ui";
import type { Component } from "@effect/ui";
import { Option, String as Str, pipe } from "effect";

import { AppRoute } from "#/shared/routes/index.ts";
import type { AppRouteType } from "#/shared/routes/index.ts";

/** @stability experimental */
export const searchingFor = (
  route: Extract<AppRouteType, Readonly<{ _tag: "Videos" | "Songs" | "People" }>>,
  keyword: string,
): Command.Mapped<
  Command.Issued<Router.PatchOutcome, Router.PatchSearch, Router.PatchOutcome, "Effect">,
  Component.Noop
> =>
  Router.patchSearch(AppRoute, route, {
    keyword: pipe(keyword, Option.liftPredicate(Str.isNonEmpty), Option.getOrUndefined),
  }).pipe(Command.asNoop);
