// @ts-check
import cloudflare from "@astrojs/cloudflare";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://wiki.meark.cn",
  trailingSlash: "always",
  output: "server",
  adapter: cloudflare({
    platformProxy: { enabled: true },
  }),
  build: {
    // 文章正文已是渲染好的 HTML，不需要额外的客户端 JS
    inlineStylesheets: "auto",
  },
});
