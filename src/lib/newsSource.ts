import { safeJson } from "./api";

/**
 * 新闻标题来源（RSS 桥接）
 *
 * 背景：60s 公共实例按官方说明仅用于开发调试，每日请求配额有限，
 * 正式站点直接请求会 429 且响应不带 CORS 头，控制台报错。
 * 这里改用 rss2json 桥接中文 RSS，CORS 稳定，并在模块内做单飞 + 短期缓存，
 * 避免页面里多个卡片重复请求同一份数据。
 */

export interface HeadlineData {
  flash: string[];
  /** YYYY-MM-DD，取最新一条的发布时间；取不到则留空 */
  date: string;
}

interface RssItem {
  title?: string;
  pubDate?: string;
}

const FEEDS = [
  "https://feeds.bbci.co.uk/zhongwen/simp/rss.xml",
  "https://36kr.com/feed",
  "https://sspai.com/feed",
];

const TTL = 10 * 60 * 1000;

let cached: { at: number; data: HeadlineData } | null = null;
let inflight: Promise<HeadlineData | null> | null = null;

function toDate(pubDate?: string): string {
  if (!pubDate) return "";
  const d = new Date(pubDate);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

async function fetchFeed(url: string): Promise<HeadlineData | null> {
  const bridge = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(url)}&count=12`;
  const j = await safeJson<{ items?: RssItem[] }>(bridge, { timeoutMs: 9000 });
  const items = Array.isArray(j?.items) ? j.items : [];
  const flash = items
    .map((x) => String(x?.title || "").trim())
    .filter(Boolean)
    .slice(0, 12);
  if (!flash.length) return null;
  return { flash, date: toDate(items[0]?.pubDate) };
}

export function loadHeadlines(): Promise<HeadlineData | null> {
  if (cached && Date.now() - cached.at < TTL) return Promise.resolve(cached.data);
  if (!inflight) {
    inflight = (async () => {
      for (const feed of FEEDS) {
        try {
          const data = await fetchFeed(feed);
          if (data) {
            cached = { at: Date.now(), data };
            return data;
          }
        } catch {
          /* 换下一条源 */
        }
      }
      return null;
    })().finally(() => {
      inflight = null;
    });
  }
  return inflight;
}
