import { useCallback, useEffect, useState } from "react";
import { loadHeadlines } from "@/lib/newsSource";
import { safeJson } from "@/lib/api";

export interface HotItem {
  title: string;
  hot: number;
  link: string;
}

const CACHE_KEY = "nh.flash.cache.v2";
const TTL = 30 * 60 * 1000;

/** 微博热搜源（codelife，国内可达且 CORS 开放，2026-12 实测） */
const WEIBO_HOT_API = "https://api.codelife.cc/api/top/list?lang=cn&id=KqndgxeLl9";

function parseHot(v?: string): number {
  if (!v) return 0;
  const m = String(v).match(/([\d.]+)\s*([万亿]?)/);
  if (!m) return 0;
  const n = parseFloat(m[1]);
  if (Number.isNaN(n)) return 0;
  if (m[2] === "万") return Math.round(n * 10000);
  if (m[2] === "亿") return Math.round(n * 100000000);
  return Math.round(n);
}

interface CacheShape {
  at: number;
  date: string;
  flash: string[];
  hot: HotItem[];
}

function readCache(): CacheShape | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as CacheShape;
    return c && Array.isArray(c.flash) && c.flash.length ? c : null;
  } catch {
    return null;
  }
}

function writeCache(data: CacheShape) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    /* 隐私模式或配额满时忽略 */
  }
}

/**
 * 今日快讯 + 微博热搜
 *   快讯来自 RSS 桥接（见 newsSource）；热搜源当前无稳定 CORS 接口，保持空态走编辑精选
 *   缓存写入 localStorage，接口失败时仍能展示真实新闻，不再退回开发技巧
 */
export function useFlashNews() {
  const [flash, setFlash] = useState<string[]>([]);
  const [hot, setHot] = useState<HotItem[]>([]);
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(false);

  const load = useCallback(async (force = false) => {
    const cached = readCache();
    if (!force && cached) {
      setFlash(cached.flash);
      setHot(cached.hot);
      setDate(cached.date);
      if (Date.now() - cached.at < TTL) return;
    }

    setLoading(true);
    setErr(false);
    try {
      const data = await loadHeadlines();
      let hotItems: HotItem[] = [];
      try {
        const hj = await safeJson<{ code?: number; data?: { title?: string; link?: string; hotValue?: string }[] }>(
          WEIBO_HOT_API,
          { timeoutMs: 4000 },
        );
        if (hj && hj.code === 200 && Array.isArray(hj.data)) {
          hotItems = hj.data
            .filter((d) => typeof d.title === "string")
            .slice(0, 12)
            .map((d) => ({
              title: d.title as string,
              hot: parseHot(d.hotValue),
              link: (d.link as string) || "",
            }));
        }
      } catch {
        /* 热搜失败不影响快讯 */
      }
      if (data) {
        setFlash(data.flash);
        setHot(hotItems);
        setDate(data.date);
        writeCache({ at: Date.now(), flash: data.flash, hot: hotItems, date: data.date });
      } else if (hotItems.length > 0) {
        setHot(hotItems);
        writeCache({ at: Date.now(), flash: cached?.flash ?? [], hot: hotItems, date: cached?.date ?? "" });
      } else if (!cached) {
        setErr(true);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { flash, hot, date, loading, err, load };
}
