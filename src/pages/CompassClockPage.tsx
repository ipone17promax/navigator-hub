import { useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

const CN_NUMS = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"];
const WEEK_CN = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];

const COLOR_SEC = "#3b82f6"; // 秒 - 蓝
const COLOR_MIN = "#22c55e"; // 分 - 绿
const COLOR_HOUR = "#ef4444"; // 时 - 红
const COLOR_DATE = "#11CCFF";
const FONT_FAMILY = '"Courier New", Courier, monospace';

export default function CompassClockPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [currentTime, setCurrentTime] = useState("--:--:--");
  const [currentDate, setCurrentDate] = useState("");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString("zh-CN", { hour12: false }));
      setCurrentDate(
        `${WEEK_CN[now.getDay()]} ${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`
      );

      const W = canvas.width;
      const H = canvas.height;
      const cx = W / 2;
      const cy = H / 2;

      const R_SEC = 200;
      const R_MIN = 136;
      const R_HOUR = 64;

      ctx.clearRect(0, 0, W, H);

      // 黑色底盘
      ctx.beginPath();
      ctx.arc(cx, cy, R_SEC + 22, 0, Math.PI * 2);
      ctx.fillStyle = "#000";
      ctx.fill();

      // 槽位坐标（φ：从 12 点顺时针的角度）
      const at = (k: number, n: number, r: number): [number, number] => {
        const a = ((k * 360) / n) * Math.PI / 180;
        return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
      };

      // 三层圆环
      (
        [
          [R_SEC, COLOR_SEC],
          [R_MIN, COLOR_MIN],
          [R_HOUR, COLOR_HOUR],
        ] as [number, string][]
      ).forEach(([r, c]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = c;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      });

      // 环内数字
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.font = `8px ${FONT_FAMILY}`;
      ctx.fillStyle = COLOR_SEC;
      for (let k = 0; k < 60; k++) {
        const [x, y] = at(k, 60, R_SEC - 12);
        ctx.fillText(String(k), x, y);
      }

      ctx.fillStyle = COLOR_MIN;
      for (let k = 0; k < 60; k++) {
        const [x, y] = at(k, 60, R_MIN - 12);
        ctx.fillText(String(k), x, y);
      }

      ctx.font = `11px ${FONT_FAMILY}`;
      ctx.fillStyle = COLOR_HOUR;
      for (let k = 0; k < 12; k++) {
        const [x, y] = at(k, 12, R_HOUR - 13);
        ctx.fillText(CN_NUMS[k], x, y);
      }

      // 环标签（秒/分/时 在右侧）
      ctx.textAlign = "left";
      ctx.font = `12px ${FONT_FAMILY}`;
      ctx.fillStyle = COLOR_SEC;
      ctx.fillText("秒", cx + R_SEC + 8, cy);
      ctx.fillStyle = COLOR_MIN;
      ctx.fillText("分", cx + R_MIN + 8, cy);
      ctx.fillStyle = COLOR_HOUR;
      ctx.fillText("时", cx + R_HOUR + 8, cy);
      ctx.textAlign = "center";

      // 连续时间值
      const secF = now.getSeconds() + now.getMilliseconds() / 1000;
      const minF = now.getMinutes() + secF / 60;
      const hourF = (now.getHours() % 12) + minF / 60;

      // 高亮小方块
      const highlight = (value: number, n: number, r: number, color: string) => {
        const [x, y] = at(value, n, r);
        ctx.fillStyle = color;
        ctx.fillRect(x - 3, y - 3, 6, 6);
      };
      highlight(now.getSeconds(), 60, R_SEC, COLOR_SEC);
      highlight(now.getMinutes(), 60, R_MIN, COLOR_MIN);
      highlight(now.getHours() % 12, 12, R_HOUR, COLOR_HOUR);

      // 指针（含针尾）
      const hand = (angleDeg: number, length: number, width: number, color: string, tail: number) => {
        const a = angleDeg * Math.PI / 180;
        const tx = cx + length * Math.sin(a);
        const ty = cy - length * Math.cos(a);
        const bx = cx - tail * Math.sin(a);
        const by = cy + tail * Math.cos(a);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      };
      hand(hourF * 30, R_HOUR - 4, 5, COLOR_HOUR, 10); // 时：到内环
      hand(minF * 6, R_MIN - 4, 3, COLOR_MIN, 12); // 分：到中环
      hand(secF * 6, R_SEC - 4, 2, COLOR_SEC, 14); // 秒：到外环

      // 中心白点
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();

      // 星期 + 日期（中心下方）
      ctx.fillStyle = COLOR_DATE;
      ctx.font = `11px ${FONT_FAMILY}`;
      ctx.fillText(WEEK_CN[now.getDay()], cx, cy + 40);
      ctx.font = `14px ${FONT_FAMILY}`;
      ctx.fillText(`${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`, cx, cy + 66);
    };

    draw();
    const interval = setInterval(draw, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="cyber-bg min-h-screen">
      <div className="container mx-auto max-w-3xl px-4 py-6">
        {/* 顶栏 */}
        <header className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-white/5 px-4 py-2 text-sm text-ink-muted transition-all hover:bg-white/10 hover:text-ink"
          >
            <ArrowLeft size={16} /> 返回导航中心
          </Link>
          <div className="text-xs text-ink-muted">罗盘时钟 v2.0</div>
        </header>

        {/* 标题 */}
        <div className="mb-6 text-center">
          <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">罗盘时钟</h1>
          <p className="mt-2 text-sm text-ink-muted">三层同心环 · 秒 / 分 / 时</p>
        </div>

        {/* 时钟画布 */}
        <div className="glass-card p-6">
          <div className="flex justify-center">
            <canvas ref={canvasRef} width={520} height={520} className="max-w-full" />
          </div>

          {/* 时间日期显示 */}
          <div className="mt-6 text-center">
            <div
              className="font-mono text-3xl font-bold text-brand"
              style={{ textShadow: "0 0 20px rgba(59, 130, 246, 0.5)" }}
            >
              {currentTime}
            </div>
            <div className="mt-2 text-sm text-ink-muted">{currentDate}</div>
          </div>

          {/* 图例 */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-xs">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-[#ef4444] shadow-[0_0_10px_#ef4444]" />
              <span className="text-ink-muted">时针（内环）</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-[#22c55e] shadow-[0_0_10px_#22c55e]" />
              <span className="text-ink-muted">分针（中环）</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-[#3b82f6] shadow-[0_0_10px_#3b82f6]" />
              <span className="text-ink-muted">秒针（外环）</span>
            </div>
          </div>
        </div>

        {/* 说明 */}
        <div className="mt-6 rounded-xl border border-stroke bg-white/5 p-5 text-sm text-ink-muted">
          <h4 className="mb-2 font-display font-semibold text-ink">设计说明</h4>
          <ul className="list-inside list-disc space-y-1">
            <li>外环：0–59 秒刻度（蓝色），高亮方块指示当前秒</li>
            <li>中环：0–59 分刻度（绿色），高亮方块指示当前分</li>
            <li>内环：中文数字一~十二（红色），高亮方块指示当前时</li>
            <li>三根指针分别指向时/分/秒，中心下方显示星期与日期</li>
          </ul>
        </div>
      </div>
    </div>
  );
}