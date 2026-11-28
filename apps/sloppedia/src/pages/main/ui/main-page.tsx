import { MainView } from "@masseater.dev/sloppedia";
import { getRouteApi } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { wiki } from "#/shared/wiki/index.ts";

const route = getRouteApi("/_wiki/");

export const MainPage = (): ReactNode => {
  const articles = route.useLoaderData();
  return <MainView articles={articles} config={wiki} />;
};
