# @masseater.dev/desktop-telemetry

This workspace starts the OpenTelemetry Browser SDK in the screen of a Tauri desktop app built on desktop-shell. Call `startScreenTelemetry` with the screen's service name before the app renders. The app's `connect-src` needs `otlp: http://otlp.localhost`.

Provide `OtelTracer.layerGlobal` from `@effect/opentelemetry` to an Effect runtime to make its spans OpenTelemetry spans of the same SDK.

The SDK's own exporter settings accept only http and https URLs, and the `otlp` scheme is `otlp://localhost` outside Windows, so the exporters are passed as processors.
