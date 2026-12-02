import * as Icons from "@/lib/iconRegistry";
import { useI18n } from "@/i18n";
import { useNews } from "@/hooks/useNews";
import type { CSSProperties } from "react";

/**
 * 新闻速递（纯展示，数据来自 @/hooks/useNews）
 * 自动滚动用纯 CSS 动画（.nh-news-track）实现：在合成线程跑，主线程零负担
 */
export default function NewsStream() {
  const { t } = useI18n();
  const { items, loading, paused, setPaused, load } = useNews(true);

  // 列表渲染两份：滚过一半时无缝接回开头，不再出现「到底瞬间跳回顶部」
  const loop = items.length >= 4;
  const list = loop ? [...items, ...items] : items;
  const firstLoad = loading && items.length === 0;
  // 滚动一轮时长随条目数自适应（条目越多越慢，阅读更从容）
  const duration = `${Math.max(20, Math.round(list.length * 2))}s`;

  return (
    <div className="rounded-2xl border border-stroke bg-bg-elevate/50 p-4 backdrop-blur-sm shadow-glow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icons.Newspaper size={16} className="text-rose-400" />
          <span className="text-[13px] font-semibold text-ink/80">{t.news.title}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setPaused(!paused)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-white/5 hover:text-ink"
            title={paused ? t.common.play : t.common.pause}
            aria-label={paused ? t.common.play : t.common.pause}
          >
            {paused ? <Icons.Play size={14} /> : <Icons.Pause size={14} />}
          </button>
          <button
            onClick={() => void load()}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-white/5 hover:text-ink"
            title={t.common.refresh}
            aria-label={t.common.refresh}
          >
            <Icons.RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* 外层：固定视口的裁剪窗口；内层用 CSS 动画做 transform 平移（合成线程，不占主线程） */}
      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
        aria-live="off"
        className="scrollbar-none relative mt-3 max-h-56 min-h-[12rem] overflow-hidden pr-1"
      >
        <div
          className={`flex flex-col gap-2 will-change-transform${loop ? " nh-news-track" : ""}${paused ? " is-paused" : ""}`}
          style={{ "--nh-news-duration": duration } as CSSProperties}
        >
          {firstLoad && (
            <div className="flex flex-col gap-3 py-1">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-start gap-2 rounded-xl p-2">
                  <div className="h-4 w-8 rounded-lg bg-white/5 animate-pulse" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="w-full h-2.5 rounded-md bg-white/5 animate-pulse" />
                    <div className="w-2/3 h-2 rounded-md bg-white/5 animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 刷新时保留旧列表，只让刷新图标转圈，避免卡片内容闪跳 */}
          {list.map((n, i) => {
            const dup = loop && i >= items.length;
            return (
              <a
                key={`${dup ? "b" : "a"}-${i}`}
                href={n.url}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={dup ? -1 : undefined}
                aria-hidden={dup || undefined}
                className="group flex cursor-pointer items-start gap-2 rounded-xl p-2 transition-colors hover:bg-white/5"
              >
                <span className="mt-0.5 inline-flex shrink-0 items-center justify-center rounded-md bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-rose-400">
                  {n.category}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[12px] text-ink/80 transition-colors group-hover:text-ink">
                    {n.title}
                  </p>
                  <p className="mt-0.5 text-[10px] text-ink-muted">
                    {n.source} · {n.updatedAt}
                  </p>
                </div>
                <Icons.ExternalLink size={11} className="mt-1 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 text-ink-muted" />
              </a>
            );
          })}

          {!loading && items.length === 0 ? (
            <div className="flex h-32 items-center justify-center text-[11px] text-ink-muted">
              暂无新闻
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}