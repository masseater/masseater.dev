import type { verbatim } from "@r_masseater/plover";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { HitRow } from "#/slide/hit-row.ts";
import type { HitValue } from "#/slide/slides.ts";
import { RowList } from "#/ui/index.ts";

/** @stability experimental */
export const HitList = <Msg>({
  html,
  label,
  hits,
}: Readonly<{
  html: Html.H<Msg>;
  label: ReturnType<typeof verbatim>;
  hits: readonly HitValue[];
}>): ReturnType<Html.H<Msg>["ul"]["attr"]> =>
  RowList({ html, label }).children(
    pipe(
      hits,
      Arr.map((hit) => HitRow({ html, hit })),
    ),
  );
