import { useEffect, useState } from "react";
import { confirmAction } from "./confirm";
import { Icon } from "./icons";
import { Button, Input, Modal, Pill } from "./ui";
import { api, type ApiCategory } from "../lib/api";
import { slugify } from "../lib/import-document";
import { notifyCategoriesChanged } from "../lib/use-categories";
import { showToast } from "../lib/toast";

const KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** 分类主数据维护：新建、改名（显示名 / key）、删除；有文章的分类不能删 */
export function CategoryManager({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [items, setItems] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [newLabel, setNewLabel] = useState("");
  const [creating, setCreating] = useState(false);

  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editKey, setEditKey] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError("");
    void api
      .categories()
      .then(setItems)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "分类加载失败"))
      .finally(() => setLoading(false));
  }, [open]);

  const startEdit = (item: ApiCategory): void => {
    setEditingKey(item.key);
    setEditLabel(item.label);
    setEditKey(item.key);
    setNewLabel("");
    setError("");
  };

  const create = async (): Promise<void> => {
    const label = newLabel.trim();
    const key = slugify(label);
    if (!label) return setError("分类名称不能为空");
    if (!key || !KEY_PATTERN.test(key)) return setError("这个名称生成不了 key，换一个中文名");

    setError("");
    setCreating(true);
    try {
      const created = await api.createCategory({ key, label });
      setItems((current) => [...current, created]);
      setNewLabel("");
      notifyCategoriesChanged();
      showToast(`已添加分类「${created.label}」`);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "添加分类失败");
    } finally {
      setCreating(false);
    }
  };

  const saveEdit = async (item: ApiCategory): Promise<void> => {
    const label = editLabel.trim();
    const key = editKey.trim().toLowerCase();
    if (!label) return setError("分类名称不能为空");
    if (!KEY_PATTERN.test(key) || key.length > 40) return setError("key 只能使用 a-z、0-9 和连字符，≤40");
    if (key !== item.key && items.some((other) => other.key === key)) {
      return setError(`key「${key}」已被其他分类占用`);
    }

    setError("");
    setSaving(true);
    try {
      const result = await api.updateCategory(item.key, {
        label,
        ...(key !== item.key ? { key } : {}),
      });
      const next = result.category;
      setItems((current) =>
        current.map((other) =>
          other.key === item.key
            ? { ...other, key: next.key, label: next.label, sortOrder: next.sortOrder }
            : other,
        ),
      );
      setEditingKey(null);
      notifyCategoriesChanged();
      showToast(
        key !== item.key
          ? `「${next.label}」已换到 key ${next.key}，${item.postCount} 篇文章同步迁移`
          : `已改名为「${next.label}」`,
      );
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "保存失败");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: ApiCategory): Promise<void> => {
    if (item.postCount > 0) {
      return setError(`「${item.label}」下还有 ${item.postCount} 篇文章，先去文章预览页换分类再删`);
    }
    const confirmed = await confirmAction({
      title: `删除分类「${item.label}」`,
      body: "分类会从下拉与公开页移除；它名下没有文章。",
      confirmLabel: "删除分类",
      tone: "danger",
    });
    if (!confirmed) return;

    setError("");
    setDeleting(item.key);
    try {
      await api.deleteCategory(item.key);
      setItems((current) => current.filter((other) => other.key !== item.key));
      if (editingKey === item.key) setEditingKey(null);
      notifyCategoriesChanged();
      showToast(`已删除分类「${item.label}」`);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "删除失败");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="分类管理"
      description="分类存 D1：显示名给公开页，key 进 URL。改 key 会把该分类下所有文章一起迁走。"
      size="lg"
      footer={<Button variant="ghost" onClick={onClose}>关闭</Button>}
    >
      <div className="ad-stack">
        <div className="flex items-center gap-2">
          <Input
            className="min-w-0 flex-1"
            value={newLabel}
            placeholder="新建分类，如 设计随笔"
            aria-label="新分类名称"
            onChange={(event) => setNewLabel(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              void create();
            }}
          />
          <Button variant="primary" loading={creating} onClick={() => void create()}>
            新建
          </Button>
        </div>

        {error ? <p className="ad-field__error" role="alert">{error}</p> : null}

        {loading ? (
          <p className="ad-text-body text-[color:var(--mk-text-3)]">正在读取分类…</p>
        ) : (
          <div className="divide-y divide-[color:var(--mk-line)]">
            {items.map((item) => (
              <div key={item.key} className="py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{item.label}</span>
                  <span className="ad-mono text-xs text-[color:var(--mk-text-3)]">{item.key}</span>
                  <Pill tone="muted">{item.postCount} 篇</Pill>
                  <div className="ml-auto flex items-center gap-1.5">
                    <Button size="sm" variant="ghost" disabled={saving} onClick={() => startEdit(item)}>
                      <Icon name="edit" size={13} />
                      改名
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      loading={deleting === item.key}
                      onClick={() => void remove(item)}
                    >
                      删除
                    </Button>
                  </div>
                </div>

                {editingKey === item.key ? (
                  <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                    <Input
                      value={editLabel}
                      aria-label="分类显示名"
                      placeholder="显示名称"
                      onChange={(event) => setEditLabel(event.target.value)}
                    />
                    <Input
                      className="ad-mono"
                      value={editKey}
                      aria-label="分类 key"
                      placeholder="category key"
                      onChange={(event) => setEditKey(event.target.value)}
                    />
                    <div className="flex gap-2">
                      <Button size="sm" variant="primary" loading={saving} onClick={() => void saveEdit(item)}>
                        保存
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditingKey(null)}>
                        取消
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            ))}
            {items.length === 0 ? (
              <p className="ad-text-body py-3 text-[color:var(--mk-text-3)]">还没有分类，先新建一个。</p>
            ) : null}
          </div>
        )}
      </div>
    </Modal>
  );
}
