import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { PageHeader } from "../components/PageHeader";
import { Icon } from "../components/Icon";
import { Toast } from "../components/Toast";
import { PreviewPane } from "../components/editor/PreviewPane";
import { TokenRow } from "../components/editor/TokenRow";
import {
  BASE_TOKENS,
  SCALE_FAMILIES,
  SEMANTIC_SUBGROUPS,
  SUBGROUP_LABELS,
  TOKEN_COUNTS,
  TOKEN_DEFINITIONS,
  TOKEN_MAP,
  tokensByGroup,
} from "../data/tokens";
import { buildContrastPairs, buildLightValues, allPairsPass, formatRatio, tokenContrastPairs } from "../lib/theme";
import {
  colorJson,
  cssVariables,
  designSystemStarter,
  multiFileBundle,
  singleFileHtml,
  tailwindTheme,
  tokensConfigBundle,
  type ExportInput,
} from "../lib/exports";
import { copyText, downloadBlob, downloadText } from "../lib/download";
import {
  createCustomToken,
  exportPresetJson,
  isDirty,
  loadPresetState,
  makePreset,
  parseImportedPreset,
  savePresetState,
  validateCustomTokenName,
} from "../lib/presets";
import { useDraftHistory } from "../lib/history";
import { formatColor, parseColor, replaceRgbKeepingAlpha, toHex } from "../lib/color";
import { useTransientMessage } from "../lib/toast";
import { Link } from "../router";
import type {
  ColorPreset,
  ContrastPair,
  PresetDraft,
  TokenGroup,
} from "../types";

type GroupFilter = "all" | TokenGroup | "custom";
type InspectTab = "contrast" | "code" | "export";
type MobilePane = "tokens" | "preview" | "inspect";
type CodeKind = "css" | "tailwind" | "json";

const GROUP_FILTERS: Array<{ value: GroupFilter; label: string }> = [
  { value: "all", label: "全部" },
  { value: "semantic", label: "语义" },
  { value: "scale", label: "色阶" },
  { value: "alpha", label: "透明层" },
  { value: "custom", label: "自定义" },
];

function copyDraft(preset: ColorPreset): PresetDraft {
  return {
    tokens: { ...preset.tokens },
    custom: preset.custom.map((token) => ({ ...token })),
  };
}

function textValue(draft: PresetDraft, name: string): string {
  return draft.tokens[name] ?? "";
}

function tokenMatches(name: string, label: string, description: string, query: string): boolean {
  if (!query) return true;
  return `${name} ${label} ${description}`.toLowerCase().includes(query);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "meark-preset";
}

function modeValue(
  name: string,
  mode: "dark" | "light",
  draft: PresetDraft,
  light: Record<string, string>,
): string {
  return (mode === "dark" ? draft.tokens : light)[name] ?? "transparent";
}

