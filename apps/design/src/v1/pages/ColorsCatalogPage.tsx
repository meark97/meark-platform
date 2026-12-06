import { useMemo, useState, type ReactNode } from "react";
import { PageHeader } from "../components/PageHeader";
import { Icon } from "../components/Icon";
import { Toast } from "../components/Toast";
import {
  BASE_TOKENS,
  SCALE_FAMILIES,
  SEMANTIC_SUBGROUPS,
  SUBGROUP_LABELS,
  TOKEN_COUNTS,
  TOKEN_DEFINITIONS,
  tokensByGroup,
} from "../data/tokens";
import { allPairsPass, buildContrastPairs, buildLightValues } from "../lib/theme";
import { cssVariables } from "../lib/exports";
import { copyText } from "../lib/download";
import { loadPresetState } from "../lib/presets";
import { useTransientMessage } from "../lib/toast";
import { Link } from "../router";
import type { CustomToken, TokenDefinition, TokenGroup } from "../types";

type GroupFilter = "all" | TokenGroup | "custom";

const GROUP_FILTERS: Array<{ value: GroupFilter; label: string }> = [
  { value: "all", label: "全部" },
  { value: "semantic", label: "语义色" },
  { value: "scale", label: "原始色阶" },
  { value: "alpha", label: "描边 / 透明层" },
  { value: "custom", label: "自定义" },
];

function includesQuery(query: string, ...values: string[]): boolean {
  if (!query) return true;
  return values.some((value) => value.toLowerCase().includes(query));
}

