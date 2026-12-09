import { Effect, Function, Option, Predicate, Queue, Result, Schema, Stream, pipe } from "effect";
import { Mount, UiSchema } from "effect/ui";

import type { Visit } from "#/mosaic/files.ts";
import { onCached, onRestored } from "#/mosaic/gpu-lifetime.ts";
import { focus, select } from "#/mosaic/scene.ts";
import { ViewerRequest } from "#/mosaic/viewer-request.ts";
import type { ViewerRequestValue } from "#/mosaic/viewer-request.ts";
import { createViewerStore } from "#/mosaic/viewer-store.ts";
import type { ViewerSnapshot, ViewerStore } from "#/mosaic/viewer-store.ts";
import { mountViewer } from "#/mosaic/viewer.ts";

/** @hime5 mosaic.mosaic-viewer.snapshot-arg */
const SnapshotArg = Schema.declare((input: unknown): input is ViewerSnapshot =>
  Predicate.isObject(input),
);

/**
 * @hime5 mosaic.mosaic-viewer.viewer-event
 * @stability experimental
 */
export const ViewerEvent = UiSchema.TaggedEnum({
  Changed: { snapshot: SnapshotArg },
  Restored: {},
});

/** @stability experimental */
export type ViewerEventValue = typeof ViewerEvent.Type;

/** @hime5 mosaic.mosaic-viewer.visit-arg */
const VisitArg = Schema.declare((input: unknown): input is Visit => Predicate.isObject(input));

const applied =
  (store: ViewerStore) =>
  (request: ViewerRequestValue): void => {
    store.step(
      ViewerRequest.match(request, {
        Focus: ({ tile }) => focus({ tile, now: performance.now() }),
        Deselect: () => select(Option.none()),
      }),
    );
  };

const watched = ({
  canvas,
  visit,
  store,
  events,
}: Readonly<{
  canvas: HTMLCanvasElement;
  visit: Visit;
  store: ViewerStore;
  events: Queue.Queue<ViewerEventValue>;
}>): (() => void) => {
  const unmount = mountViewer({ canvas, visit, store });
  const stopCached = onCached(globalThis)(unmount);
  const stopRestored = onRestored(globalThis)(() => {
    Queue.offerUnsafe(events, ViewerEvent.Restored());
  });
  return () => {
    stopRestored();
    stopCached();
    unmount();
  };
};

/** @stability experimental */
export const MosaicViewer = Mount.makeStream(
  "MosaicViewer",
  { args: { visit: VisitArg, request: Schema.Option(ViewerRequest) } },
  (canvas: HTMLCanvasElement, { visit }, changes) =>
    Stream.unwrap(
      Effect.gen(function* viewer() {
        const events = yield* Queue.unbounded<ViewerEventValue>();
        const store = createViewerStore((snapshot) => {
          Queue.offerUnsafe(events, ViewerEvent.Changed({ snapshot }));
        });
        yield* Effect.acquireRelease(
          Effect.sync(() => watched({ canvas, visit, store, events })),
          (stop) => Effect.sync(stop),
        );
        yield* Effect.forkScoped(
          pipe(
            changes,
            Stream.filterMap(({ request }) => Result.fromOption(request, Function.constVoid)),
            Stream.changesWith((left, right) => left.id === right.id),
            Stream.runForEach((request) =>
              Effect.sync(() => {
                applied(store)(request);
              }),
            ),
          ),
        );
        return Stream.fromQueue(events);
      }),
    ),
);
