import { verbatim } from "@r_masseater/plover";
import { Text } from "@r_masseater/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { shownTime } from "#/show-time/index.ts";
import { Row, RowList, TagList } from "#/ui/index.ts";
import { headline, labelsOf, recordLabel } from "#/watashi/life-item.ts";
import type { LifeItemValue } from "#/watashi/life-item.ts";

type LocalizedText = ReturnType<typeof verbatim>;

const timeOf = (item: LifeItemValue): LocalizedText =>
  pipe(
    Option.fromUndefinedOr(item.at ?? item.since ?? item.due),
    Option.match({
      onNone: () => recordLabel(item.ref),
      onSome: (time) => verbatim(shownTime(time)),
    }),
  );

/** @stability experimental */
export const LifeList = <Msg>({
  html,
  items,
  label,
}: Readonly<{
  html: Html.H<Msg>;
  items: readonly LifeItemValue[];
  label: LocalizedText;
}>): ReturnType<Html.H<Msg>["ul"]["attr"]> =>
  RowList({ html, label }).children(
    pipe(
      items,
      Arr.map((item) =>
        Row({
          html,
          lead: timeOf(item),
          children: [
            Text(html.p, { size: "sm", preserve: true }).children(headline(item)),
            TagList({ html, tags: [recordLabel(item.ref), ...labelsOf(item)] }),
          ],
        }).key(item.ref),
      ),
    ),
  );