function TokenCard({
  token,
  lightValue,
}: {
  token: TokenDefinition | CustomToken;
  lightValue: string;
}) {
  const isCustom = !("role" in token);
  const role = isCustom ? "custom" : token.role;
  const description = token.description;
  return (
    <article className="bl-token-card">
      <div className="bl-token-card__swatches">
        <span className="bl-token-card__swatch" style={{ background: token.dark }} title="暗色值" />
        <span className="bl-token-card__swatch" style={{ background: lightValue }} title="亮色推导值" />
      </div>
      <div className="bl-token-card__body">
        <div className="bl-token-card__title">
          <h3>{token.label}</h3>
          <span className="bl-role">{role}</span>
        </div>
        <code>{token.name}</code>
        <p>{description}</p>
        <dl className="bl-value-pair">
          <div>
            <dt>Dark</dt>
            <dd>{token.dark}</dd>
          </div>
          <div>
            <dt>Light</dt>
            <dd>{lightValue}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}

function Collapse({
  title,
  count,
  children,
  defaultOpen = true,
}: {
  title: string;
  count: number;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <details
      className="bl-collapse"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="bl-collapse__summary">
        <span>{title}</span>
        <span className="bl-collapse__count">{count}</span>
        <Icon name="chevron-down" size={16} className="bl-collapse__chevron" />
      </summary>
      <div className="bl-collapse__body">{children}</div>
    </details>
  );
}

export function ColorsCatalogPage() {
  const state = useMemo(() => loadPresetState(), []);
  const active = state.presets.find((preset) => preset.id === state.activeId) ?? state.presets[0];
  const tokens = active?.tokens ?? BASE_TOKENS;
  const custom = active?.custom ?? [];
  const customNames = custom.map((token) => token.name);
  const light = useMemo(() => buildLightValues(tokens, customNames), [tokens, customNames]);
  const pairs = useMemo(() => buildContrastPairs(tokens, light), [tokens, light]);
  const allPass = allPairsPass(pairs);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<GroupFilter>("all");
  const [message, showMessage] = useTransientMessage();
  const normalizedQuery = query.trim().toLowerCase();

  const visibleSemantic = useMemo(
    () => TOKEN_DEFINITIONS.filter((token) =>
      token.group === "semantic" &&
      includesQuery(normalizedQuery, token.name, token.label, token.description, SUBGROUP_LABELS[token.subgroup] ?? ""),
    ),
    [normalizedQuery],
  );

  const visibleScale = useMemo(
    () => SCALE_FAMILIES.filter((family) =>
      includesQuery(
        normalizedQuery,
        family.label,
        family.description,
        `--mk-${family.family}`,
        ...family.steps.map((step) => `${family.label} ${step.step} --mk-${family.family}-${step.step}`),
      ),
    ),
    [normalizedQuery],
  );

  const visibleAlpha = useMemo(
    () => tokensByGroup("alpha").filter((token) =>
      includesQuery(normalizedQuery, token.name, token.label, token.description),
    ),
    [normalizedQuery],
  );

  const visibleCustom = useMemo(
    () => custom.filter((token) =>
      includesQuery(normalizedQuery, token.name, token.label, token.description),
    ),
    [custom, normalizedQuery],
  );

  const showSemantic = group === "all" || group === "semantic";
  const showScale = group === "all" || group === "scale";
  const showAlpha = group === "all" || group === "alpha";
  const showCustom = group === "all" || group === "custom";
  const hasResults = (showSemantic && visibleSemantic.length > 0) ||
    (showScale && visibleScale.length > 0) ||
    (showAlpha && visibleAlpha.length > 0) ||
    (showCustom && visibleCustom.length > 0);

  const copyAll = async () => {
    if (!allPass) {
      showMessage("当前预设对比度未通过，复制 CSS 已锁定。请到工作台修正。");
      return;
    }
    const copied = await copyText(cssVariables({ tokens, light, custom }));
    showMessage(copied ? "已复制当前预设的 CSS 变量。" : "复制失败，请改用导出。");
  };

  return (
    <div className="bl-page">
      <PageHeader
        title="Colors"
        lead="语义色、原始色阶和透明层都在这里。目录只读；改值去工作台，亮色由暗色自动推导。"
        actions={
          <>
            <button
              type="button"
              className="bl-button"
              disabled={!allPass}
              title={allPass ? "复制当前预设的 CSS 变量" : "对比度未通过，复制已锁定"}
              onClick={copyAll}
            >
              <Icon name="copy" size={16} />
              复制 CSS
            </button>
            <Link className="bl-button bl-button--primary" to="/colors/editor">
              打开工作台
              <Icon name="arrow-up-right" size={16} />
            </Link>
          </>
        }
        meta={
          <div className="bl-stats">
            <div>
              <strong>{TOKEN_COUNTS.total + custom.length}</strong>
              <span>全部 token</span>
            </div>
            <div>
              <strong>{TOKEN_COUNTS.semantic}</strong>
              <span>语义色</span>
            </div>
            <div>
              <strong>{TOKEN_COUNTS.scale}</strong>
              <span>原始色阶</span>
            </div>
            <div>
              <strong>{TOKEN_COUNTS.alpha}</strong>
              <span>透明层</span>
            </div>
            <div>
              <strong>{custom.length}</strong>
              <span>自定义</span>
            </div>
          </div>
        }
      />

      {!allPass && (
        <p className="bl-lock-note">
          <Icon name="lock" size={14} /> 当前预设对比度未通过，复制 CSS 已锁定。请到工作台修正。
        </p>
      )}

      <div className="bl-toolbar">
        <label className="bl-search">
          <Icon name="search" size={18} />
          <span className="bl-visually-hidden">搜索颜色 token</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索 token 名称、用途或色阶"
          />
        </label>
        <div className="bl-filter" role="group" aria-label="按分组筛选">
          {GROUP_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              className={group === filter.value ? "bl-filter__button is-active" : "bl-filter__button"}
              aria-pressed={group === filter.value}
              onClick={() => setGroup(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {!hasResults && (
        <div className="bl-empty">
          <Icon name="search" size={24} />
          <h2>没有匹配的 token</h2>
          <p>换一个关键词，或切换分组。</p>
        </div>
      )}

      {showSemantic && visibleSemantic.length > 0 && (
        <section className="bl-color-zone" aria-labelledby="semantic-title">
          <div className="bl-zone-head">
            <h2 id="semantic-title">语义色</h2>
            <p>按用途命名，不按颜色命名。所有前景/背景组合都按 WCAG 4.5:1 检查。</p>
          </div>
          {SEMANTIC_SUBGROUPS.map((subgroup) => {
            const items = visibleSemantic.filter((token) => token.subgroup === subgroup);
            if (items.length === 0) return null;
            return (
              <Collapse key={subgroup} title={SUBGROUP_LABELS[subgroup] ?? subgroup} count={items.length}>
                <div className="bl-token-grid">
                  {items.map((token) => (
                    <TokenCard key={token.name} token={token} lightValue={light[token.name] ?? token.dark} />
                  ))}
                </div>
              </Collapse>
            );
          })}
        </section>
      )}

      {showScale && visibleScale.length > 0 && (
        <section className="bl-color-zone" aria-labelledby="scale-title">
          <div className="bl-zone-head">
            <h2 id="scale-title">原始色阶</h2>
            <p>11 阶原始值，保持固定；不随亮色模式翻转，适合做品牌资产与图表。</p>
          </div>
          {visibleScale.map((family) => (
            <Collapse key={family.family} title={family.label} count={family.steps.length}>
              <div className="bl-scale-row">
                {family.steps.map((step) => {
                  const name = `--mk-${family.family}-${step.step}`;
                  return (
                    <div className="bl-scale-step" key={step.step}>
                      <span style={{ background: step.value }} />
                      <strong>{step.step}</strong>
                      <code>{name}</code>
                    </div>
                  );
                })}
              </div>
            </Collapse>
          ))}
        </section>
      )}

      {showAlpha && visibleAlpha.length > 0 && (
        <section className="bl-color-zone" aria-labelledby="alpha-title">
          <div className="bl-zone-head">
            <h2 id="alpha-title">描边与透明层</h2>
            <p>描边和透明层跟随暗色定义；参考底色是二级表面。</p>
          </div>
          <Collapse title="透明层" count={visibleAlpha.length}>
            <div className="bl-token-grid">
              {visibleAlpha.map((token) => (
                <TokenCard key={token.name} token={token} lightValue={light[token.name] ?? token.dark} />
              ))}
            </div>
          </Collapse>
        </section>
      )}

      {showCustom && visibleCustom.length > 0 && (
        <section className="bl-color-zone" aria-labelledby="custom-title">
          <div className="bl-zone-head">
            <h2 id="custom-title">自定义</h2>
            <p>只存在于当前预设，不覆盖内置 token。</p>
          </div>
          <Collapse title="自定义 token" count={visibleCustom.length}>
            <div className="bl-token-grid">
              {visibleCustom.map((token) => (
                <TokenCard key={token.name} token={token} lightValue={light[token.name] ?? token.dark} />
              ))}
            </div>
          </Collapse>
        </section>
      )}

      {showCustom && custom.length === 0 && (
        <div className="bl-inline-note">
          <Icon name="info" size={18} />
          <p>
            当前预设还没有自定义 token。去工作台添加，命名必须是
            <code> --mk-custom-semantic-name </code>
            这类格式。
          </p>
          <Link className="bl-text-link" to="/colors/editor">
            去工作台
          </Link>
        </div>
      )}

      <Toast message={message} />
    </div>
  );
}
