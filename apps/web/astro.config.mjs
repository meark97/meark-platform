// @ts-check
import cloudflare from "@astrojs/cloudflare";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://meark.cn",
  trailingSlash: "always",
  compressHTML: true,
  session: false,
  output: "server",
  adapter: cloudflare({
    imageService: "compile",
  }),
  build: {
    inlineStylesheets: "auto",
  },
});
