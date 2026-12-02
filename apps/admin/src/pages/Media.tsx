import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PageHeader } from "../components/Shell";
import { confirmAction } from "../components/confirm";
import { Icon } from "../components/icons";
import {
  Button,
  Drawer,
  Empty,
  IconButton,
  Input,
  Skeleton,
  Tabs,
} from "../components/ui";
import { api, type MediaItem } from "../lib/api";
import { formatBytes, formatDateTime } from "../lib/format";
import { showToast } from "../lib/toast";

const KIND_FILTER = [
  { value: "all", label: "全部" },
  { value: "image", label: "图片" },
  { value: "file", label: "文档" },
];

export function MediaPage() {
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async (): Promise<void> => {
    try {
      setItems(await api.media());
    } catch (cause: unknown) {
      showToast(cause instanceof Error ? cause.message : "读取失败", "error");
      setItems([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const uploadFiles = async (files: FileList | File[]): Promise<void> => {
    const list = Array.from(files);
    if (list.length === 0) return;

    setUploading(true);
    try {
      for (const file of list) {
        await api.upload(file);
      }
      const first = list[0];
      showToast(list.length > 1 || !first ? `已上传 ${list.length} 个文件` : `已上传 ${first.name}`);
      await load();
    } catch (cause: unknown) {
      showToast(cause instanceof Error ? cause.message : "上传失败", "error");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const copyUrl = async (item: MediaItem): Promise<void> => {
    const absolute = item.url.startsWith("http") ? item.url : `${window.location.origin}${item.url}`;
    try {
      await navigator.clipboard.writeText(absolute);
      showToast("链接已复制");
    } catch {
      showToast(`复制失败，手动复制：${absolute}`, "error");
    }
  };

  const remove = async (item: MediaItem): Promise<void> => {
    const confirmed = await confirmAction({
      title: `删除 ${item.filename}`,
      body: "存储里的对象会一起删掉，已引用这张图的地方会显示裂图。",
      confirmLabel: "删除文件",
      tone: "danger",
    });
    if (!confirmed) return;

    try {
      await api.deleteMedia(item.id);
      showToast("已删除");
      setItems((current) => (current ? current.filter((row) => row.id !== item.id) : current));
      setSelected((current) => (current?.id === item.id ? null : current));
    } catch (cause: unknown) {
      showToast(cause instanceof Error ? cause.message : "删除失败", "error");
    }
  };

  const rows = useMemo(() => {
    if (!items) return [];
    const keyword = query.trim().toLowerCase();
    return items.filter((item) => {
      const isImage = item.mime.startsWith("image/");
      if (kind === "image" && !isImage) return false;
      if (kind === "file" && isImage) return false;
      if (!keyword) return true;
      return item.filename.toLowerCase().includes(keyword) || item.key.toLowerCase().includes(keyword);
    });
  }, [items, kind, query]);

  return (
    <>
      <PageHeader
        title="媒体库"
        description="上传后复制链接，就能用在文章封面或页面配图。单文件不超过 10MB，不收 SVG。"
        actions={
          <Button
            variant="primary"
            size="sm"
            loading={uploading}
            onClick={() => inputRef.current?.click()}
            icon={<Icon name="upload" size={14} />}
          >
            上传文件
          </Button>
        }
      />

      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,image/avif,image/gif,application/pdf"
        className="hidden"
        onChange={(event) => {
          if (event.target.files) void uploadFiles(event.target.files);
        }}
      />

      <button
        type="button"
        className={`ad-upload w-full${dragging ? " is-drag" : ""}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (event.dataTransfer.files) void uploadFiles(event.dataTransfer.files);
        }}
      >
        <span className="ad-upload__icon" aria-hidden="true">
          <Icon name="upload" size={15} />
        </span>
        <span className="ad-upload__text text-start">
          <span className="ad-upload__title">{uploading ? "正在上传…" : "拖入文件，或点击选择"}</span>
          <span className="ad-upload__hint">PNG / JPEG / WebP / AVIF / GIF / PDF，单文件不超过 10MB，可多选</span>
        </span>
      </button>

      {items === null ? (
        <div className="ad-media-grid mt-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="ad-media">
              <div className="ad-media__frame">
                <Skeleton variant="card" />
              </div>
              <div className="ad-media__body">
                <Skeleton rows={2} />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <Empty
          icon={<Icon name="media" size={20} />}
          title="还没有上传过文件"
          hint="封面图、文章配图都放这里，复制链接后填进文章或设置。"
        />
      ) : (
        <>
          <div className="ad-toolbar ad-toolbar--plain">
            <div className="ad-search">
              <Icon name="search" size={14} />
              <Input
                placeholder="搜索文件名或路径"
                aria-label="搜索媒体"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>

            <div className="ad-toolbar__spacer" />
            <span className="ad-muted text-xs">
              {rows.length} / {items.length}
            </span>
          </div>

          <Tabs
            className="ad-list-tabs ad-media-tabs"
            label="按类型筛选媒体"
            value={kind}
            onChange={setKind}
            items={KIND_FILTER}
          />

          {rows.length === 0 ? (
            <Empty
              icon={<Icon name="media" size={20} />}
              title="没有匹配的文件"
              hint="换一个关键词或类型。"
            />
          ) : (
            <div className="ad-media-grid">
              {rows.map((item) => (
                <article key={item.id} className="ad-media">
                  <button
                    type="button"
                    className="ad-media__open"
                    aria-label={`查看 ${item.filename}`}
                    onClick={() => setSelected(item)}
                  >
                    <span className="ad-media__frame">
                      {item.mime.startsWith("image/") ? (
                        <img src={item.url} alt={item.alt || item.filename} loading="lazy" />
                      ) : (
                        <span className="ad-media__empty">
                          <Icon name="posts" size={22} />
                        </span>
                      )}
                    </span>
                    <span className="ad-media__body">
                      <span className="ad-media__name" title={item.key}>
                        {item.filename}
                      </span>
                      <span className="ad-media__meta">
                        {formatBytes(item.size)} · {formatDateTime(item.createdAt)}
                      </span>
                    </span>
                  </button>

                  <div className="ad-media__actions">
                    <IconButton label={`复制 ${item.filename} 的链接`} onClick={() => void copyUrl(item)}>
                      <Icon name="copy" size={13} />
                    </IconButton>
                    <IconButton label={`删除 ${item.filename}`} onClick={() => void remove(item)}>
                      <Icon name="trash" size={13} />
                    </IconButton>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      <Drawer
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.filename ?? "媒体文件"}
        description={selected?.key}
        footer={
          selected ? (
            <>
              <Button
                variant="ghost"
                icon={<Icon name="copy" size={14} />}
                onClick={() => void copyUrl(selected)}
              >
                复制链接
              </Button>
              <Button
                variant="danger"
                icon={<Icon name="trash" size={14} />}
                onClick={() => void remove(selected)}
              >
                删除文件
              </Button>
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="ad-media-detail">
            <div className="ad-media-detail__frame">
              {selected.mime.startsWith("image/") ? (
                <img src={selected.url} alt={selected.alt || selected.filename} />
              ) : (
                <span className="ad-media-detail__file">
                  <Icon name="posts" size={28} />
                  <span>文档文件</span>
                </span>
              )}
            </div>
            <dl className="ad-media-detail__meta">
              <div>
                <dt>路径</dt>
                <dd className="ad-mono">{selected.key}</dd>
              </div>
              <div>
                <dt>类型</dt>
                <dd className="ad-mono">{selected.mime}</dd>
              </div>
              <div>
                <dt>大小</dt>
                <dd>{formatBytes(selected.size)}</dd>
              </div>
              <div>
                <dt>上传</dt>
                <dd>{formatDateTime(selected.createdAt)}</dd>
              </div>
            </dl>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