function ContrastSection({
  pairs,
  draft,
  light,
  selectedName,
}: {
  pairs: ContrastPair[];
  draft: PresetDraft;
  light: Record<string, string>;
  selectedName: string;
}) {
  const [failOnly, setFailOnly] = useState(false);
  const passCount = pairs.filter((pair) => pair.pass).length;
  const selectedPairs = tokenContrastPairs(selectedName, pairs);
  const shown = failOnly ? pairs.filter((pair) => !pair.pass) : pairs;
  const allPass = pairs.length > 0 && pairs.every((pair) => pair.pass);

  return (
    <div className="bl-contrast">
      <div className="bl-contrast__summary">
        <span className={allPass ? "bl-status is-ready" : "bl-status is-danger"}>
          {allPass ? "全部通过" : "存在失败"}
        </span>
        <p>
          {passCount} / {pairs.length} 组通过 · WCAG 2.x 4.5:1
        </p>
        <button type="button" className="bl-text-link" onClick={() => setFailOnly((value) => !value)}>
          {failOnly ? "显示全部" : "只看失败"}
        </button>
      </div>

      {selectedPairs.length > 0 && (
        <section className="bl-aa-block" aria-label="当前 token 的对比度预览">
          <h3>当前 token</h3>
          <div className="bl-aa-grid">
            {selectedPairs.slice(0, 6).map((pair) => (
              <div className="bl-aa-item" key={`${pair.mode}-${pair.foreground}-${pair.background}`}>
                <span
                  className="bl-aa"
                  style={{
                    background: modeValue(pair.background, pair.mode, draft, light),
                    color: modeValue(pair.foreground, pair.mode, draft, light),
                  }}
                >
                  Aa
                </span>
                <span>{pair.mode === "dark" ? "暗" : "亮"} · {formatRatio(pair.ratio)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {(["dark", "light"] as const).map((mode) => {
        const modePairs = shown.filter((pair) => pair.mode === mode);
        if (modePairs.length === 0) return null;
        return (
          <section className="bl-pair-group" key={mode}>
            <h3>{mode === "dark" ? "暗色" : "亮色推导"}</h3>
            <div className="bl-pair-list">
              {modePairs.map((pair) => (
                <div
                  className={pair.pass ? "bl-pair is-pass" : "bl-pair is-fail"}
                  key={`${pair.mode}-${pair.foreground}-${pair.background}`}
                >
                  <span
                    className="bl-pair__aa"
                    style={{
                      background: modeValue(pair.background, pair.mode, draft, light),
                      color: modeValue(pair.foreground, pair.mode, draft, light),
                    }}
                  >
                    Aa
                  </span>
                  <div className="bl-pair__names">
                    <code>{pair.foreground.replace("--mk-", "")}</code>
                    <span>on</span>
                    <code>{pair.background.replace("--mk-", "")}</code>
                  </div>
                  <strong>{formatRatio(pair.ratio)}</strong>
                  <span className={pair.pass ? "bl-pair__state is-pass" : "bl-pair__state is-fail"}>
                    {pair.pass ? "通过" : "失败"}
                  </span>
                </div>
              ))}
            </div>
          </section>
        );
      })}

      {shown.length === 0 && (
        <div className="bl-empty bl-empty--compact">
          <Icon name="check" size={20} />
          <p>{failOnly ? "没有失败的组合。" : "没有可检查的组合。"}</p>
        </div>
      )}
    </div>
  );
}

function CodeSection({
  input,
  disabled,
  showMessage,
}: {
  input: ExportInput;
  disabled: boolean;
  showMessage: (message: string) => void;
}) {
  const [kind, setKind] = useState<CodeKind>("css");
  const code = kind === "css" ? cssVariables(input) : kind === "tailwind" ? tailwindTheme(input) : colorJson(input);

  const copy = async () => {
    if (disabled) return;
    const copied = await copyText(code);
    showMessage(copied ? "代码已复制。" : "复制失败，请手动选择。");
  };

  const download = () => {
    if (disabled) return;
    const extension = kind === "json" ? "json" : kind === "tailwind" ? "css" : "css";
    downloadText(`meark-${kind}.${extension}`, code, kind === "json" ? "application/json;charset=utf-8" : "text/css;charset=utf-8");
  };

  return (
    <div className="bl-code-panel">
      <div className="bl-code-tabs" role="tablist" aria-label="代码格式">
        {(["css", "tailwind", "json"] as const).map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={kind === item}
            className={kind === item ? "bl-code-tabs__button is-active" : "bl-code-tabs__button"}
            onClick={() => setKind(item)}
          >
            {item === "css" ? "CSS" : item === "tailwind" ? "Tailwind" : "JSON"}
          </button>
        ))}
      </div>
      {disabled && <p className="bl-lock-note"><Icon name="lock" size={14} /> 对比度未通过，复制与下载已锁定。</p>}
      <pre className="bl-code-block"><code>{code}</code></pre>
      <div className="bl-code-panel__actions">
        <button type="button" className="bl-button" disabled={disabled} onClick={copy}>
          <Icon name="copy" size={16} />
          复制
        </button>
        <button type="button" className="bl-button" disabled={disabled} onClick={download}>
          <Icon name="download" size={16} />
          下载
        </button>
      </div>
    </div>
  );
}

function ExportSection({
  input,
  disabled,
  showMessage,
}: {
  input: ExportInput;
  disabled: boolean;
  showMessage: (message: string) => void;
}) {
  const downloadSingle = () => {
    if (disabled) return;
    downloadText("meark-colors.html", singleFileHtml(input), "text/html;charset=utf-8");
    showMessage("已下载单文件 HTML。");
  };
  const downloadMulti = () => {
    if (disabled) return;
    downloadBlob(multiFileBundle(input), "meark-design-kit.zip");
    showMessage("已下载多文件 zip。");
  };
  const downloadStarter = () => {
    if (disabled) return;
    downloadBlob(designSystemStarter(input), "meark-design-starter.zip");
    showMessage("已下载 starter zip。");
  };
  const downloadConfig = () => {
    if (disabled) return;
    downloadBlob(tokensConfigBundle(input), "meark-tokens.zip");
    showMessage("已下载 tokens 配置 zip。");
  };

  const exports = [
    {
      title: "单文件片段",
      description: "一个可直接打开的 HTML，包含当前 token 与示例结构。",
      icon: "code",
      action: downloadSingle,
    },
    {
      title: "多文件 zip",
      description: "tokens.css、Tailwind、JSON，以及整套 SVG / React 图标。",
      icon: "layers",
      action: downloadMulti,
    },
    {
      title: "设计系统 starter",
      description: "React 19 + Vite + TS，可运行的目录站骨架。",
      icon: "component",
      action: downloadStarter,
    },
    {
      title: "Tokens / config only",
      description: "只要 tokens.css、tailwind.css 和 tokens.json。",
      icon: "braces",
      action: downloadConfig,
    },
  ] as const;

  return (
    <div className="bl-export-panel">
      {disabled && <p className="bl-lock-note"><Icon name="lock" size={14} /> 对比度未通过，导出已锁定。</p>}
      <div className="bl-export-list">
        {exports.map((entry) => (
          <button
            key={entry.title}
            type="button"
            className="bl-export-row"
            disabled={disabled}
            onClick={entry.action}
          >
            <span className="bl-export-row__icon"><Icon name={entry.icon} size={18} /></span>
            <span className="bl-export-row__copy">
              <strong>{entry.title}</strong>
              <small>{entry.description}</small>
            </span>
            <Icon name="download" size={16} />
          </button>
        ))}
      </div>
    </div>
  );
}

export function ColorsEditorPage() {
  const initial = useMemo(() => loadPresetState(), []);
  const [presets, setPresets] = useState<ColorPreset[]>(initial.presets);
  const [activeId, setActiveId] = useState(initial.activeId);
  const activePreset = presets.find((preset) => preset.id === activeId) ?? presets[0] ?? makePreset("MeArk Dark", { tokens: { ...BASE_TOKENS }, custom: [] });
  const history = useDraftHistory(copyDraft(activePreset));
  const { draft, setDraft, undo, redo, reset: resetDraft, canUndo, canRedo } = history;
  const [selectedName, setSelectedName] = useState("--mk-accent");
  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState<GroupFilter>("all");
  const [inspectTab, setInspectTab] = useState<InspectTab>("contrast");
  const [mobilePane, setMobilePane] = useState<MobilePane>("tokens");
  const [message, showMessage] = useTransientMessage();
  const [nameDialog, setNameDialog] = useState<null | "create" | "rename">(null);
  const [nameValue, setNameValue] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [customGroup, setCustomGroup] = useState<TokenGroup>("semantic");
  const [customSlug, setCustomSlug] = useState("brand-extra");
  const [customValue, setCustomValue] = useState(BASE_TOKENS["--mk-accent"] ?? "");
  const [customLabel, setCustomLabel] = useState("自定义强调");
  const [customDescription, setCustomDescription] = useState("只属于当前预设的扩展 token。");
  const [customError, setCustomError] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);

  const nameDialogRef = useRef<HTMLDialogElement>(null);
  const customDialogRef = useRef<HTMLDialogElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const customNames = useMemo(() => draft.custom.map((token) => token.name), [draft.custom]);
  const light = useMemo(() => buildLightValues(draft.tokens, customNames), [draft.tokens, customNames]);
  const pairs = useMemo(() => buildContrastPairs(draft.tokens, light), [draft.tokens, light]);
  const allPass = allPairsPass(pairs);
  const dirty = isDirty(draft, activePreset);
  const selectedDefinition = TOKEN_MAP[selectedName];
  const selectedCustom = draft.custom.find((token) => token.name === selectedName);
  const selectedValue = draft.tokens[selectedName] ?? selectedDefinition?.dark ?? "";
  const selectedColor = parseColor(selectedValue);
  const pickerColor = selectedColor ? toHex(selectedColor) : toHex({ r: 0, g: 0, b: 0, a: 1 });
  const selectedLabel = selectedDefinition?.label ?? selectedCustom?.label ?? selectedName;
  const selectedGroup = selectedDefinition?.group ?? selectedCustom?.group ?? "semantic";
  const exportInput: ExportInput = { tokens: draft.tokens, light, custom: draft.custom };

  useEffect(() => {
    setInputValue(selectedValue);
    setInputError(null);
  }, [selectedName, selectedValue]);

  useEffect(() => {
    if (nameDialog && nameDialogRef.current && !nameDialogRef.current.open) {
      nameDialogRef.current.showModal();
    }
  }, [nameDialog]);

  useEffect(() => {
    if (customOpen && customDialogRef.current && !customDialogRef.current.open) {
      customDialogRef.current.showModal();
    }
  }, [customOpen]);

  const persist = (nextPresets: ColorPreset[], nextActiveId: string) => {
    setPresets(nextPresets);
    setActiveId(nextActiveId);
    savePresetState({ version: 1, activeId: nextActiveId, presets: nextPresets });
  };

  const updateToken = (name: string, value: string) => {
    setDraft({ ...draft, tokens: { ...draft.tokens, [name]: value } });
  };

  const handleColorInput = (nextHex: string) => {
    if (!selectedColor) return;
    const next = replaceRgbKeepingAlpha(selectedColor, nextHex);
    if (!next) return;
    const formatted = formatColor(next);
    setInputValue(formatted);
    setInputError(null);
    updateToken(selectedName, formatted);
  };

  const handleTextInput = (next: string) => {
    setInputValue(next);
    const parsed = parseColor(next);
    if (!parsed) {
      setInputError("请输入合法的 hex、rgb 或 rgba 颜色。");
      return;
    }
    setInputError(null);
    updateToken(selectedName, formatColor(parsed));
  };

  const saveCurrent = () => {
    if (!allPass) {
      showMessage("对比度未通过，保存已锁定。");
      return;
    }
    const nextPreset: ColorPreset = {
      ...activePreset,
      tokens: { ...draft.tokens },
      custom: draft.custom.map((token) => ({ ...token })),
      updatedAt: new Date().toISOString(),
    };
    const nextPresets = presets.map((preset) => (preset.id === activePreset.id ? nextPreset : preset));
    persist(nextPresets, activePreset.id);
    showMessage("预设已保存。");
  };

  const selectPreset = (nextId: string) => {
    if (nextId === activeId) return;
    if (dirty && !window.confirm("当前预设还有未保存修改，切换会丢失。继续？")) return;
    const next = presets.find((preset) => preset.id === nextId);
    if (!next) return;
    resetDraft(copyDraft(next));
    setActiveId(nextId);
    savePresetState({ version: 1, activeId: nextId, presets });
  };

  const openCreate = () => {
    setNameValue("新预设");
    setNameError(null);
    setNameDialog("create");
  };

  const openRename = () => {
    setNameValue(activePreset.name);
    setNameError(null);
    setNameDialog("rename");
  };

  const submitName = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = nameValue.trim();
    if (!name) {
      setNameError("预设名称不能为空。");
      return;
    }
    if (nameDialog === "create") {
      const nextPreset = makePreset(name, draft);
      persist([...presets, nextPreset], nextPreset.id);
      resetDraft(copyDraft(nextPreset));
      setSelectedName("--mk-accent");
      showMessage("已新建预设。");
    } else if (nameDialog === "rename") {
      const nextPresets = presets.map((preset) =>
        preset.id === activePreset.id ? { ...preset, name, updatedAt: new Date().toISOString() } : preset,
      );
      persist(nextPresets, activePreset.id);
      showMessage("预设已重命名。");
    }
    setNameDialog(null);
    nameDialogRef.current?.close();
  };

  const duplicateCurrent = () => {
    const nextPreset = makePreset(`${activePreset.name} 副本`, draft);
    persist([...presets, nextPreset], nextPreset.id);
    resetDraft(copyDraft(nextPreset));
    showMessage("已复制当前预设。");
  };

  const deleteCurrent = () => {
    if (presets.length === 1) {
      showMessage("至少保留一个预设。");
      return;
    }
    if (!window.confirm(`删除预设「${activePreset.name}」？此操作不可撤销。`)) return;
    const index = presets.findIndex((preset) => preset.id === activePreset.id);
    const remaining = presets.filter((preset) => preset.id !== activePreset.id);
    const next = remaining[Math.max(0, index - 1)] ?? remaining[0];
    if (!next) return;
    persist(remaining, next.id);
    resetDraft(copyDraft(next));
    showMessage("预设已删除。");
  };

  const resetCurrent = () => {
    if (!window.confirm(`把「${activePreset.name}」重置为 MeArk 默认值？`)) return;
    const nextPreset: ColorPreset = {
      ...activePreset,
      tokens: { ...BASE_TOKENS },
      custom: [],
      updatedAt: new Date().toISOString(),
    };
    const nextPresets = presets.map((preset) => (preset.id === activePreset.id ? nextPreset : preset));
    persist(nextPresets, activePreset.id);
    resetDraft(copyDraft(nextPreset));
    setSelectedName("--mk-accent");
    showMessage("预设已重置。");
  };

  const exportCurrent = () => {
    const preset: ColorPreset = {
      ...activePreset,
      tokens: { ...draft.tokens },
      custom: draft.custom.map((token) => ({ ...token })),
    };
    downloadText(`${slugify(activePreset.name)}-preset.json`, exportPresetJson(preset), "application/json;charset=utf-8");
    showMessage("预设 JSON 已下载。");
  };

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    const parsed = parseImportedPreset(await file.text());
    if (typeof parsed === "string") {
      showMessage(parsed);
      return;
    }
    const nextPreset = makePreset(parsed.name, parsed.draft);
    persist([...presets, nextPreset], nextPreset.id);
    resetDraft(copyDraft(nextPreset));
    showMessage("预设已导入。");
  };

  const openCustom = () => {
    setCustomGroup("semantic");
    setCustomSlug("brand-extra");
    setCustomValue(BASE_TOKENS["--mk-accent"] ?? "");
    setCustomLabel("自定义强调");
    setCustomDescription("只属于当前预设的扩展 token。");
    setCustomError(null);
    setCustomOpen(true);
  };

  const submitCustom = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(customSlug)) {
      setCustomError("名称只能使用小写字母、数字和连字符。");
      return;
    }
    const name = `--mk-custom-${customGroup}-${customSlug}`;
    const nameError = validateCustomTokenName(name, draft.custom);
    if (nameError) {
      setCustomError(nameError);
      return;
    }
    const parsed = parseColor(customValue);
    if (!parsed) {
      setCustomError("暗色值必须是合法的 hex、rgb 或 rgba 颜色。");
      return;
    }
    const nextToken = createCustomToken(name, customGroup, formatColor(parsed), customLabel, customDescription);
    setDraft({
      tokens: { ...draft.tokens, [name]: nextToken.dark },
      custom: [...draft.custom, nextToken],
    });
    setSelectedName(name);
    setCustomOpen(false);
    customDialogRef.current?.close();
    showMessage("自定义 token 已加入当前预设。");
  };

  const deleteCustom = (name: string) => {
    if (!window.confirm(`删除自定义 token ${name}？`)) return;
    const tokens = { ...draft.tokens };
    delete tokens[name];
    setDraft({ tokens, custom: draft.custom.filter((token) => token.name !== name) });
    if (selectedName === name) setSelectedName("--mk-accent");
    showMessage("自定义 token 已删除。");
  };

  const normalizedQuery = query.trim().toLowerCase();
  const showGroup = (group: GroupFilter) => groupFilter === "all" || groupFilter === group;
  const visibleSemantic = showGroup("semantic")
    ? TOKEN_DEFINITIONS.filter((token) =>
      token.group === "semantic" &&
      tokenMatches(token.name, token.label, token.description, normalizedQuery),
    )
    : [];
  const visibleScale = showGroup("scale")
    ? TOKEN_DEFINITIONS.filter((token) =>
      token.group === "scale" &&
      tokenMatches(token.name, token.label, token.description, normalizedQuery),
    )
    : [];
  const visibleAlpha = showGroup("alpha")
    ? tokensByGroup("alpha").filter((token) =>
      tokenMatches(token.name, token.label, token.description, normalizedQuery),
    )
    : [];
  const visibleCustom = showGroup("custom")
    ? draft.custom.filter((token) =>
      tokenMatches(token.name, token.label, token.description, normalizedQuery),
    )
    : [];

  const selectedPairs = tokenContrastPairs(selectedName, pairs);

  return (
    <div className="bl-page bl-page--editor">
      <PageHeader
        title="Colors 工作台"
        lead="编辑暗色，亮色由 OKLCH 自动推导。对比度任意一项失败时，保存与导出都会锁定。"
        actions={
          <>
            <Link className="bl-button" to="/colors">
              <Icon name="arrow-left" size={16} />
              返回目录
            </Link>
            <button type="button" className="bl-button bl-button--primary" disabled={!dirty || !allPass} onClick={saveCurrent}>
              <Icon name="save" size={16} />
              保存
            </button>
          </>
        }
        meta={
          <div className="bl-stats bl-stats--editor">
            <div>
              <strong>{activePreset.name}</strong>
              <span>当前预设</span>
            </div>
            <div>
              <strong>{TOKEN_COUNTS.total + draft.custom.length}</strong>
              <span>token</span>
            </div>
            <div>
              <strong className={allPass ? "is-pass" : "is-fail"}>{allPass ? "通过" : "未通过"}</strong>
              <span>对比度</span>
            </div>
            <div>
              <strong>{dirty ? "未保存" : "已保存"}</strong>
              <span>状态</span>
            </div>
          </div>
        }
      />

      <div className="bl-editor-tabs" role="tablist" aria-label="工作台面板">
        {(["tokens", "preview", "inspect"] as const).map((pane) => (
          <button
            key={pane}
            type="button"
            role="tab"
            aria-selected={mobilePane === pane}
            className={mobilePane === pane ? "bl-editor-tabs__button is-active" : "bl-editor-tabs__button"}
            onClick={() => setMobilePane(pane)}
          >
            {pane === "tokens" ? "Tokens" : pane === "preview" ? "预览" : "检查"}
          </button>
        ))}
      </div>

      <div className="bl-editor" data-pane={mobilePane}>
        <aside className="bl-editor__panel bl-editor__panel--tokens" aria-label="Token 列表与编辑">
          <div className="bl-preset-bar">
            <label className="bl-field bl-field--preset">
              <span>预设</span>
              <select value={activeId} onChange={(event) => selectPreset(event.target.value)}>
                {presets.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.name}{preset.id === activeId && dirty ? " *" : ""}
                  </option>
                ))}
              </select>
            </label>
            <div className="bl-preset-actions">
              <button type="button" className="bl-icon-button" title="新建预设" aria-label="新建预设" onClick={openCreate}>
                <Icon name="plus" size={16} />
              </button>
              <button type="button" className="bl-icon-button" title="重命名预设" aria-label="重命名预设" onClick={openRename}>
                <Icon name="pencil" size={16} />
              </button>
              <button type="button" className="bl-icon-button" title="复制预设" aria-label="复制预设" onClick={duplicateCurrent}>
                <Icon name="copy" size={16} />
              </button>
              <button type="button" className="bl-icon-button" title="删除预设" aria-label="删除预设" onClick={deleteCurrent}>
                <Icon name="trash" size={16} />
              </button>
              <button type="button" className="bl-icon-button" title="导入 JSON" aria-label="导入 JSON" onClick={() => importInputRef.current?.click()}>
                <Icon name="upload" size={16} />
              </button>
              <button type="button" className="bl-icon-button" title="导出预设 JSON" aria-label="导出预设 JSON" disabled={!allPass} onClick={exportCurrent}>
                <Icon name="download" size={16} />
              </button>
            </div>
            <input ref={importInputRef} type="file" accept="application/json,.json" hidden onChange={importFile} />
          </div>

          <div className="bl-history-bar">
            <button type="button" className="bl-icon-button" title="撤销" aria-label="撤销" disabled={!canUndo} onClick={undo}>
              <Icon name="undo" size={16} />
            </button>
            <button type="button" className="bl-icon-button" title="重做" aria-label="重做" disabled={!canRedo} onClick={redo}>
              <Icon name="redo" size={16} />
            </button>
            <button type="button" className="bl-text-link" onClick={resetCurrent}>重置当前预设</button>
            <span className="bl-history-bar__hint">撤销上限 30 步</span>
          </div>

          <label className="bl-search bl-search--compact">
            <Icon name="search" size={16} />
            <span className="bl-visually-hidden">搜索 token</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索 token"
            />
          </label>

          <div className="bl-editor-filters" role="group" aria-label="筛选 token 分组">
            {GROUP_FILTERS.map((filter) => (
              <button
                key={filter.value}
                type="button"
                className={groupFilter === filter.value ? "bl-filter__button is-active" : "bl-filter__button"}
                aria-pressed={groupFilter === filter.value}
                onClick={() => setGroupFilter(filter.value)}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <div className="bl-editor-token-list">
            {showGroup("semantic") && SEMANTIC_SUBGROUPS.map((subgroup) => {
              const items = visibleSemantic.filter((token) => token.subgroup === subgroup);
              if (items.length === 0) return null;
              return (
                <section className="bl-editor-group" key={subgroup}>
                  <h3>{SUBGROUP_LABELS[subgroup] ?? subgroup}<span>{items.length}</span></h3>
                  {items.map((token) => (
                    <TokenRow
                      key={token.name}
                      name={token.name}
                      label={token.label}
                      dark={textValue(draft, token.name)}
                      selected={selectedName === token.name}
                      onSelect={() => setSelectedName(token.name)}
                    />
                  ))}
                </section>
              );
            })}

            {showGroup("scale") && SCALE_FAMILIES.map((family) => {
              const items = visibleScale.filter((token) => token.scaleFamily === family.family);
              if (items.length === 0) return null;
              return (
                <section className="bl-editor-group" key={family.family}>
                  <h3>{family.label}<span>{items.length}</span></h3>
                  {items.map((token) => (
                    <TokenRow
                      key={token.name}
                      name={token.name}
                      label={token.label}
                      dark={textValue(draft, token.name)}
                      selected={selectedName === token.name}
                      onSelect={() => setSelectedName(token.name)}
                    />
                  ))}
                </section>
              );
            })}

            {showGroup("alpha") && visibleAlpha.length > 0 && (
              <section className="bl-editor-group">
                <h3>透明层<span>{visibleAlpha.length}</span></h3>
                {visibleAlpha.map((token) => (
                  <TokenRow
                    key={token.name}
                    name={token.name}
                    label={token.label}
                    dark={textValue(draft, token.name)}
                    selected={selectedName === token.name}
                    onSelect={() => setSelectedName(token.name)}
                  />
                ))}
              </section>
            )}

            {showGroup("custom") && visibleCustom.length > 0 && (
              <section className="bl-editor-group">
                <h3>自定义<span>{visibleCustom.length}</span></h3>
                {visibleCustom.map((token) => (
                  <TokenRow
                    key={token.name}
                    name={token.name}
                    label={token.label}
                    dark={textValue(draft, token.name)}
                    selected={selectedName === token.name}
                    custom
                    onSelect={() => setSelectedName(token.name)}
                    onDelete={() => deleteCustom(token.name)}
                  />
                ))}
              </section>
            )}

            {visibleSemantic.length === 0 && visibleScale.length === 0 && visibleAlpha.length === 0 && visibleCustom.length === 0 && (
              <div className="bl-empty bl-empty--compact">
                <Icon name="search" size={20} />
                <p>没有匹配的 token。</p>
              </div>
            )}
          </div>

          <div className="bl-token-editor">
            <div className="bl-token-editor__head">
              <div>
                <h3>{selectedLabel}</h3>
                <code>{selectedName}</code>
              </div>
              <span className="bl-role">{selectedGroup}</span>
            </div>
            <div className="bl-token-editor__controls">
              <label className="bl-color-input">
                <span className="bl-visually-hidden">选择色块</span>
                <input type="color" value={pickerColor} onChange={(event) => handleColorInput(event.target.value)} />
              </label>
              <label className="bl-field">
                <span>颜色值</span>
                <input
                  value={inputValue}
                  onChange={(event) => handleTextInput(event.target.value)}
                  aria-invalid={inputError !== null}
                  spellCheck={false}
                />
              </label>
            </div>
            {inputError && <p className="bl-error" role="alert">{inputError}</p>}
            <dl className="bl-token-editor__values">
              <div>
                <dt>Dark</dt>
                <dd>{selectedValue || "—"}</dd>
              </div>
              <div>
                <dt>Light</dt>
                <dd>
                  <Icon name="lock" size={12} />
                  {light[selectedName] ?? "—"}
                </dd>
              </div>
            </dl>
            <div className="bl-token-editor__pairs">
              {selectedPairs.length === 0 ? (
                <span>这个 token 不参与对比度检查。</span>
              ) : (
                selectedPairs.slice(0, 4).map((pair) => (
                  <span
                    key={`${pair.mode}-${pair.foreground}-${pair.background}`}
                    className={pair.pass ? "bl-mini-pair is-pass" : "bl-mini-pair is-fail"}
                  >
                    {pair.mode === "dark" ? "暗" : "亮"} {formatRatio(pair.ratio)}
                  </span>
                ))
              )}
            </div>
            <div className="bl-token-editor__actions">
              <button type="button" className="bl-button" onClick={openCustom}>
                <Icon name="plus" size={14} />
                新增自定义 token
              </button>
              {selectedCustom && (
                <button type="button" className="bl-text-link" onClick={() => deleteCustom(selectedCustom.name)}>
                  删除这个自定义 token
                </button>
              )}
            </div>
          </div>
        </aside>

        <section className="bl-editor__panel bl-editor__panel--preview" aria-label="颜色预览">
          <div className="bl-preview">
            <PreviewPane mode="dark" label="Dark · 编辑值" tokens={draft.tokens} />
            <PreviewPane mode="light" label="Light · 自动推导" tokens={light} />
          </div>
          <p className="bl-preview__note">
            预览画布只读取当前预设变量。站点外壳、目录和抽屉不受编辑影响。
          </p>
        </section>

        <aside className="bl-editor__panel bl-editor__panel--inspect" aria-label="检查与导出">
          <div className="bl-inspect-tabs" role="tablist" aria-label="检查面板">
            {(["contrast", "code", "export"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={inspectTab === tab}
                className={inspectTab === tab ? "bl-inspect-tabs__button is-active" : "bl-inspect-tabs__button"}
                onClick={() => setInspectTab(tab)}
              >
                {tab === "contrast" ? "对比度" : tab === "code" ? "代码" : "导出"}
              </button>
            ))}
          </div>
          {inspectTab === "contrast" && (
            <ContrastSection pairs={pairs} draft={draft} light={light} selectedName={selectedName} />
          )}
          {inspectTab === "code" && (
            <CodeSection input={exportInput} disabled={!allPass} showMessage={showMessage} />
          )}
          {inspectTab === "export" && (
            <ExportSection input={exportInput} disabled={!allPass} showMessage={showMessage} />
          )}
        </aside>
      </div>

      <dialog
        ref={nameDialogRef}
        className="bl-dialog"
        aria-labelledby="preset-dialog-title"
        onClose={() => setNameDialog(null)}
      >
        <form onSubmit={submitName}>
          <header className="bl-dialog__head">
            <h2 id="preset-dialog-title">{nameDialog === "rename" ? "重命名预设" : "新建预设"}</h2>
            <button type="button" className="bl-icon-button" aria-label="关闭" onClick={() => nameDialogRef.current?.close()}>
              <Icon name="close" size={18} />
            </button>
          </header>
          <label className="bl-field">
            <span>预设名称</span>
            <input
              value={nameValue}
              onChange={(event) => setNameValue(event.target.value)}
              autoFocus
              aria-invalid={nameError !== null}
            />
          </label>
          {nameError && <p className="bl-error" role="alert">{nameError}</p>}
          <div className="bl-dialog__actions">
            <button type="button" className="bl-button" onClick={() => nameDialogRef.current?.close()}>取消</button>
            <button type="submit" className="bl-button bl-button--primary">确定</button>
          </div>
        </form>
      </dialog>

      <dialog
        ref={customDialogRef}
        className="bl-dialog"
        aria-labelledby="custom-dialog-title"
        onClose={() => setCustomOpen(false)}
      >
        <form onSubmit={submitCustom}>
          <header className="bl-dialog__head">
            <h2 id="custom-dialog-title">新增自定义 token</h2>
            <button type="button" className="bl-icon-button" aria-label="关闭" onClick={() => customDialogRef.current?.close()}>
              <Icon name="close" size={18} />
            </button>
          </header>
          <div className="bl-dialog__grid">
            <label className="bl-field">
              <span>分组</span>
              <select value={customGroup} onChange={(event) => setCustomGroup(event.target.value as TokenGroup)}>
                <option value="semantic">semantic</option>
                <option value="scale">scale</option>
                <option value="alpha">alpha</option>
              </select>
            </label>
            <label className="bl-field">
              <span>名称后缀</span>
              <input
                value={customSlug}
                onChange={(event) => setCustomSlug(event.target.value)}
                autoFocus
                spellCheck={false}
              />
            </label>
          </div>
          <p className="bl-dialog__preview">
            完整名称：<code>--mk-custom-{customGroup}-{customSlug || "name"}</code>
          </p>
          <div className="bl-dialog__grid">
            <label className="bl-field">
              <span>显示名称</span>
              <input value={customLabel} onChange={(event) => setCustomLabel(event.target.value)} />
            </label>
            <label className="bl-field">
              <span>暗色值</span>
              <input value={customValue} onChange={(event) => setCustomValue(event.target.value)} spellCheck={false} />
            </label>
          </div>
          <label className="bl-field">
            <span>用途说明</span>
            <input value={customDescription} onChange={(event) => setCustomDescription(event.target.value)} />
          </label>
          {customError && <p className="bl-error" role="alert">{customError}</p>}
          <div className="bl-dialog__actions">
            <button type="button" className="bl-button" onClick={() => customDialogRef.current?.close()}>取消</button>
            <button type="submit" className="bl-button bl-button--primary">加入预设</button>
          </div>
        </form>
      </dialog>

      <Toast message={message} />
    </div>
  );
}
