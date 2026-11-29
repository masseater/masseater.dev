import type { Component, Router, View } from "@effect/ui";
import type { BrowserHost } from "@effect/ui/html";

/** @stability experimental */
export type SiteApp<
  Name extends string,
  Model,
  Msg,
  Events,
  Services,
  Elements extends View.Elements,
  Routes extends Router.Routes,
> = Component.Members<
  Name,
  { readonly route: Routes["Type"] },
  Model,
  Msg,
  Events,
  Services,
  Elements,
  unknown
> &
  BrowserHost.HtmlRoot<Elements>;
