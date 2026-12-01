import { DocumentLoadInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/document-load";
import { ElementTimingInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/element-timing";
import { NavigationInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/navigation";
import { NavigationTimingInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/navigation-timing";
import { ResourceTimingInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/resource-timing";
import { WebVitalsInstrumentation } from "@opentelemetry/browser-instrumentation/experimental/web-vitals";
import type { Instrumentation } from "@opentelemetry/browser-sdk";

/**
 * Instrumentations for how a page and each route change load: web vitals with the element behind
 * each one, reported again after every route change, and every resource and marked element paint.
 *
 * @internal
 */
export const pageLoad = (exported: readonly (string | RegExp)[]): Instrumentation[] => [
  new DocumentLoadInstrumentation(),
  new NavigationInstrumentation({ useNavigationApiIfAvailable: true }),
  new NavigationTimingInstrumentation(),
  new ResourceTimingInstrumentation({ ignoreUrls: [...exported] }),
  new ElementTimingInstrumentation(),
  new WebVitalsInstrumentation({ includeRawAttribution: true, reportSoftNavs: true }),
];
