import { defineConfig } from "astro/config";
import svelte from "@astrojs/svelte";

export default defineConfig({
  site: "https://dakren1.github.io",
  base: "/stack-initializr",
  integrations: [svelte()],
  // Hashes every script and style into a CSP meta tag; validation is precompiled, so no eval is needed.
  security: { csp: true },
});
