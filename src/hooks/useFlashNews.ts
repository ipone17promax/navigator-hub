import { useCallback, useEffect, useState } from "react";
import { loadHeadlines } from "@/lib/newsSource";

export interface HotItem {
  title: string;
  hot: number;
  link: string;
}

const CACHE_KEY = "nh.flash.cache.v2";
const TTL = 30 * 60 * 1000;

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
      if (data) {
        setFlash(data.flash);
        setHot([]);
        setDate(data.date);
        writeCache({ at: Date.now(), flash: data.flash, hot: [], date: data.date });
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
