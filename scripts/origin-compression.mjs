// Loaded before the standalone Next server. Its gzip middleware skips responses
// with no-transform, so restore that edge policy *after* content negotiation.
// Hook only the current response, before Next installs its writeHead listener.
import { subscribe } from "node:diagnostics_channel";

subscribe("http.server.request.start", ({ request, response }) => {
  if (request.method !== "GET" || request.url.startsWith("/_next/") || request.url.startsWith("/api/")) return;
  const started = performance.now();
  const writeHead = response.writeHead;
  response.writeHead = function (...args) {
    if (this.hasHeader("X-Origin-Compression")) {
      this.appendHeader("Server-Timing", `app;dur=${(performance.now() - started).toFixed(1)}`);
      this.removeHeader("X-Origin-Compression");
      this.setHeader("Cache-Control", "private, no-store, no-transform");
    }
    return writeHead.apply(this, args);
  };
});

// The proxy keeps no-transform directly when this hook is absent (dev/tests).
process.env.FESTO_ORIGIN_COMPRESSION = "1";
