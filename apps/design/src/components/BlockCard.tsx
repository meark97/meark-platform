import { useEffect, useState } from "react";
import type { Block } from "../types";
import { CATEGORY_LABELS, SCENE_LABELS, labelOf } from "../lib/constants";
import { previewSrc } from "../lib/previews";

interface BlockCardProps {
  block: Block;
  selected: boolean;
  onOpen: () => void;
  onToggle: () => void;
}

export function BlockCard({ block, selected, onOpen, onToggle }: BlockCardProps) {
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!stage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -6% 0px" },
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, [stage]);

  const category = block.meta.category ?? "";
  const scenes = (block.meta.scenes ?? []).slice(0, 2);
  const params = block.meta.params?.length ?? 0;
  const aka = (block.meta.aka ?? []).slice(0, 2).join(" / ");

  return (
    <article className={`bl-tile${revealed ? " bl-in" : ""}`} data-selected={selected ? "true" : undefined}>
      <div ref={setStage} className="bl-tile__stage">
        {!loaded && <span className="bl-tile__skeleton" aria-hidden="true" />}
        <img
          src={previewSrc(block.slug)}
          width="712"
          height="446"
          alt={`${block.name} 的界面预览`}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          className={`bl-tile__image${loaded ? " bl-tile__image--loaded" : ""}`}
        />
        <button type="button" className="bl-tile__open" onClick={onOpen} aria-label={`打开「${block.name}」`} />
        <button
          type="button"
          className="bl-tile__select"
          aria-pressed={selected}
          aria-label={selected ? `从组合中移除「${block.name}」` : `把「${block.name}」加入组合`}
          title={selected ? "从组合中移除" : "加入组合"}
          onClick={onToggle}
        >
          {selected ? "已加入" : "加入"}
        </button>
      </div>

      <div className="bl-tile__body">
        <h3 className="bl-tile__title">
          <button type="button" onClick={onOpen}>
            {block.name}
          </button>
        </h3>
        <p className="bl-tile__meta">
          <span>{labelOf(CATEGORY_LABELS, category)}</span>
          <span>{scenes.length > 0 ? scenes.map((scene) => labelOf(SCENE_LABELS, scene)).join(" / ") : "通用"}</span>
          <span>{params} 个参数</span>
        </p>
        {aka && <p className="bl-tile__aka">{aka}</p>}
      </div>
    </article>
  );
}
