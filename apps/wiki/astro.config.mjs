// @ts-check
import cloudflare from "@astrojs/cloudflare";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://wiki.meark.cn",
  trailingSlash: "always",
  compressHTML: true,
  session: false,
  output: "server",
  adapter: cloudflare({
    imageService: "compile",
  }),
  build: {
    // 文章正文已是渲染好的 HTML，不需要额外的客户端 JS
    inlineStylesheets: "auto",
  },
});
