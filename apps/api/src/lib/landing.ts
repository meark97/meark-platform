export const API_LANDING_HTML = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="dark" />
    <title>MeArk API · 只读接口</title>
    <meta name="description" content="meark.cn 站群的公开只读 API。写入只发生在 admin.meark.cn。" />
    <link rel="canonical" href="https://api.meark.cn/" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <style>
      :root {
        color-scheme: dark;
        --bg: #08080a;
        --surface: #0f0f12;
        --text: #f2f2f4;
        --muted: #a6a6b0;
        --faint: #8a8a95;
        --accent: #78a6ff;
      }
      * { box-sizing: border-box; }
      html { background: var(--bg); }
      body {
        margin: 0;
        min-height: 100dvh;
        background: var(--bg);
        color: var(--text);
        font-family: "Inter", "PingFang SC", "Microsoft YaHei", sans-serif;
        font-size: 16px;
        line-height: 1.65;
        -webkit-font-smoothing: antialiased;
      }
      a { color: inherit; text-decoration: none; }
      a:hover { color: var(--accent); }
      code { font-family: "JetBrains Mono", "SF Mono", ui-monospace, monospace; font-size: 0.92em; }
      .shell {
        width: min(100% - 48px, 1080px);
        min-height: 100dvh;
        margin-inline: auto;
        padding-block: clamp(24px, 6vw, 72px) 32px;
        display: flex;
        flex-direction: column;
      }
      .top { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 16px; color: var(--faint); font-size: 13px; }
      .brand { color: var(--text); font-weight: 600; letter-spacing: -0.02em; }
      .nav { display: flex; flex-wrap: wrap; gap: 20px; }
      .hero { padding-block: clamp(72px, 15dvh, 160px); display: grid; gap: 24px; }
      h1 {
        max-width: 12ch;
        margin: 0;
        font-size: clamp(3rem, 8vw, 7rem);
        font-weight: 650;
        letter-spacing: -0.055em;
        line-height: 0.95;
        text-wrap: balance;
      }
      .lead { max-width: 48ch; margin: 0; color: var(--muted); }
      .status { display: inline-flex; align-items: center; gap: 8px; color: var(--faint); font-size: 13px; }
      .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); }
      .block { background: var(--surface); padding: clamp(20px, 4vw, 36px); }
      h2 { margin: 0 0 8px; font-size: clamp(1.25rem, 2vw, 1.625rem); letter-spacing: -0.02em; }
      .hint { margin: 0 0 24px; color: var(--faint); font-size: 14px; }
      ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 18px; }
      li { display: grid; grid-template-columns: 56px minmax(0, 1fr); gap: 4px 16px; align-items: baseline; }
      .method { color: var(--accent); font-family: "JetBrains Mono", "SF Mono", ui-monospace, monospace; font-size: 12px; letter-spacing: 0.08em; }
      .path { color: var(--text); }
      .desc { grid-column: 2; color: var(--faint); font-size: 14px; }
      .foot { margin-top: auto; padding-top: 48px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; color: var(--faint); font-size: 13px; }
      @media (max-width: 620px) {
        .shell { width: min(100% - 32px, 1080px); }
        .hero { padding-block: 56px 72px; }
        h1 { font-size: clamp(2.75rem, 16vw, 4.5rem); }
        li { grid-template-columns: 1fr; }
        .desc { grid-column: 1; }
      }
    </style>
  </head>
  <body>
    <div class="shell">
      <header class="top">
        <a class="brand" href="https://meark.cn">meark.cn</a>
        <nav class="nav" aria-label="站群入口">
          <a href="https://wiki.meark.cn">Wiki</a>
          <a href="https://lab.meark.cn">Lab</a>
          <a href="https://admin.meark.cn">Admin</a>
        </nav>
      </header>

      <main>
        <section class="hero" aria-labelledby="api-title">
          <h1 id="api-title">MeArk API</h1>
          <p class="lead">站群公开只读接口。这里不接收写入，所有增删改仍然只在 admin.meark.cn 发生。</p>
          <p class="status"><span class="dot" aria-hidden="true"></span>只读服务 · v1</p>
        </section>

        <section class="block" aria-labelledby="endpoints-title">
          <h2 id="endpoints-title">可用接口</h2>
          <p class="hint">均为 GET；内容接口最多按 5 分钟边缘缓存。</p>
          <ul>
            <li><span class="method">GET</span><code class="path">/v1/health</code><span class="desc">服务与 D1 连通性</span></li>
            <li><span class="method">GET</span><code class="path">/v1/posts</code><span class="desc">已发布笔记列表；支持 category / q / limit / offset</span></li>
            <li><span class="method">GET</span><code class="path">/v1/posts/:slug</code><span class="desc">单篇已发布笔记，含正文 HTML 与目录</span></li>
            <li><span class="method">GET</span><code class="path">/v1/categories</code><span class="desc">知识库分类</span></li>
            <li><span class="method">GET</span><code class="path">/v1/profile/web</code><span class="desc">主站公开资料，已过滤隐藏项</span></li>
          </ul>
        </section>
      </main>

      <footer class="foot">
        <span>© 2026 meark.cn</span>
        <span>只读 · 无 Cookie · 无写接口</span>
      </footer>
    </div>
  </body>
</html>`;
