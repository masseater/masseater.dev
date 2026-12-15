import {
  Cluster,
  DomButton,
  DomDisclosure,
  DomDisclosureSummary,
  DomHeading,
  DomLink,
  DomToggle,
  List,
  Playhead,
  Scroller,
  Stack,
  Surface,
  Text,
  Timeline,
  TimelineBody,
  TimelineHead,
  TimelineHeads,
  TimelineLanes,
  dom,
  place,
  pressToggle,
} from "@masseater.dev/plover/ui";
import { Array as Arr, String as Str, pipe } from "effect";

import { RULER_HEIGHT } from "#/song/index.ts";

import { messages } from "./messages.ts";

/** @hime5 daw-view.panels.web-schemes */
const WEB_SCHEMES = new Set(["http:", "https:"]);

/** @hime5 daw-view.panels.roll-height */
const ROLL_HEIGHT = 360;

/** @hime5 daw-view.panels.now-height */
const NOW_HEIGHT = 56;

const withoutScheme = (href: string): string => {
  if (!URL.canParse(href)) {
    return href;
  }
  const { protocol } = new URL(href);
  if (WEB_SCHEMES.has(protocol)) {
    return Str.slice(`${protocol}//`.length)(href);
  }
  return href;
};

/** @hime5 daw-view.panels.credit */
export interface Credit {
  readonly what: string;
  readonly source: string;
  readonly license: string;
  readonly href: string;
}

/** @hime5 daw-view.panels.tracks-panel */
export interface TracksPanel {
  readonly node: HTMLElement;
  readonly follow: HTMLElement;
  readonly zoomOut: HTMLElement;
  readonly zoomIn: HTMLElement;
  readonly scroll: HTMLElement;
  readonly heads: HTMLElement;
  readonly lanes: HTMLElement;
  readonly canvas: HTMLCanvasElement;
  readonly playhead: HTMLElement;
}

/** @hime5 daw-view.panels.roll-panel */
export interface RollPanel {
  readonly node: HTMLElement;
  readonly zoomOut: HTMLElement;
  readonly zoomIn: HTMLElement;
  readonly chips: HTMLElement;
  readonly scroll: HTMLElement;
  readonly inner: HTMLElement;
  readonly canvas: HTMLCanvasElement;
  readonly now: HTMLElement;
  readonly legend: HTMLElement;
}

const tool = (text: string, label: string): HTMLElement =>
  DomButton({ label, variant: "outline", size: "sm" }).children(text);

const headOf = (title: string, tools: readonly HTMLElement[]): HTMLElement =>
  Cluster(dom("div"), { gap: "sm", align: "center", justify: "between", padding: "sm" }).children(
    Text(DomHeading({ level: 2, size: "xs" }), { caps: true, quiet: true }).children(title),
    Cluster(dom("div"), { gap: "xs", nowrap: true }).children(...tools),
  );

const panelOf = (label: string, children: readonly HTMLElement[]): HTMLElement =>
  Stack(Surface(dom("section"), { padding: "none" }), { gap: "none" })
    .attrs({ "aria-label": label })
    .children(...children);

const timeline = (): Pick<TracksPanel, "canvas" | "heads" | "lanes" | "playhead" | "scroll"> => {
  const corner = TimelineHead(dom("div")).children(messages.text("bar"));
  place(corner, { blockSize: RULER_HEIGHT });
  const heads = TimelineHeads(dom("div")).children(corner);
  const canvas = dom("canvas").node;
  const playhead = Playhead(dom("div")).node;
  const lanes = TimelineLanes(dom("div")).children(canvas, playhead);
  const body = TimelineBody(dom("div")).children(heads, lanes);
  const scroll = Timeline(dom("div"), { label: messages.text("trackTimeline") }).children(body);
  return { heads, canvas, playhead, lanes, scroll };
};

export const tracksPanel = (): TracksPanel => {
  const follow = DomToggle({ label: messages.text("followPlayhead"), size: "sm" }).children(
    messages.text("follow"),
  );
  pressToggle(follow, true);
  const zoomOut = tool(messages.text("zoomOut"), messages.text("narrowTracks"));
  const zoomIn = tool(messages.text("zoomIn"), messages.text("widenTracks"));
  const parts = timeline();
  const head = headOf(messages.text("tracks"), [follow, zoomOut, zoomIn]);
  const node = panelOf(messages.text("trackList"), [head, parts.scroll]);
  return { ...parts, node, follow, zoomOut, zoomIn };
};

const rollBody = (): Pick<RollPanel, "canvas" | "inner" | "scroll"> => {
  const canvas = dom("canvas").node;
  const inner = TimelineLanes(dom("div")).children(canvas);
  place(inner, { blockSize: ROLL_HEIGHT });
  const scroll = Timeline(dom("div"), { label: messages.text("rollTimeline") }).children(inner);
  return { canvas, inner, scroll };
};

const nowOf = (): Readonly<{ now: HTMLElement; box: HTMLElement }> => {
  const now = Text(dom("div"), { size: "xs", lines: 2 }).node;
  const box = Stack(dom("div"), { padding: "sm" }).children(now);
  place(box, { blockSize: NOW_HEIGHT });
  return { now, box };
};

const legendOf = (): HTMLElement =>
  Cluster(Text(dom("div"), { size: "xs", quiet: true }), { gap: "sm", padding: "sm" }).attrs({
    hidden: "",
  }).node;

export const rollPanel = (): RollPanel => {
  const zoomOut = tool(messages.text("zoomOut"), messages.text("narrowRoll"));
  const zoomIn = tool(messages.text("zoomIn"), messages.text("widenRoll"));
  const chips = Scroller(Cluster(dom("div"), { gap: "xs", nowrap: true, padding: "sm" }), {}).node;
  const body = rollBody();
  const { now, box: nowBox } = nowOf();
  const legend = legendOf();
  const head = headOf(messages.text("pianoRoll"), [zoomOut, zoomIn]);
  const node = panelOf(messages.text("roll"), [head, chips, body.scroll, nowBox, legend]);
  return { ...body, node, zoomOut, zoomIn, chips, now, legend };
};

const creditOf = ({ what, source, license, href }: Credit): HTMLElement =>
  dom("li").children(
    `${what}: ${source} — ${license} — `,
    DomLink({ href, external: true }).children(withoutScheme(href)),
  );

export const creditsOf = (credits: readonly Credit[]): HTMLElement => {
  const items = pipe(credits, Arr.map(creditOf));
  return Text(DomDisclosure(), { size: "sm", quiet: true }).children(
    DomDisclosureSummary().children("samples"),
    List(dom("ul"), { marker: "disc", gap: "xs" }).children(...items),
  );
};
