import { Option, Predicate } from "effect";

import { destroyDevice } from "./gpu-telemetry.ts";

/** @hime5 mosaic.gpu-lifetime.held */
export interface Held {
  readonly device: Pick<GPUDevice, "destroy">;
  readonly context: Pick<GPUCanvasContext, "unconfigure">;
}

export const whileMounted =
  (signal: AbortSignal) =>
  <Device extends Held["device"]>(device: Device): Option.Option<Device> => {
    if (signal.aborted) {
      destroyDevice(device);
      return Option.none();
    }
    return Option.some(device);
  };

export const releaseOnUnmount =
  (signal: AbortSignal) =>
  <Gpu extends Held>(gpu: Gpu): Gpu => {
    signal.addEventListener(
      "abort",
      () => {
        gpu.context.unconfigure();
        destroyDevice(gpu.device);
      },
      { once: true },
    );
    return gpu;
  };

const whenPersisted =
  (type: "pagehide" | "pageshow") =>
  (page: Readonly<Pick<EventTarget, "addEventListener" | "removeEventListener">>) =>
  (run: () => void): (() => void) => {
    const listener = (event: unknown): void => {
      if (Predicate.hasProperty(event, "persisted") && event.persisted === true) {
        run();
      }
    };
    page.addEventListener(type, listener);
    return () => {
      page.removeEventListener(type, listener);
    };
  };

export const onCached = whenPersisted("pagehide");

export const onRestored = whenPersisted("pageshow");
