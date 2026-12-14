import {
  Cluster,
  DomButton,
  DomToggle,
  Indicator,
  Swatch,
  Text,
  TimelineHead,
  Visible,
  dom,
  paintSeries,
  place,
  pressToggle,
} from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";

import { changeOf, namesOf, pressedIn } from "#/daw-view/mixing.ts";
import type { Change, Mixing, Switch } from "#/daw-view/mixing.ts";
import { sampleColor, trackColor } from "#/song/index.ts";
import type { Tint, Lane, Session, Track } from "#/song/index.ts";

import { messages } from "./messages.ts";

/** @hime5 daw-view.heads.legend-limit */
const LEGEND_LIMIT = 14;

/** @hime5 daw-view.heads.none */
const NONE = 0;

/** @hime5 daw-view.heads.signature */
const SIGNATURE = "signature";

/** @hime5 daw-view.heads.switch-tone */
const SWITCH_TONE: Readonly<Partial<Record<Switch, string>>> = { solo: "primary" };

/** @hime5 daw-view.heads.chrome */
export interface Chrome {
  readonly session: Session;
  readonly mixing: Mixing;
  readonly tint: Tint;
}

const switchesFor = (
  track: string,
): readonly Readonly<{ flip: Switch; label: string; says: string }>[] => [
  { flip: "mute", label: messages.text("mute"), says: messages.text("muteTrack", { track }) },
  { flip: "solo", label: messages.text("solo"), says: messages.text("soloTrack", { track }) },
];

const swatchOf = (color: string): HTMLElement => {
  const { node } = Swatch(dom("i"));
  paintSeries(node, color);
  return node;
};

const indicatorOf = (color: string): HTMLElement => {
  const { node } = Indicator(dom("i"));
  paintSeries(node, color);
  return node;
};

const switchesOf = (track: Track, mixing: Mixing): readonly HTMLElement[] => {
  if (!namesOf(mixing).includes(track.name)) {
    return [];
  }
  return pipe(
    switchesFor(track.name),
    Arr.map(({ flip, label, says }) =>
      DomToggle({ label: says, size: "xs", tone: SWITCH_TONE[flip] })
        .attrs({ "data-mix": flip, "data-of": track.name })
        .children(label),
    ),
  );
};

const headOf =
  ({ tint, mixing }: Chrome) =>
  (track: Track): HTMLElement => {
    const count = String(track.events.length);
    const counted = Text(dom("span"), { quiet: true, numeric: true });
    const select = DomButton()
      .attrs({ "data-track": track.name, title: `${track.name} — ${count}` })
      .children(
        indicatorOf(trackColor(tint)(track)),
        Text(dom("span"), { truncate: true }).children(track.name),
        Visible(counted, { from: "sm" }).children(count),
      );
    const node = TimelineHead(dom("div"))
      .attrs({ "data-head": track.name })
      .children(select, ...switchesOf(track, mixing));
    place(node, { blockSize: track.height });
    return node;
  };

const laneOf = (lane: Lane): HTMLElement => {
  const node = Text(TimelineHead(dom("div")), { quiet: true })
    .attrs({ "data-automation": lane.automation.name })
    .children(
      Text(dom("span"), { truncate: true }).children(lane.automation.name),
      Text(dom("span"), { numeric: true }).node,
    );
  place(node, { blockSize: lane.height });
  return node;
};

const signatureOf = ({ session, mixing, tint }: Chrome): string => {
  const lanes = pipe(
    session.lanes,
    Arr.map((lane) => lane.automation.name),
  );
  return pipe(
    session.tracks,
    Arr.map((track) => `${track.name}:${track.height}:${track.events.length}`),
    Arr.appendAll(lanes),
    Arr.appendAll(namesOf(mixing)),
    Arr.append(`${tint.lightness}:${tint.ink}`),
    Arr.join("|"),
  );
};

const stale = (node: HTMLElement, signature: string): boolean => {
  if (node.dataset[SIGNATURE] === signature) {
    return false;
  }
  node.dataset[SIGNATURE] = signature;
  return true;
};

