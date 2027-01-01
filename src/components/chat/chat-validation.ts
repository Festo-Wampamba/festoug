import { config } from "zod/v4/core";

// Load before the chat SDK constructs its schemas. Zod otherwise probes dynamic
// code generation, which the page's script policy intentionally disallows.
config({ jitless: true });
