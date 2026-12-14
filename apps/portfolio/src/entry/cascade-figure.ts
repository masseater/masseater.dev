import { verbatim } from "@masseater.dev/plover";
import {
  Button,
  Diagram,
  DiagramArrow,
  DiagramEdge,
  DiagramEdgeLabel,
  DiagramEdges,
  DiagramGroup,
  DiagramNode,
  DiagramStates,
  Stack,
  Text,
} from "@masseater.dev/plover/ui";
import type { DiagramState, HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Effect, Schema, pipe } from "effect";
import { Mount, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

import {
  CascadeStateSchema,
  RUNNING,
  cascadeLinks,
  clicked,
  replayed,
  roundOf,
  started,
} from "#/entry/cascade.ts";
import { messages } from "#/messages.ts";

import { FLOW_HEIGHT, STAGE_WIDTH } from "./cascade-frame.ts";
import { edgeShapes, serviceBoxes, stageBoxes } from "./cascade-layout.ts";
import type { EdgeShape, ServiceBox, StageBox, Status } from "./cascade-layout.ts";

/** @hime5 portfolio.cascade-figure.arrow */
const ARROW = "cascade-arrow";

/** @hime5 portfolio.cascade-figure.visible */
const VISIBLE = { threshold: 0.4 };

/** @hime5 portfolio.cascade-figure.arrow-size */
const ARROW_SIZE = "8";

/** @hime5 portfolio.cascade-figure.arrow-tip */
const ARROW_TIP = "4";

/** @hime5 portfolio.cascade-figure.grid-cell */
const GRID_CELL = 24;

const DIAGRAM_STATE = {
  running: DiagramStates.ok,
  stopped: DiagramStates.failed,
} as const satisfies Record<Status, DiagramState>;

/** @hime5 portfolio.cascade-figure.marker-end */
const MARKER_END = `url(#${ARROW})`;

/** @hime5 portfolio.cascade-figure.arrow-path */
const ARROW_PATH = `M0,0L${ARROW_SIZE},${ARROW_TIP}L0,${ARROW_SIZE}Z`;

/** @hime5 portfolio.entry.cascade-figure.cascade-message */
const CascadeMessage = UiSchema.TaggedEnum({
  Clicked: { id: Schema.String },
  Replayed: {},
  Started: {},
});

const PlayOnView = Mount.make("PlayOnView", {}, (node: HTMLElement) =>
  Effect.callback<boolean>((resume) => {
    const observer = new IntersectionObserver((entries) => {
      const visible = pipe(
        entries,
        Arr.some(({ isIntersecting }) => isIntersecting),
      );
      if (visible) {
        observer.disconnect();
        resume(Effect.succeed(visible));
      }
    }, VISIBLE);
    observer.observe(node);
    return Effect.sync(() => {
      observer.disconnect();
    });
  }),
);

const StageView = <Msg>({
  html,
  stage,
}: Readonly<{ html: Html.H<Msg>; stage: StageBox }>): HtmlElement<Msg, "div"> =>
  DiagramGroup(html.div.key(stage.id), stage.box).children(verbatim(stage.label));

const ServiceView = <Msg>({
  html,
  service,
  round,
  onClick,
}: Readonly<{
  html: Html.H<Msg>;
  service: ServiceBox;
  round: number;
  onClick: (id: string) => Msg;
}>): HtmlElement<Msg, "button"> => {
  const label = html.span.children(
    html.span.children(verbatim(service.node.label)),
    Text(html.span, { quiet: true }).children(verbatim(service.node.detail)),
  );
  return DiagramNode(html, {
    at: service.box,
    state: DIAGRAM_STATE[service.status],
    delay: service.delay,
    label: verbatim(service.node.label),
  })
    .key(`${service.node.id}-${round}`)
    .on("click", onClick(service.node.id))
    .children(label);
};

const EdgeView = <Msg>({
  html,
  edge,
  round,
}: Readonly<{ html: Html.H<Msg>; edge: EdgeShape; round: number }>): Html.SvgElement<
  Msg,
  never,
  SVGGElement,
  "g"
> => {
  const path = html.path.attr("d", edge.path).attr("marker-end", MARKER_END);
  const text = html.svgText.attrs({
    x: String(edge.label.x),
    y: String(edge.label.y),
    "text-anchor": "middle",
    "dominant-baseline": "middle",
  });
  return html.g
    .key(`${edge.link.source}-${edge.link.target}-${round}`)
    .children(
      DiagramEdge(path, { state: DIAGRAM_STATE[edge.status], delay: edge.delay }),
      DiagramEdgeLabel(text).children(verbatim(edge.link.label)),
    );
};

const ArrowMarker = <Msg>(
  html: Html.H<Msg>,
): Html.SvgElement<Msg, never, SVGDefsElement, "defs"> => {
  const arrow = DiagramArrow(html.path.attr("d", ARROW_PATH));
  return html.defs.children(
    html.marker
      .attrs({
        id: ARROW,
        viewBox: `0 0 ${ARROW_SIZE} ${ARROW_SIZE}`,
        refX: ARROW_SIZE,
        refY: ARROW_TIP,
        markerWidth: ARROW_SIZE,
        markerHeight: ARROW_SIZE,
        orient: "auto-start-reverse",
      })
      .children(arrow),
  );
};

const toEdges = edgeShapes(cascadeLinks);

/** @hime5 portfolio.cascade-figure.view-box */
const VIEW_BOX = `0 0 ${STAGE_WIDTH} ${FLOW_HEIGHT}`;

const clickedOn = (id: string): typeof CascadeMessage.Type => CascadeMessage.Clicked({ id });

/** @stability experimental */
export const CascadeFailure = Html.component({
  name: "CascadeFailure",
  props: Schema.Struct({}),
  model: Schema.Struct({ state: CascadeStateSchema }),
  message: CascadeMessage,
}).make({
  init: () => ({ state: RUNNING }),
  update: {
    Clicked: (step, { id }) => step.set({ state: clicked(id)(step.model.state) }),
    Replayed: (step) => step.set({ state: replayed(step.model.state) }),
    Started: (step) => step.set({ state: started(step.model.state) }),
  },
  view: (html, { state }) => {
    const round = roundOf(state);
    const replay = Button(html, {
      variant: "ghost",
      size: "sm",
      onPress: CascadeMessage.Replayed(),
    }).children(messages.text("replayCascade"));
    const stagesView = pipe(
      stageBoxes,
      Arr.map((stage) => StageView({ html, stage })),
    );
    const edges = pipe(
      toEdges(state),
      Arr.map((edge) => EdgeView({ html, edge, round })),
    );
    const services = pipe(
      serviceBoxes(state),
      Arr.map((service) => ServiceView({ html, service, round, onClick: clickedOn })),
    );
    const overlay = DiagramEdges(html.svg.attr("viewBox", VIEW_BOX)).children(
      ArrowMarker(html),
      ...edges,
    );
    const played = PlayOnView().pipe(Mount.map(() => CascadeMessage.Started()));
    return Stack(html.div, { gap: "sm", align: "center" }).children(
      Diagram(html.div, { width: STAGE_WIDTH, height: FLOW_HEIGHT, cell: GRID_CELL })
        .onMount(played)
        .children(...stagesView, overlay, ...services),
      replay,
    );
  },
});
