import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { shownTime } from "#/model/index.ts";
import { Row, RowList, TagList } from "#/ui/index.ts";
import { headline, labelsOf, recordLabel } from "#/watashi/life-item.ts";
import type { LifeItemValue } from "#/watashi/life-item.ts";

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
}>): HtmlElement<Msg, "ul"> =>
  RowList({ html, label }).children(
    pipe(
      items,
      Arr.map((item) =>
        Row({
          html,
          lead: timeOf(item),
          children: [
            html.p
              .class("text-foreground text-sm leading-relaxed break-words whitespace-pre-wrap")
              .children(headline(item)),
            TagList({ html, tags: [recordLabel(item.ref), ...labelsOf(item)] }),
          ],
        }).key(item.ref),
      ),
    ),
  );
