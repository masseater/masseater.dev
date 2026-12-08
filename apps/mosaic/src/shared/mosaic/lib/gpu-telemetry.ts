import { Effect, Predicate } from "effect";

import { runtime } from "#/shared/lib/telemetry.ts";

export type Releasable = Pick<GPUDevice, "destroy">;

/** @hime5 mosaic.gpu-telemetry.none */
const NONE = 0;

/** @hime5 mosaic.gpu-telemetry.one */
const ONE = 1;

/** @hime5 mosaic.gpu-telemetry.live */
const live = { devices: NONE, watching: false };

/** @hime5 mosaic.gpu-telemetry.tracked */
const tracked = new WeakSet<Releasable>();

const persistedOf = (event: unknown): boolean =>
  Predicate.hasProperty(event, "persisted") && event.persisted === true;

const reportHide = (persisted: boolean): void => {
  runtime.runFork(
    Effect.void.pipe(
      Effect.withSpan("mosaic.page.hide", {
        attributes: {
          "mosaic.gpu.live_devices": live.devices,
          "mosaic.page.persisted": persisted,
        },
      }),
    ),
  );
};

const watchPageHide = (): void => {
  if (live.watching) {
    return;
  }
  live.watching = true;
  globalThis.addEventListener(
    "pagehide",
    (event) => {
      reportHide(persistedOf(event));
    },
    { capture: true },
  );
};

const lifetime = (device: GPUDevice): Effect.Effect<void> =>
  Effect.promise(() => device.lost).pipe(
    Effect.flatMap(({ reason }) => Effect.annotateCurrentSpan("mosaic.gpu.lost_reason", reason)),
    Effect.withSpan("mosaic.gpu.device"),
  );

export const trackDevice = (device: GPUDevice): GPUDevice => {
  tracked.add(device);
  live.devices += ONE;
  watchPageHide();
  runtime.runFork(lifetime(device));
  return device;
};

export const destroyDevice = (device: Releasable): void => {
  if (tracked.delete(device)) {
    live.devices -= ONE;
  }
  device.destroy();
};
