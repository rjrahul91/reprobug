import React, { useEffect, useRef, useState } from "react";
import {
  Maximize2,
  Minimize2,
  Monitor,
  MousePointer2,
  Pause,
  Play,
  RotateCcw,
  Smartphone,
} from "lucide-react";
import { SAMPLE_REPLAY_FRAMES } from "../data/seed";

const DURATION = 18;
const SPEEDS = [0.5, 1, 2, 4] as const;

const MARKERS = [
  { sec: 0, label: "Navigation", color: "bg-slate-400" },
  { sec: 4, label: "Click", color: "bg-violet-400" },
  { sec: 8, label: "Network Error", color: "bg-red-500" },
  { sec: 12, label: "Widget Opened", color: "bg-amber-400" },
  { sec: 18, label: "Bug Submitted", color: "bg-emerald-400" },
];

export function ReplayView({ isSample = true }: { isSample?: boolean }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(4);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [mode, setMode] = useState<"desktop" | "mobile">("desktop");
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setTime((prev) => {
        const next = prev + 0.2 * speed;
        if (next >= DURATION) {
          setPlaying(false);
          return DURATION;
        }
        return next;
      });
    }, 200);
    return () => window.clearInterval(id);
  }, [playing, speed]);

  const currentFrame = [...SAMPLE_REPLAY_FRAMES]
    .reverse()
    .find((f) => time >= f.sec) ?? SAMPLE_REPLAY_FRAMES[0];

  const fmt = (s: number) => `00:${String(Math.floor(s)).padStart(2, "0")}`;

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen?.();
      setFullscreen(true);
    } else {
      await document.exitFullscreen?.();
      setFullscreen(false);
    }
  };

  return (
    <div ref={containerRef} className="rb-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 bg-[var(--bg-2)] text-xs">
        <div className="flex items-center gap-2 font-semibold">
          <span>Session Replay</span>
          <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-300">
            {isSample ? "Sample Recording" : "Consented Session"}
          </span>
        </div>
        <div className="flex items-center gap-1 rounded-lg border p-0.5">
          <button
            type="button"
            onClick={() => setMode("desktop")}
            aria-label="Desktop replay viewport"
            className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] ${
              mode === "desktop" ? "bg-violet-500/20 text-violet-300 font-semibold" : "text-[var(--muted)]"
            }`}
          >
            <Monitor className="h-3.5 w-3.5" /> Desktop
          </button>
          <button
            type="button"
            onClick={() => setMode("mobile")}
            aria-label="Mobile replay viewport"
            className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] ${
              mode === "mobile" ? "bg-violet-500/20 text-violet-300 font-semibold" : "text-[var(--muted)]"
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" /> Mobile
          </button>
        </div>
      </div>

      {/* Sandboxed visual stage */}
      <div className="bg-[#0b1120] p-4 sm:p-6 flex justify-center">
        <div
          className={`relative w-full overflow-hidden rounded-xl border border-slate-700 bg-slate-900 p-5 transition-all ${
            mode === "mobile" ? "max-w-[300px]" : "max-w-2xl"
          } min-h-[260px]`}
          aria-live="polite"
        >
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 border-b border-slate-800 pb-2 mb-4">
            <span>sandbox=&quot;allow-same-origin&quot;</span>
            <span>{mode === "mobile" ? "390×844" : "1440×900"}</span>
          </div>

          <div className="space-y-3">
            <div className="text-sm sm:text-base font-semibold text-slate-100">
              {currentFrame.headline}
            </div>
            <p className="text-xs text-slate-400">{currentFrame.subtext}</p>

            <div className="rounded-lg border border-slate-700/80 bg-slate-950/60 p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-300">
                <div className="font-semibold">Pro Developer Hoodie</div>
                <div className="text-slate-400">$49.00 • •••••••• (masked)</div>
              </div>
              <span
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  currentFrame.activeButton === "checkout"
                    ? "bg-red-500 text-white ring-2 ring-red-400"
                    : "bg-violet-600 text-white"
                }`}
              >
                Checkout
              </span>
            </div>

            {currentFrame.statusBanner && (
              <div
                className={`rounded-lg border px-3 py-2 text-xs font-mono ${
                  currentFrame.statusKind === "error"
                    ? "border-red-500/40 bg-red-500/15 text-red-300"
                    : currentFrame.statusKind === "success"
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border-violet-500/40 bg-violet-500/15 text-violet-300"
                }`}
              >
                {currentFrame.statusBanner}
              </div>
            )}
          </div>

          {/* Animated cursor */}
          <div
            className="pointer-events-none absolute transition-all duration-500 text-violet-300 drop-shadow"
            style={{ left: `${currentFrame.cursorX}%`, top: `${currentFrame.cursorY}%` }}
            aria-hidden="true"
          >
            <MousePointer2 className="h-5 w-5 fill-violet-500 text-white" />
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="border-t px-4 py-3 bg-[var(--bg-2)] space-y-3">
        <div className="relative pt-2">
          <input
            type="range"
            min={0}
            max={DURATION}
            step={0.2}
            value={time}
            onChange={(e) => setTime(Number(e.target.value))}
            aria-label="Replay timeline scrubber"
            className="w-full accent-violet-500 cursor-pointer"
          />
          {MARKERS.map((m) => (
            <button
              key={m.label}
              type="button"
              onClick={() => setTime(m.sec)}
              style={{ left: `${(m.sec / DURATION) * 100}%` }}
              title={`${m.label} (${fmt(m.sec)})`}
              aria-label={`Jump to ${m.label}`}
              className={`absolute top-0 h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-[#0b1120] ${m.color}`}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (time >= DURATION) setTime(0);
                setPlaying((p) => !p);
              }}
              aria-label={playing ? "Pause replay" : "Play replay"}
              className="rb-btn-primary inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px]"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setTime(0);
              }}
              aria-label="Restart replay"
              className="rb-btn-secondary p-2 min-h-[40px] min-w-[40px] inline-flex items-center justify-center"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono text-[var(--muted)]">
              {fmt(time)} / {fmt(DURATION)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-md border overflow-hidden">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`px-2 py-1.5 font-mono text-[11px] min-w-[34px] ${
                    speed === s ? "bg-violet-500/25 text-violet-300 font-semibold" : "text-[var(--muted)]"
                  }`}
                >
                  {s}×
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              className="rb-btn-secondary p-2 min-h-[40px] min-w-[40px] inline-flex items-center justify-center"
            >
              {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[var(--muted)]">
          {MARKERS.map((m) => (
            <button
              key={m.label}
              type="button"
              onClick={() => setTime(m.sec)}
              className="inline-flex items-center gap-1.5 hover:text-[var(--text)]"
            >
              <span className={`h-2 w-2 rounded-full ${m.color}`} aria-hidden="true" />
              {m.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
