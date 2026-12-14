import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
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
import { edgeShapes, placement, serviceBoxes, stageBoxes } from "./cascade-layout.ts";
import type { EdgeShape, ServiceBox, StageBox, Status } from "./cascade-layout.ts";

/** @hime5 portfolio.cascade-figure.arrow */
const ARROW = "cascade-arrow";

/** @hime5 portfolio.cascade-figure.visible */
const VISIBLE = { threshold: 0.4 };

/** @hime5 portfolio.cascade-figure.arrow-size */
const ARROW_SIZE = "8";

/** @hime5 portfolio.cascade-figure.arrow-tip */
const ARROW_TIP = "4";

/** @hime5 portfolio.cascade-figure.service-class */
const serviceClass = {
  running: "cascade-service",
  stopped: "cascade-service cascade-service-stopped",
} as const satisfies Record<Status, string>;

/** @hime5 portfolio.cascade-figure.edge-class */
const edgeClass = {
  running: "cascade-edge",
  stopped: "cascade-edge cascade-edge-stopped",
} as const satisfies Record<Status, string>;

/** @hime5 portfolio.cascade-figure.marker-end */
const MARKER_END = `url(#${ARROW})`;

/** @hime5 portfolio.cascade-figure.arrow-path */
const ARROW_PATH = `M0,0L${ARROW_SIZE},${ARROW_TIP}L0,${ARROW_SIZE}Z`;

const delayStyle = (delay: number): Readonly<Record<`--${string}`, string>> => ({
  "--cascade-delay": `${delay}ms`,
});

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
  html.div
    .key(stage.id)
    .class("border-border bg-card/70 absolute rounded-xl border px-[3.5cqw] pt-[2.6cqw] text-end")
    .style(placement(stage.box))
    .children(
      html.span
        .class("text-muted-foreground text-[2.65cqw] font-semibold")
        .children(verbatim(stage.label)),
    );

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
  const label = html.span
    .class("truncate text-[3.1cqw] font-semibold")
    .children(verbatim(service.node.label));
  const detail = html.span
    .class("text-muted-foreground truncate text-[2.65cqw] empty:hidden")
    .children(verbatim(service.node.detail));
  return html.button
    .key(`${service.node.id}-${round}`)
    .attrs({ type: "button", "aria-label": service.node.label })
    .class("absolute", serviceClass[service.status])
    .style({ ...placement(service.box), ...delayStyle(service.delay) })
    .on("click", onClick(service.node.id))
    .children(
      html.span.class("cascade-lamp"),
      html.span.class("flex min-w-0 flex-col items-start").children(label, detail),
    );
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
> =>
  html.g
    .key(`${edge.link.source}-${edge.link.target}-${round}`)
    .style(delayStyle(edge.delay))
    .children(
      html.path.attr("d", edge.path).attr("marker-end", MARKER_END).class(edgeClass[edge.status]),
      html.svgText
        .attrs({
          x: String(edge.label.x),
          y: String(edge.label.y),
          "text-anchor": "middle",
          "dominant-baseline": "middle",
        })
        .class("cascade-edge-label")
        .children(verbatim(edge.link.label)),
    );

const ArrowMarker = <Msg>(html: Html.H<Msg>): Html.SvgElement<Msg, never, SVGDefsElement, "defs"> =>
  html.defs.children(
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
      .children(html.path.attr("d", ARROW_PATH).class("cascade-arrow")),
  );

const toEdges = edgeShapes(cascadeLinks);

/** @hime5 portfolio.cascade-figure.view-box */
const VIEW_BOX = `0 0 ${STAGE_WIDTH} ${FLOW_HEIGHT}`;

/** @hime5 portfolio.cascade-figure.aspect-ratio */
const ASPECT_RATIO = `${STAGE_WIDTH} / ${FLOW_HEIGHT}`;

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
    const replay = html.button
      .attr("type", "button")
      .class(
        "text-muted-foreground hover:text-foreground hover:bg-muted rounded-md px-2.5 py-1 text-xs",
      )
      .on("click", CascadeMessage.Replayed())
      .children(messages.text("replayCascade"));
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
    const overlay = html.svg
      .attrs({ viewBox: VIEW_BOX, "aria-hidden": "true" })
      .class("pointer-events-none absolute inset-0 size-full overflow-visible")
      .children(ArrowMarker(html), ...edges);
    const played = PlayOnView().pipe(Mount.map(() => CascadeMessage.Started()));
    return html.div.class("mx-auto w-full max-w-lg").children(
      html.div.class("mb-2 flex justify-end").children(replay),
      html.div
        .class("cascade-failure relative w-full")
        .style({ aspectRatio: ASPECT_RATIO })
        .onMount(played)
        .children(...stagesView, overlay, ...services),
    );
  },
});
