import { useCallback, useEffect, useMemo, useState } from "react";
import { SearchX } from "lucide-react";
import type { Block, Stack } from "./types";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  FEEL_LABELS,
  SCENE_LABELS,
  SCENE_ORDER,
  labelOf,
  orderBy,
} from "./lib/constants";
import { BlockCard } from "./components/BlockCard";
import { BlockDrawer } from "./components/BlockDrawer";
import { ComposerPanel } from "./components/ComposerPanel";

interface ApiBlock {
  slug: string;
  name: string;
  summary: string;
  demoKey: string;
  tags: string[];
  meta: Block["meta"];
  prompt: string;
  updatedAt: string;
}

const HERO_DEMO = {
  slug: "bento-grid",
  name: "Bento 网格",
};

export function App() {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [scene, setScene] = useState<string | null>(null);
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [composerOpen, setComposerOpen] = useState(false);
  const [stack, setStack] = useState<Stack>("react");
  const [filtering, setFiltering] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/blocks")
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<{ blocks: ApiBlock[] }>;
      })
      .then((payload) => {
        if (cancelled) return;
        setBlocks(
          payload.blocks.map((item) => ({
            slug: item.slug,
            name: item.name,
            summary: item.summary,
            demoKey: item.demoKey || `${item.slug}/demo.html`,
            tags: item.tags,
            meta: item.meta ?? {},
            prompt: item.prompt,
            updatedAt: item.updatedAt,
          })),
        );
        setState("ready");
      })
      .catch(() => {
        if (!cancelled) setState("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!blocks.length) return;
    const timer = window.setTimeout(() => {
      document.querySelectorAll<HTMLElement>(".bl-tile").forEach((tile) => tile.classList.add("bl-in"));
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [blocks.length]);

  const haystack = useMemo(
    () =>
      blocks.map((block) => {
        const meta = block.meta;
        const text = [
          block.name,
          ...(meta.aka ?? []),
          labelOf(CATEGORY_LABELS, meta.category ?? ""),
          ...(meta.scenes ?? []).map((item) => labelOf(SCENE_LABELS, item)),
          ...(meta.feel ?? []).map((item) => labelOf(FEEL_LABELS, item)),
          block.prompt,
        ]
          .join(" ")
          .toLowerCase();
        return { block, text };
      }),
    [blocks],
  );

  const normalizedQuery = query.trim().toLowerCase();

  useEffect(() => {
    if (!normalizedQuery && !category && !scene) {
      setFiltering(false);
      return;
    }
    setFiltering(true);
    const timer = window.setTimeout(() => setFiltering(false), 200);
    return () => window.clearTimeout(timer);
  }, [normalizedQuery, category, scene]);

  const matchesQuery = useCallback(
    (block: Block, text: string, extraCategory: string | null, extraScene: string | null): boolean => {
      if (normalizedQuery && !text.includes(normalizedQuery)) return false;
      if (extraCategory && block.meta.category !== extraCategory) return false;
      if (extraScene && !(block.meta.scenes ?? []).includes(extraScene)) return false;
      return true;
    },
    [normalizedQuery],
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { block, text } of haystack) {
      if (!matchesQuery(block, text, null, scene)) continue;
      const key = block.meta.category ?? "";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [haystack, matchesQuery, scene]);

  const sceneCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { block, text } of haystack) {
      if (!matchesQuery(block, text, category, null)) continue;
      for (const item of block.meta.scenes ?? []) counts.set(item, (counts.get(item) ?? 0) + 1);
    }
    return counts;
  }, [haystack, matchesQuery, category]);

  const categories = useMemo(
    () => orderBy([...new Set(blocks.map((block) => block.meta.category ?? "").filter(Boolean))], CATEGORY_ORDER),
    [blocks],
  );

  const scenes = useMemo(
    () => orderBy([...new Set(blocks.flatMap((block) => block.meta.scenes ?? []))], SCENE_ORDER),
    [blocks],
  );

  const visible = useMemo(
    () => haystack.filter(({ block, text }) => matchesQuery(block, text, category, scene)).map(({ block }) => block),
    [haystack, matchesQuery, category, scene],
  );

  const selectedBlocks = useMemo(
    () => selected.map((slug) => blocks.find((block) => block.slug === slug)).filter((block): block is Block => Boolean(block)),
    [selected, blocks],
  );

  const openBlock = blocks.find((block) => block.slug === openSlug) ?? null;

  const toggle = useCallback((slug: string) => {
    setSelected((current) => (current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug]));
  }, []);

  const totalParams = useMemo(
    () => blocks.reduce((sum, block) => sum + (block.meta.params?.length ?? 0), 0),
    [blocks],
  );

  const hasFilter = Boolean(normalizedQuery || category || scene);

  function resetFilters(): void {
    setQuery("");
    setCategory(null);
    setScene(null);
  }

  return (
    <div className="bl-page">
      <a className="mk-skip" href="#main">
        跳到主内容
      </a>
      <Header selectedCount={selected.length} onOpenComposer={() => setComposerOpen(true)} />

      <main id="main">
        <section className="bl-hero">
          <div className="bl-wrap bl-hero__grid">
            <div className="bl-hero__copy">
              <h1>
                二十块积木，
                <br />
                拆开就能用。
              </h1>
              <p className="bl-hero__lead">
                实测过的前端积木：动效、交互、布局、组件。每块都带实时演示、可调参数，和一份能直接交给 AI 的规格。
              </p>
              <div className="bl-hero__actions">
                <a className="bl-btn" href="#library">
                  浏览积木
                </a>
                <button type="button" className="bl-text-btn" onClick={() => setComposerOpen(true)}>
                  打开组合 →
                </button>
              </div>
              <p className="bl-hero__meta">
                {blocks.length || 20} 块 · {categories.length || 7} 个分类 · {totalParams || 68} 个参数
              </p>
            </div>

            <figure className="bl-hero__stage" data-ui>
              <iframe
                src={`/effects/${HERO_DEMO.slug}/demo.html`}
                title={`${HERO_DEMO.name} 实时演示`}
                aria-hidden="true"
                tabIndex={-1}
                sandbox="allow-scripts allow-forms"
                loading="eager"
              />
              <figcaption>
                正在演示：{HERO_DEMO.name}
                <span>16:10 · 真实画面</span>
              </figcaption>
            </figure>
          </div>
        </section>

        <section id="library" className="bl-library">
          <div className="bl-wrap">
            <div className="bl-library__head">
              <h2>积木墙</h2>
              <p>按分类和场景筛。点开任何一块，看实时演示、参数和实现规格。</p>
            </div>

            <div className="bl-toolbar">
              <div className="bl-search">
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="搜索名称、场景，或规格里的关键词"
                  aria-label="搜索积木"
                />
                {query && (
                  <button type="button" onClick={() => setQuery("")} aria-label="清空搜索" className="bl-search__clear">
                    清空
                  </button>
                )}
              </div>
              <div className="bl-toolbar__count">
                <span aria-live="polite">
                  {visible.length} / {blocks.length || 20}
                </span>
                {hasFilter && (
                  <button type="button" onClick={resetFilters} className="bl-text-btn">
                    清除筛选
                  </button>
                )}
              </div>
              <FilterRow
                label="分类"
                options={categories}
                labels={CATEGORY_LABELS}
                active={category}
                counts={categoryCounts}
                onSelect={(value) => setCategory((current) => (current === value ? null : value))}
              />
              <FilterRow
                label="场景"
                options={scenes}
                labels={SCENE_LABELS}
                active={scene}
                counts={sceneCounts}
                onSelect={(value) => setScene((current) => (current === value ? null : value))}
              />
            </div>

            <div className="bl-results">
              {state === "loading" && (
                <div className="bl-grid" aria-label="正在读取积木">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div key={index} className="bl-skeleton" />
                  ))}
                </div>
              )}

              {state === "error" && (
                <div className="bl-empty">
                  <SearchX size={26} aria-hidden="true" />
                  <p>积木数据没拉到，可能是接口暂时不可用。</p>
                  <button type="button" onClick={() => window.location.reload()} className="bl-btn">
                    重新加载
                  </button>
                </div>
              )}

              {state === "ready" && visible.length === 0 && (
                <div className="bl-empty">
                  <SearchX size={26} aria-hidden="true" />
                  <p>这个条件下一块都没命中。</p>
                  {hasFilter && (
                    <button type="button" onClick={resetFilters} className="bl-btn">
                      清除筛选
                    </button>
                  )}
                </div>
              )}

              {state === "ready" && visible.length > 0 && (
                <div className={`bl-grid${filtering ? " bl-grid--filtering" : ""}`}>
                  {visible.map((block) => (
                    <BlockCard
                      key={block.slug}
                      block={block}
                      selected={selected.includes(block.slug)}
                      onOpen={() => setOpenSlug(block.slug)}
                      onToggle={() => toggle(block.slug)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        <About onOpenComposer={() => setComposerOpen(true)} />
      </main>

      <Footer />

      {selected.length > 0 && !composerOpen && (
        <div className="bl-selection" role="region" aria-label="已选积木">
          <div className="bl-wrap bl-selection__inner">
            <span>已选 {selected.length} 块</span>
            <button type="button" onClick={() => setSelected([])} className="bl-selection__clear">
              清空
            </button>
            <button type="button" onClick={() => setComposerOpen(true)} className="bl-btn">
              组合需求
            </button>
          </div>
        </div>
      )}

      <BlockDrawer
        block={openBlock}
        selected={openBlock ? selected.includes(openBlock.slug) : false}
        onClose={() => setOpenSlug(null)}
        onToggle={() => {
          if (openBlock) toggle(openBlock.slug);
        }}
      />

      <ComposerPanel
        open={composerOpen}
        blocks={selectedBlocks}
        stack={stack}
        onStackChange={setStack}
        onRemove={(slug) => setSelected((current) => current.filter((item) => item !== slug))}
        onClear={() => setSelected([])}
        onClose={() => setComposerOpen(false)}
      />
    </div>
  );
}

function Header({ selectedCount, onOpenComposer }: { selectedCount: number; onOpenComposer: () => void }) {
  return (
    <header className="bl-header">
      <div className="bl-wrap bl-header__inner">
        <a className="bl-brand" href="https://meark.cn">
          MEARK <span>BLOCKS</span>
        </a>
        <nav className="bl-header__nav" aria-label="主导航">
          <a href="#library">积木</a>
          <a href="#about">说明</a>
          <a href="https://wiki.meark.cn">知识库</a>
        </nav>
        <button type="button" onClick={onOpenComposer} className="bl-header__composer">
          组合{selectedCount > 0 ? ` · ${selectedCount}` : ""}
        </button>
      </div>
    </header>
  );
}

interface FilterRowProps {
  label: string;
  options: string[];
  labels: Record<string, string>;
  active: string | null;
  counts: Map<string, number>;
  onSelect: (value: string) => void;
}

function FilterRow({ label, options, labels, active, counts, onSelect }: FilterRowProps) {
  return (
    <div className="bl-filter">
      <span className="bl-filter__label">{label}</span>
      <div className="bl-filter__options">
        {options.map((option) => {
          const count = counts.get(option) ?? 0;
          const isActive = active === option;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelect(option)}
              disabled={count === 0 && !isActive}
              className="bl-filter__option"
              data-active={isActive ? "true" : undefined}
            >
              {labelOf(labels, option)}
              <span>{count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function About({ onOpenComposer }: { onOpenComposer: () => void }) {
  return (
    <section id="about" className="bl-about">
      <div className="bl-wrap bl-about__grid">
        <h2>
          存的是行为，
          <br />
          不是截图。
        </h2>
        <div className="bl-about__copy">
          <p>
            每块积木由一份规格文本驱动：触发条件、参数含义、边界情况、无障碍降级都写在里面。演示只是规格的可见部分。
          </p>
          <p>
            搜索或按分类筛，点开一块看实时演示和参数。点「加入」把积木放进组合，最后按你项目的技术栈生成一份连续的需求文本。React、Vue 3、原生各有一份落地约定。
          </p>
          <button type="button" onClick={onOpenComposer} className="bl-btn">
            打开组合
          </button>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bl-footer">
      <div className="bl-wrap bl-footer__inner">
        <a className="bl-footer__mark" href="/">
          MEARK BLOCKS
        </a>
        <nav className="bl-footer__nav" aria-label="页脚导航">
          <a href="https://meark.cn">主站</a>
          <a href="https://wiki.meark.cn">知识库</a>
          <a href="https://admin.meark.cn">后台</a>
          <a href="https://github.com/meark97">GitHub</a>
          <a href="#library">回到积木</a>
        </nav>
        <a className="bl-footer__mail" href="mailto:hi@meark.cn">
          hi@meark.cn
        </a>
        <p className="bl-footer__note">MEARK · 2026 · 共 20 块，持续加</p>
      </div>
    </footer>
  );
}
