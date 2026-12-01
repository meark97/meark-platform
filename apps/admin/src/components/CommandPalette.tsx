import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { api, type BlockItem, type MediaItem, type PostSummary } from "../lib/api";
import { NAV_ITEMS } from "../config/nav";
import { Icon, type IconName } from "./icons";
import {
  resolveTheme,
  setThemeMode,
  useSystemTheme,
  useThemeMode,
} from "../lib/theme";
import { cn } from "../lib/cn";

interface Command {
  id: string;
  group: string;
  label: string;
  hint?: string;
  keywords: string;
  icon: IconName;
  run: () => void;
}

interface ContentData {
  posts: PostSummary[];
  blocks: BlockItem[];
  media: MediaItem[];
}

type ContentState = "idle" | "loading" | "ready" | "error";

const SITE_LABEL: Record<string, string> = {
  web: "主站",
  wiki: "知识库",
  blocks: "积木库",
};

const STATUS_LABEL: Record<string, string> = {
  published: "已发布",
  draft: "草稿",
  archived: "已归档",
};

function highlight(text: string, query: string): ReactNode {
  const trimmed = query.trim();
  if (!trimmed) return text;
  const index = text.toLowerCase().indexOf(trimmed.toLowerCase());
  if (index < 0) return text;
  return (
    <>
      {text.slice(0, index)}
      <mark className="ad-cmd__mark">{text.slice(index, index + trimmed.length)}</mark>
      {text.slice(index + trimmed.length)}
    </>
  );
}

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const themeMode = useThemeMode();
  const systemTheme = useSystemTheme();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const loadingRef = useRef(false);
  const generationRef = useRef(0);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [content, setContent] = useState<ContentData | null>(null);
  const [contentState, setContentState] = useState<ContentState>("idle");

  const commands = useMemo<Command[]>(() => {
    const navigation = NAV_ITEMS.map((item) => ({
      id: `go-${item.to}`,
      group: "跳转",
      label: item.label,
      hint: item.to,
      keywords: `${item.label} ${item.to}`,
      icon: item.icon,
      run: () => navigate(item.to),
    }));

    const resolved = resolveTheme(themeMode, systemTheme);
    const actions: Command[] = [
      {
        id: "new-post",
        group: "快捷动作",
        label: "新建文章",
        hint: "打开编辑器",
        keywords: "新建 写 文章 post",
        icon: "newPost",
        run: () => navigate("/posts/new"),
      },
      {
        id: "upload-media",
        group: "快捷动作",
        label: "上传媒体",
        hint: "打开媒体库",
        keywords: "上传 图片 媒体 media upload",
        icon: "newMedia",
        run: () => navigate("/media"),
      },
      {
        id: "theme",
        group: "快捷动作",
        label: resolved === "dark" ? "切换到亮色主题" : "切换到暗色主题",
        hint: "外观",
        keywords: "主题 亮色 暗色 外观 theme",
        icon: resolved === "dark" ? "sun" : "moon",
        run: () => setThemeMode(resolved === "dark" ? "light" : "dark"),
      },
    ];

    return [...navigation, ...actions];
  }, [navigate, themeMode, systemTheme]);

  useEffect(() => {
    generationRef.current += 1;
    loadingRef.current = false;
    setContent(null);
    setContentState("idle");
  }, [open]);

  useEffect(() => {
    const needle = query.trim();
    if (!open || !needle || content || loadingRef.current) return;

    const generation = generationRef.current;
    loadingRef.current = true;
    setContentState("loading");

    const search = async (): Promise<void> => {
      const [postsResult, blocksResult, mediaResult] = await Promise.all([
        api.posts().then(
          (value) => ({ ok: true as const, value }),
          () => ({ ok: false as const, value: [] as PostSummary[] }),
        ),
        api.blocks().then(
          (value) => ({ ok: true as const, value }),
          () => ({ ok: false as const, value: [] as BlockItem[] }),
        ),
        api.media().then(
          (value) => ({ ok: true as const, value }),
          () => ({ ok: false as const, value: [] as MediaItem[] }),
        ),
      ] as const);

      if (generation !== generationRef.current) return;

      const failed = !postsResult.ok && !blocksResult.ok && !mediaResult.ok;
      if (failed) {
        setContentState("error");
      } else {
        setContent({
          posts: postsResult.value,
          blocks: blocksResult.value,
          media: mediaResult.value,
        });
        setContentState("ready");
      }
      loadingRef.current = false;
    };

    void search();
  }, [content, open, query]);

  const contentCommands = useMemo<Command[]>(() => {
    const needle = query.trim().toLowerCase();
    if (!content || !needle) return [];

    const posts = content.posts
      .filter((post) =>
        `${post.title} ${post.slug} ${post.description} ${post.tags.join(" ")}`
          .toLowerCase()
          .includes(needle),
      )
      .slice(0, 6)
      .map((post) => ({
        id: `post-${post.id}`,
        group: "文章",
        label: post.title,
        hint: `${SITE_LABEL[post.site] ?? post.site} · ${STATUS_LABEL[post.status] ?? post.status}`,
        keywords: `${post.title} ${post.slug} ${post.description} ${post.tags.join(" ")}`,
        icon: "posts" as const,
        run: () => navigate(`/posts/${post.id}`),
      }));

    const blocks = content.blocks
      .filter((block) =>
        `${block.name} ${block.slug} ${block.summary} ${block.tags.join(" ")}`
          .toLowerCase()
          .includes(needle),
      )
      .slice(0, 6)
      .map((block) => ({
        id: `block-${block.id}`,
        group: "积木",
        label: block.name,
        hint: block.slug,
        keywords: `${block.name} ${block.slug} ${block.summary} ${block.tags.join(" ")}`,
        icon: "blocks" as const,
        run: () => navigate("/blocks"),
      }));

    const media = content.media
      .filter((item) => `${item.filename} ${item.key} ${item.mime}`.toLowerCase().includes(needle))
      .slice(0, 6)
      .map((item) => ({
        id: `media-${item.id}`,
        group: "媒体",
        label: item.filename,
        hint: item.key,
        keywords: `${item.filename} ${item.key} ${item.mime}`,
        icon: "media" as const,
        run: () => navigate("/media"),
      }));

    return [...posts, ...blocks, ...media];
  }, [content, navigate, query]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return commands;
    return [...commands, ...contentCommands].filter((command) =>
      command.keywords.toLowerCase().includes(needle),
    );
  }, [commands, contentCommands, query]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      setQuery("");
      setActive(0);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    setActive((index) => Math.min(index, Math.max(0, filtered.length - 1)));
  }, [filtered.length]);

  const run = (command: Command | undefined): void => {
    if (!command) return;
    onClose();
    window.setTimeout(command.run, 0);
  };

  const groups = filtered.reduce<Array<{ label: string; items: Command[] }>>((list, command) => {
    const group = list.find((entry) => entry.label === command.group);
    if (group) group.items.push(command);
    else list.push({ label: command.group, items: [command] });
    return list;
  }, []);

  const searching = query.trim().length > 0;
  const loadingContent = searching && contentState === "loading";
  const contentError = searching && contentState === "error";

  return (
    <dialog
      ref={dialogRef}
      className="ad-cmd"
      aria-label="命令面板"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={() => {
        if (open) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="ad-cmd__search">
        <Icon name="search" size={16} />
        <input
          ref={inputRef}
          className="ad-cmd__input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索页面、动作、文章、积木、媒体…"
          aria-label="搜索命令和内容"
          aria-controls="ad-cmd-list"
          aria-activedescendant={filtered[active] ? `ad-cmd-${filtered[active].id}` : undefined}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActive((index) => (filtered.length === 0 ? 0 : (index + 1) % filtered.length));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((index) =>
                filtered.length === 0 ? 0 : (index - 1 + filtered.length) % filtered.length,
              );
            } else if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              run(filtered[active]);
            } else if (event.key === "Escape") {
              event.preventDefault();
              onClose();
            }
          }}
        />
        <kbd className="ad-kbd">esc</kbd>
      </div>

      <div className="ad-cmd__list" id="ad-cmd-list" role="listbox" aria-label="命令和内容">
        {filtered.length === 0 ? (
          loadingContent ? (
            <div className="ad-cmd__status" aria-live="polite">
              正在搜索内容…
            </div>
          ) : (
            <div className="ad-cmd__empty">
              <p>没有匹配的结果</p>
              <span>换个词试试，或按 Esc 关闭。</span>
            </div>
          )
        ) : (
          groups.map((group) => (
            <div key={group.label} className="ad-cmd__group">
              <p className="ad-cmd__grouplabel">{group.label}</p>
              {group.items.map((command) => {
                const index = filtered.indexOf(command);
                return (
                  <button
                    key={command.id}
                    id={`ad-cmd-${command.id}`}
                    type="button"
                    role="option"
                    aria-selected={index === active}
                    className={cn("ad-cmd__item", index === active && "is-active")}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => run(command)}
                  >
                    <Icon name={command.icon} size={15} />
                    <span className="ad-cmd__label">{highlight(command.label, query)}</span>
                    {command.hint ? (
                      <span className="ad-cmd__hint">{highlight(command.hint, query)}</span>
                    ) : null}
                    {index === active ? <Icon name="enter" size={13} /> : null}
                  </button>
                );
              })}
            </div>
          ))
        )}

        {loadingContent && filtered.length > 0 ? (
          <div className="ad-cmd__status" aria-live="polite">
            正在搜索内容…
          </div>
        ) : null}
        {contentError ? (
          <div className="ad-cmd__status" role="status">
            内容搜索暂不可用，仍可跳转页面和执行动作。
          </div>
        ) : null}
      </div>

      <footer className="ad-cmd__foot">
        <span>
          <kbd className="ad-kbd">↑</kbd>
          <kbd className="ad-kbd">↓</kbd> 选择
        </span>
        <span>
          <kbd className="ad-kbd">↵</kbd> 执行
        </span>
        <span>
          <kbd className="ad-kbd">esc</kbd> 关闭
        </span>
      </footer>
    </dialog>
  );
}
