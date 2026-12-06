import { useMemo, useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { Icon } from "../components/Icon";
import {
  COMPONENT_CATEGORIES,
  COMPONENT_COUNTS,
  COMPONENT_LIBRARY,
} from "../data/components";
import { Link } from "../router";
import type { ComponentDefinition } from "../types";

const COMPONENT_ICONS: Record<string, string> = {
  button: "bolt",
  input: "pencil",
  select: "chevron-down",
  "checkbox-radio": "check",
  dialog: "layers",
  tabs: "component",
  toast: "alert",
  tooltip: "info",
};

const STATUS_LABELS: Record<ComponentDefinition["status"], string> = {
  stable: "Stable",
  beta: "Beta",
  draft: "Draft",
};

function matches(component: ComponentDefinition, query: string, category: string, status: string): boolean {
  if (category !== "all" && component.category !== category) return false;
  if (status !== "all" && component.status !== status) return false;
  if (!query) return true;
  const haystack = [
    component.slug,
    component.name,
    component.title,
    component.summary,
    component.category,
    component.tags.join(" "),
  ].join(" ").toLowerCase();
  return haystack.includes(query);
}

export function ComponentsPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const normalizedQuery = query.trim().toLowerCase();
  const statuses = useMemo(
    () => Array.from(new Set(COMPONENT_LIBRARY.map((component) => component.status))),
    [],
  );
  const filtered = useMemo(
    () => COMPONENT_LIBRARY.filter((component) => matches(component, normalizedQuery, category, status)),
    [normalizedQuery, category, status],
  );

  return (
    <div className="bl-page">
      <PageHeader
        title="Components"
        lead={`${COMPONENT_COUNTS.total} 个基础组件，先跑通一条组件生产管线：预览、状态、API、代码与无障碍说明都在同一页。`}
        actions={
          <>
            <Link className="bl-button" to="/tokens">
              查看 Tokens
              <Icon name="arrow-up-right" size={16} />
            </Link>
            <Link className="bl-button bl-button--primary" to="/components/button">
              从 Button 开始
              <Icon name="chevron-right" size={16} />
            </Link>
          </>
        }
        meta={
          <div className="bl-stats">
            <div>
              <strong>{COMPONENT_COUNTS.total}</strong>
              <span>组件</span>
            </div>
            <div>
              <strong>{COMPONENT_COUNTS.categories}</strong>
              <span>分类</span>
            </div>
            <div>
              <strong>{COMPONENT_COUNTS.states}</strong>
              <span>状态</span>
            </div>
            <div>
              <strong>{COMPONENT_COUNTS.tokens}</strong>
              <span>依赖 token</span>
            </div>
          </div>
        }
      />

      <div className="bl-component-toolbar">
        <label className="bl-search bl-component-search">
          <Icon name="search" size={18} />
          <span className="bl-visually-hidden">搜索组件</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索名称、slug、标签"
          />
        </label>
        <div className="bl-select-group">
          <label>
            <span>状态</span>
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="all">全部状态</option>
              {statuses.map((item) => (
                <option key={item} value={item}>{STATUS_LABELS[item]}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="bl-component-filters" role="group" aria-label="按分类筛选组件">
        <button
          type="button"
          className="bl-component-filter"
          aria-pressed={category === "all"}
          onClick={() => setCategory("all")}
        >
          全部
        </button>
        {COMPONENT_CATEGORIES.map((item) => (
          <button
            key={item}
            type="button"
            className="bl-component-filter"
            aria-pressed={category === item}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <p className="bl-component-result">
        <span><strong>{filtered.length}</strong> 个组件</span>
        <span>
          {category === "all" ? "全部分类" : category}
          {status === "all" ? "" : ` · ${STATUS_LABELS[status as ComponentDefinition["status"]]}`}
          {normalizedQuery ? ` · “${query.trim()}”` : ""}
        </span>
      </p>

      {filtered.length === 0 ? (
        <div className="bl-empty">
          <Icon name="search" size={24} />
          <h2>没有匹配的组件</h2>
          <p>换一个关键词，或清空分类与状态筛选。</p>
          <button
            type="button"
            className="bl-button"
            onClick={() => {
              setQuery("");
              setCategory("all");
              setStatus("all");
            }}
          >
            清空筛选
          </button>
        </div>
      ) : (
        <div className="bl-component-grid">
          {filtered.map((component) => {
            const index = COMPONENT_LIBRARY.findIndex((item) => item.slug === component.slug) + 1;
            return (
              <Link className="bl-component-card" key={component.slug} to={`/components/${component.slug}`}>
                <div className="bl-component-card__top">
                  <span className="bl-component-card__index">
                    {String(index).padStart(2, "0")} / {component.category}
                  </span>
                  <span className={`bl-status${component.status === "stable" ? " is-ready" : ""}`}>
                    {STATUS_LABELS[component.status]}
                  </span>
                </div>
                <div className="bl-component-card__body">
                  <span className="bl-component-card__glyph">
                    <Icon name={COMPONENT_ICONS[component.slug] ?? "component"} size={20} />
                  </span>
                  <h2 className="bl-component-card__name">
                    {component.name}
                    <span>{component.title}</span>
                  </h2>
                  <p className="bl-component-card__summary">{component.summary}</p>
                </div>
                <div className="bl-component-card__foot">
                  <span>{component.tokens.length} tokens · {component.states.length} states</span>
                  <span>打开 <Icon name="chevron-right" size={14} /></span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
