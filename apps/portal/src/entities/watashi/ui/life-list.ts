import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";

import { headline, labelsOf, recordLabel } from "#/entities/watashi/model/life-item.ts";
import type { LifeItemValue } from "#/entities/watashi/model/life-item.ts";
import { shownTime } from "#/shared/model/index.ts";
import { Row, RowList, TagList } from "#/shared/ui/index.ts";

const timeOf = (item: LifeItemValue): string =>
  pipe(
    Option.fromUndefinedOr(item.at ?? item.since ?? item.due),
    Option.match({ onNone: () => recordLabel(item.ref), onSome: shownTime }),
  );

/** @stability experimental */
export const LifeList = <Msg>({
  html,
  items,
  label,
}: Readonly<{
  html: Html.H<Msg>;
  items: readonly LifeItemValue[];
  label: string;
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
