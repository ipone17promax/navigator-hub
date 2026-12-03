import { useCallback, useEffect, useState } from "react";
import { loadHeadlines } from "@/lib/newsSource";
import { logger } from "@/lib/logger";

const CACHE_KEY = "nh.daily.v1";

export interface DailyBrief {
  date: string;
  news: string[];
}

interface DailyCache {
  at: number;
  data: DailyBrief;
}

function readCache(): DailyBrief | null {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || "null") as DailyCache | null;
    // 过期也先返回，失败时至少还能展示上次简报
    if (c && Array.isArray(c.data?.news) && c.data.news.length > 0) {
      return c.data;
    }
  } catch {
    /* ignore */
  }
  return null;
}

export type DailyStatus = "loading" | "ok" | "error";

/**
 * 每日简报（RSS 桥接，见 newsSource）
 * 作为热榜不可达时的内容兜底，保证国内网络下卡片仍有真实内容
 */
export function useDaily() {
  const [data, setData] = useState<DailyBrief | null>(readCache);
  const [status, setStatus] = useState<DailyStatus>(data ? "ok" : "loading");

  const load = useCallback(
    async (force = false) => {
      if (!force && data) {
        setStatus("ok");
        return;
      }
      setStatus("loading");
      const res = await loadHeadlines();
      if (res && res.flash.length > 0) {
        const next: DailyBrief = { date: res.date, news: res.flash.slice(0, 12) };
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data: next } satisfies DailyCache));
        } catch {
          /* ignore */
        }
        setData(next);
        setStatus("ok");
      } else if (!data) {
        setStatus("error");
        logger.warn("useDaily", "每日简报不可用");
      }
      // 有旧数据时保持 ok，避免内容卡片突然消失
    },
    [data],
  );

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { data, status, reload: () => load(true) };
}