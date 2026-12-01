import { ConsoleInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/console";
import { DocumentLoadInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/document-load";
import { ElementTimingInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/element-timing";
import { ErrorsInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/errors";
import { FetchInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/fetch";
import { LongAnimationFrameInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/long-animation-frame";
import { NavigationInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/navigation";
import { NavigationTimingInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/navigation-timing";
import { ResourceTimingInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/resource-timing";
import { UserActionInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/user-action";
import { WebVitalsInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/web-vitals";
import type { Instrumentation } from "@opentelemetry/browser-sdk";

/**
 * The browser instrumentations every plover page starts. Web vitals carry their attribution and are
 * reported again after each route change, and every loaded resource, console call and marked element
 * paint is recorded, so a layout shift, a reloaded embed or a warning is visible without app code.
 *
 * @internal
 */
export const instrumentations = (
  exported: readonly (string | RegExp)[],
  ignored: readonly (string | RegExp)[],
): Instrumentation[] => [
  new DocumentLoadInstrumentation(),
  new NavigationInstrumentation({ useNavigationApiIfAvailable: true }),
  new NavigationTimingInstrumentation(),
  new ResourceTimingInstrumentation({ ignoreUrls: [...exported] }),
  new ElementTimingInstrumentation(),
  new UserActionInstrumentation(),
  new WebVitalsInstrumentation({ includeRawAttribution: true, reportSoftNavs: true }),
  new LongAnimationFrameInstrumentation(),
  new ConsoleInstrumentation(),
  new ErrorsInstrumentation(),
  new FetchInstrumentation({ ignoreUrls: [...exported, ...ignored] }),
];
