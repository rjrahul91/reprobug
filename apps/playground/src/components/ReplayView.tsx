import React, { useEffect, useRef, useState } from "react";
import {
  Maximize2,
  Minimize2,
  Monitor,
  MousePointer2,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Smartphone,
} from "lucide-react";
import { SAMPLE_REPLAY_FRAMES } from "../data/seed";

const DURATION = 18;
const SPEEDS = [0.5, 1, 2, 4] as const;

const MARKERS = [
  { sec: 0, label: "Load", color: "#a1a1aa" },
  { sec: 4, label: "Click", color: "#a78bfa" },
  { sec: 8, label: "HTTP 500", color: "#fb7185" },
  { sec: 12, label: "Widget", color: "#fbbf24" },
  { sec: 18, label: "Submitted", color: "#34d399" },
];

export function ReplayView({ isSample = true }: { isSample?: boolean }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(8);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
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

  const frame =
    [...SAMPLE_REPLAY_FRAMES].reverse().find((f) => time >= f.sec) ?? SAMPLE_REPLAY_FRAMES[0];

  const fmt = (s: number) => `00:${String(Math.floor(s)).padStart(2, "0")}`;

  const toggleFs = async () => {
    if (!rootRef.current) return;
    if (!document.fullscreenElement) {
      await rootRef.current.requestFullscreen?.();
      setFullscreen(true);
    } else {
      await document.exitFullscreen?.();
      setFullscreen(false);
    }
  };

  return (
    <div ref={rootRef} className="rounded-lg border bg-[var(--surface)] overflow-hidden">
      {/* Compact Browser Chrome Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-[var(--sidebar)] px-3 py-2 text-[11px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex gap-1" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-zinc-600" />
            <span className="h-2 w-2 rounded-full bg-zinc-600" />
            <span className="h-2 w-2 rounded-full bg-zinc-600" />
          </span>
          <span className="rounded border bg-[var(--bg)] px-2 py-0.5 font-mono text-[var(--text-2)] truncate">
            reprobug.dev/store/checkout
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-[var(--text-2)]">
            <Shield className="h-3 w-3 text-emerald-400" />
            {isSample ? "Sample" : "Consented"}
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-md border bg-[var(--bg)] p-0.5">
          <button
            type="button"
            onClick={() => setViewport("desktop")}
            aria-label="Desktop viewport"
            className={`px-2 py-1 rounded text-[11px] inline-flex items-center gap-1 transition-colors ${
              viewport === "desktop" ? "bg-[var(--elevated)] text-[var(--text)]" : "text-[var(--text-2)]"
            }`}
          >
            <Monitor className="h-3 w-3" /> Desktop
          </button>
          <button
            type="button"
            onClick={() => setViewport("mobile")}
            aria-label="Mobile viewport"
            className={`px-2 py-1 rounded text-[11px] inline-flex items-center gap-1 transition-colors ${
              viewport === "mobile" ? "bg-[var(--elevated)] text-[var(--text)]" : "text-[var(--text-2)]"
            }`}
          >
            <Smartphone className="h-3 w-3" /> Mobile
          </button>
        </div>
      </div>

      {/* Viewport Stage */}
      <div className="bg-[var(--bg)] p-4 flex justify-center">
        <div
          className={`relative w-full overflow-hidden rounded-lg border bg-[var(--surface)] transition-all duration-200 ${
            viewport === "mobile" ? "max-w-[300px]" : "max-w-2xl"
          } h-[210px] flex flex-col justify-between p-4`}
          aria-live="polite"
        >
          <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-2)]">
            <span>sandbox=&quot;allow-same-origin&quot;</span>
            <span>{viewport === "mobile" ? "390×844" : "1440×900"}</span>
          </div>

          <div className="space-y-2.5">
            <div className="text-sm font-semibold tracking-tight">{frame.headline}</div>
            <div className="rounded-md border bg-[var(--elevated)] px-3 py-2 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2.5">
                <img
                  src={`${import.meta.env.BASE_URL}hoodie.jpg`}
                  alt="Pro Hoodie thumbnail"
                  className="h-9 w-9 rounded border object-cover bg-[#1A1A20] shrink-0"
                />
                <div>
                  <div className="font-medium">Pro Hoodie</div>
                  <div className="text-[11px] text-[var(--text-2)] font-mono">$49.00 · ••••••</div>
                </div>
              </div>
              <span
                className={`rounded px-2.5 py-1 text-[11px] font-medium ${
                  frame.activeButton === "checkout"
                    ? "bg-rose-500/20 text-rose-400 border border-rose-500/40"
                    : "bg-violet-500/20 text-violet-300 border border-violet-500/30"
                }`}
              >
                Checkout
              </span>
            </div>
            {frame.statusBanner && (
              <div
                className={`rounded-md border px-2.5 py-1.5 text-[11px] font-mono ${
                  frame.statusKind === "error"
                    ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
                    : frame.statusKind === "success"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : "border-[var(--border)] bg-[var(--elevated)] text-[var(--text-2)]"
                }`}
              >
                {frame.statusBanner}
              </div>
            )}
          </div>

          <div
            className="pointer-events-none absolute transition-all duration-500 ease-out"
            style={{ left: `${frame.cursorX}%`, top: `${frame.cursorY}%` }}
            aria-hidden="true"
          >
            <MousePointer2 className="h-4 w-4 fill-violet-400 text-zinc-950 drop-shadow" />
          </div>
        </div>
      </div>

      {/* Video-Editor Timeline Bar */}
      <div className="border-t bg-[var(--sidebar)] px-3 py-2.5 space-y-2">
        <div className="relative flex items-center h-5">
          <div className="w-full h-1 rounded-full bg-[var(--border)] overflow-hidden">
            <div
              className="h-full bg-violet-400 transition-all duration-150"
              style={{ width: `${(time / DURATION) * 100}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={DURATION}
            step={0.2}
            value={time}
            onChange={(e) => setTime(Number(e.target.value))}
            aria-label="Seek replay timeline"
            className="absolute inset-0 w-full opacity-0 cursor-pointer"
          />
          {MARKERS.map((m) => (
            <button
              key={m.label}
              type="button"
              onClick={() => setTime(m.sec)}
              style={{ left: `${(m.sec / DURATION) * 100}%`, backgroundColor: m.color }}
              title={`${m.label} (${fmt(m.sec)})`}
              aria-label={`Jump to ${m.label}`}
              className="absolute h-2.5 w-2.5 -translate-x-1/2 rounded-full ring-2 ring-[var(--sidebar)] hover:scale-125 transition-transform"
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (time >= DURATION) setTime(0);
                setPlaying((p) => !p);
              }}
              aria-label={playing ? "Pause" : "Play"}
              className="h-7 px-2.5 rounded-md bg-violet-500 hover:bg-violet-400 text-zinc-950 font-semibold inline-flex items-center gap-1 transition-colors"
            >
              {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {playing ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setTime(0);
              }}
              aria-label="Restart"
              title="Restart"
              className="h-7 w-7 rounded-md border bg-[var(--elevated)] text-[var(--text-2)] hover:text-[var(--text)] inline-flex items-center justify-center"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
            <span className="ml-1 font-mono text-[11px] text-[var(--text-2)] tabular-nums">
              {fmt(time)} <span className="opacity-50">/</span> {fmt(DURATION)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex rounded-md border bg-[var(--bg)] overflow-hidden">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`px-1.5 py-1 font-mono text-[10px] transition-colors ${
                    speed === s ? "bg-[var(--elevated)] text-[var(--text)] font-semibold" : "text-[var(--text-2)]"
                  }`}
                >
                  {s}×
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void toggleFs()}
              aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
              title={fullscreen ? "Exit fullscreen" : "Fullscreen"}
              className="h-7 w-7 rounded-md border bg-[var(--elevated)] text-[var(--text-2)] hover:text-[var(--text)] inline-flex items-center justify-center"
            >
              {fullscreen ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
