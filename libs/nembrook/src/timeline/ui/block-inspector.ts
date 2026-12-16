import { Icon } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { clock } from "@r_masseater/quinvaro";
import { Array as Arr, Option, pipe } from "effect";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Minus, Plus, Trash2 } from "lucide";
import type { IconNode } from "lucide";

import { signed } from "#/format.ts";
import { PlayButton } from "#/preview-audio/index.ts";
import { endOf } from "#/project/index.ts";
import type { Picked, Field, Markup, TimelineMessage } from "#/timeline/model/index.ts";
import { sourceSeconds, TimelinePageMessage, blockPlayId, FIELD } from "#/timeline/model/index.ts";

import type { Board } from "./board.ts";

/** @hime5 nembrook.block-inspector.start */
const START = 0;

/** @hime5 nembrook.block-inspector.next */
const NEXT = 1;

/** @hime5 nembrook.block-inspector.back */
const BACK = -1;

/** @hime5 nembrook.block-inspector.copy */
const COPY = { play: "このブロックを聴く", remove: "ブロックを削除" } as const;

/** @hime5 nembrook.timeline.ui.block-inspector.stepper */
interface Stepper {
  readonly field: Field;
  readonly label: string;
  readonly value: string;
  readonly down: readonly [string, IconNode];
  readonly up: readonly [string, IconNode];
}

/** @hime5 nembrook.timeline.ui.block-inspector.part */
type Part = HtmlElement<TimelineMessage, "div">;

/** @hime5 nembrook.timeline.ui.block-inspector.press */
interface Press {
  readonly id: string;
  readonly field: Field;
  readonly way: readonly [string, IconNode];
  readonly delta: number;
}

const StepButton = (
  html: Markup,
  { id, field, way: [label, node], delta }: Press,
): HtmlElement<TimelineMessage, "button"> =>
  html.button
    .class("btn ico")
    .attrs({ type: "button", "aria-label": label })
    .on("click", TimelinePageMessage.ClickedStep({ id, field, delta }))
    .children(Icon(html, { node }));

const Step = (html: Markup, id: string, stepper: Stepper): Part => {
  const buttons = html.div
    .class("step")
    .children(
      StepButton(html, { id, field: stepper.field, way: stepper.down, delta: BACK }),
      html.output.class("mono").children(stepper.value),
      StepButton(html, { id, field: stepper.field, way: stepper.up, delta: NEXT }),
    );
  return html.div
    .key(stepper.field)
    .class("field")
    .children(html.span.class("cap").children(stepper.label), buttons);
};

const steppersOf = ({ block, song }: Picked): readonly Stepper[] => [
  {
    field: FIELD.src,
    label: "原曲の位置",
    value: clock(sourceSeconds({ block, song, offset: START })),
    down: ["原曲の位置を 1 小節前へ", ChevronLeft],
    up: ["原曲の位置を 1 小節後ろへ", ChevronRight],
  },
  {
    field: FIELD.len,
    label: "長さ",
    value: `${block.bars} 小節`,
    down: ["1 小節短くする", Minus],
    up: ["1 小節長くする", Plus],
  },
  {
    field: FIELD.shift,
    label: "移調",
    value: signed(block.shift),
    down: ["半音下げる", Minus],
    up: ["半音上げる", Plus],
  },
  {
    field: FIELD.at,
    label: "置く小節",
    value: String(block.at + NEXT),
    down: ["1 小節前へ動かす", ChevronLeft],
    up: ["1 小節後ろへ動かす", ChevronRight],
  },
  {
    field: FIELD.layer,
    label: "レイヤー",
    value: String(block.layer + NEXT),
    down: ["上のレイヤーへ", ChevronUp],
    up: ["下のレイヤーへ", ChevronDown],
  },
];

const Fields = (html: Markup, picked: Picked): Part => {
  const { block, song } = picked;
  const steps = pipe(
    steppersOf(picked),
    Arr.map((stepper) => Step(html, block.id, stepper)),
  );
  const headline = html.div
    .class("headline")
    .children(
      html.h2(song.title),
      html.span.class("cap mono").children(`小節 ${block.at + NEXT}–${endOf(block)}`),
    );
  return html.div.class("col").children(headline, html.div.class("fields").children(steps));
};

/** @stability experimental */
export const BlockInspector = ({
  board: { html, playback },
  picked,
}: Readonly<{ board: Board; picked: Picked }>): HtmlElement<TimelineMessage, "section"> => {
  const { id } = picked.block;
  const play = PlayButton({
    html,
    playback,
    id: blockPlayId(id),
    label: COPY.play,
    text: Option.some(COPY.play),
    onPress: TimelinePageMessage.ClickedPlayBlock({ id }),
  });
  const remove = html.button
    .class("btn")
    .attr("type", "button")
    .on("click", TimelinePageMessage.ClickedDeleteBlock({ id }))
    .children(Icon(html, { node: Trash2 }), COPY.remove);
  const acts = html.div.class("col narrow").children(html.div.class("acts").children(play, remove));
  return html.section.key(`block:${id}`).class("inspect").children(Fields(html, picked), acts);
};