export const buildHeads =
  (heads: HTMLElement) =>
  (chrome: Chrome): void => {
    if (stale(heads, signatureOf(chrome))) {
      const corner = Option.toArray(Option.fromNullishOr(heads.firstElementChild));
      const tracks = pipe(chrome.session.tracks, Arr.map(headOf(chrome)));
      heads.toggleAttribute("data-wide", chrome.mixing.channels.length > NONE);
      heads.replaceChildren(...corner, ...tracks, ...pipe(chrome.session.lanes, Arr.map(laneOf)));
    }
  };

const chipOf =
  (tint: Tint) =>
  (track: Track): HTMLElement =>
    DomToggle({ size: "sm" })
      .attrs({ "data-track": track.name })
      .children(swatchOf(trackColor(tint)(track)), track.name);

const allChip = (): HTMLElement =>
  DomToggle({ size: "sm" }).attrs({ "data-track": "" }).children("ALL");

export const buildChips =
  (chips: HTMLElement) =>
  (chrome: Chrome): void => {
    if (stale(chips, signatureOf(chrome))) {
      const tracks = pipe(chrome.session.tracks, Arr.map(chipOf(chrome.tint)));
      chips.replaceChildren(allChip(), ...tracks);
    }
  };

const pressed = (node: HTMLElement, selected: Option.Option<string>): boolean => {
  const name = node.dataset["track"] ?? "";
  if (node.dataset["slot"] === "toggle") {
    return name === Option.getOrElse(selected, () => "");
  }
  return Option.contains(selected, name);
};

export const syncSelection =
  (root: HTMLElement) =>
  (selected: Option.Option<string>): void => {
    for (const node of root.querySelectorAll<HTMLElement>("button[data-track]")) {
      const down = pressed(node, selected);
      pressToggle(node, down);
      const head = Option.fromNullishOr(node.parentElement);
      if (Option.isSome(head)) {
        head.value.toggleAttribute("data-selected", down && node.dataset["slot"] !== "toggle");
      }
    }
  };

export const switchAt = (event: MouseEvent): Option.Option<Change> =>
  pipe(
    Option.liftPredicate(event.target, (node): node is Element => node instanceof Element),
    Option.flatMapNullishOr((node) => node.closest<HTMLElement>("button[data-mix]")),
    Option.flatMap(changeOf),
  );

export const syncMixing =
  (heads: HTMLElement) =>
  ({ session, mixing }: Pick<Chrome, "session" | "mixing">): void => {
    for (const node of heads.querySelectorAll<HTMLElement>("button[data-mix]")) {
      const down = pipe(
        changeOf(node),
        Option.exists((change) => pressedIn(change.flip)(mixing).includes(change.name)),
      );
      pressToggle(node, down);
    }
    for (const track of session.tracks) {
      const head = heads.querySelector<HTMLElement>(`[data-head="${CSS.escape(track.name)}"]`);
      if (head !== null) {
        head.toggleAttribute("data-muted", !track.audible);
      }
    }
  };

const entryOf =
  (track: Track, tint: Tint) =>
  (sample: Readonly<{ name: string; count: number }>, index: number): HTMLElement =>
    Cluster(dom("span"), { gap: "xs", align: "center", nowrap: true }).children(
      swatchOf(sampleColor(tint)({ hue: track.hue, index })),
      `${sample.name} ×${sample.count}`,
    );

const overflow = (track: Track): readonly HTMLElement[] => {
  if (track.samples.length > LEGEND_LIMIT) {
    return [dom("span").children(`+${track.samples.length - LEGEND_LIMIT}`)];
  }
  return [];
};

export const paintLegend =
  (legend: HTMLElement) =>
  ({ track, tint }: Readonly<{ track: Option.Option<Track>; tint: Tint }>): void => {
    legend.toggleAttribute("hidden", Option.isNone(track));
    legend.replaceChildren();
    if (Option.isSome(track)) {
      const entry = entryOf(track.value, tint);
      const entries = pipe(track.value.samples, Arr.take(LEGEND_LIMIT), Arr.map(entry));
      legend.replaceChildren(...entries, ...overflow(track.value));
    }
  };
