"use client";

import React, { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, Pause, Play, RotateCcw, ShieldAlert } from "lucide-react";

export interface ReplayTimelineMarker {
  id: string;
  offsetMs: number;
  kind: "error" | "network";
  label: string;
}

interface ReplayPlayerProps {
  events: unknown[];
  durationMs: number;
  viewportWidth?: number | null;
  viewportHeight?: number | null;
  markers?: ReplayTimelineMarker[];
}

const SPEEDS = [0.5, 1, 2, 4] as const;

function formatMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Interactive rrweb DOM Replay Player.
 * - Lazy-loads rrweb only in the browser.
 * - Disables script execution inside the replay iframe sandbox.
 * - Provides play, pause, seek scrubber, playback speed, timeline markers, and fullscreen.
 */
export function ReplayPlayer({
  events,
  durationMs,
  viewportWidth,
  viewportHeight,
  markers = [],
}: ReplayPlayerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const replayerRef = useRef<any>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [currentMs, setCurrentMs] = useState(0);
  const [totalMs, setTotalMs] = useState(Math.max(1000, durationMs));
  const [fullscreen, setFullscreen] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!mountRef.current || events.length < 2) return;
    let cancelled = false;
    let rafId = 0;

    async function initReplayer() {
      try {
        const rrweb = await import("rrweb");
        if (cancelled || !mountRef.current) return;
        mountRef.current.innerHTML = "";

        const replayer = new rrweb.Replayer(events as never[], {
          root: mountRef.current,
          skipInactive: true,
          showWarning: false,
          mouseTail: true,
          UNSAFE_replayCanvas: false,
          insertStyleRules: [],
          speed,
        });

        // Enforce sandbox without allow-scripts and restrictive CSP on the replay iframe
        const iframe = mountRef.current.querySelector("iframe");
        if (iframe) {
          iframe.setAttribute("sandbox", "allow-same-origin");
          iframe.setAttribute("referrerpolicy", "no-referrer");
          iframe.setAttribute("csp", "default-src 'none'; style-src 'unsafe-inline' data:; img-src data:; font-src data:;");
          iframe.style.border = "1px solid #243044";
          iframe.style.borderRadius = "8px";
          iframe.style.background = "#ffffff";
          iframe.style.maxWidth = "100%";
        }

        const meta = replayer.getMetaData();
        setTotalMs(Math.max(1000, meta.totalTime || durationMs));
        replayerRef.current = replayer;

        replayer.on("finish", () => setPlaying(false));
        const tick = () => {
          if (replayerRef.current) {
            setCurrentMs(replayerRef.current.getCurrentTime() || 0);
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Unable to initialize replay player.");
        }
      }
    }

    void initReplayer();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      try {
        replayerRef.current?.destroy?.();
      } catch {
        // ignore teardown errors
      }
      replayerRef.current = null;
    };
  }, [events, durationMs]);

  const togglePlay = () => {
    const r = replayerRef.current;
    if (!r) return;
    if (playing) {
      r.pause();
      setPlaying(false);
    } else {
      r.play(currentMs >= totalMs ? 0 : currentMs);
      setPlaying(true);
    }
  };

  const handleSeek = (nextMs: number) => {
    const r = replayerRef.current;
    setCurrentMs(nextMs);
    if (!r) return;
    if (playing) {
      r.play(nextMs);
    } else {
      r.pause(nextMs);
    }
  };

  const handleSpeed = (nextSpeed: (typeof SPEEDS)[number]) => {
    setSpeed(nextSpeed);
    replayerRef.current?.setConfig?.({ speed: nextSpeed });
  };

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

  if (events.length < 2) {
    return (
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-300">
        This replay contains fewer than 2 DOM events and cannot be reconstructed visually.
      </div>
    );
  }

  return (
    <div ref={containerRef} className="br-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 bg-[var(--br-bg-secondary)] text-xs">
        <div className="flex items-center gap-2 font-semibold">
          <span className="h-2 w-2 rounded-full bg-violet-400" />
          <span>Interactive Sandboxed Session Replay</span>
        </div>
        <div className="flex items-center gap-3 text-[var(--br-muted)] font-mono">
          <span>
            Viewport: {viewportWidth ?? "?"}×{viewportHeight ?? "?"}
          </span>
          <span>{events.length} events</span>
        </div>
      </div>

      {loadError ? (
        <div className="p-6 text-xs text-red-400 flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      ) : (
        <div className="overflow-auto bg-[#0b1120] p-4 flex justify-center min-h-[260px] max-h-[460px]">
          <div ref={mountRef} className="w-full flex justify-center" />
        </div>
      )}

      {/* Timeline Scrubber + Error/Network Markers */}
      <div className="border-t px-4 py-3 space-y-2.5 bg-[var(--br-bg-secondary)]">
        <div className="relative pt-2">
          <input
            type="range"
            min={0}
            max={totalMs}
            value={Math.min(currentMs, totalMs)}
            onChange={(e) => handleSeek(Number(e.target.value))}
            aria-label="Replay timeline seek"
            className="w-full accent-violet-500 cursor-pointer"
          />
          {markers.map((m) => {
            const pct = Math.min(100, Math.max(0, (m.offsetMs / totalMs) * 100));
            return (
              <button
                key={m.id}
                type="button"
                title={`${m.kind.toUpperCase()}: ${m.label} (${formatMs(m.offsetMs)})`}
                onClick={() => handleSeek(m.offsetMs)}
                style={{ left: `${pct}%` }}
                className={`absolute top-0 h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-[#0b1120] ${
                  m.kind === "error" ? "bg-red-500" : "bg-amber-400"
                }`}
                aria-label={`Jump to ${m.kind} marker: ${m.label}`}
              />
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              className="br-btn-primary py-1.5 px-3 inline-flex items-center gap-1.5 text-xs"
              aria-label={playing ? "Pause replay" : "Play replay"}
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              onClick={() => handleSeek(0)}
              className="br-btn-secondary py-1.5 px-2.5 text-xs"
              aria-label="Restart replay"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono text-[var(--br-muted)]">
              {formatMs(currentMs)} / {formatMs(totalMs)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-md border overflow-hidden">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSpeed(s)}
                  className={`px-2 py-1 text-[11px] font-mono ${
                    speed === s
                      ? "bg-violet-500/25 text-violet-300 font-semibold"
                      : "text-[var(--br-muted)] hover:text-[var(--br-text)]"
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="br-btn-secondary py-1.5 px-2.5 text-xs"
              aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            >
              {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <p className="text-[11px] text-[var(--br-muted)]">
          DOM-based replay reconstructs HTML/CSS mutations inside a script-disabled iframe sandbox. Cross-origin iframes, WebGL/canvas buffers, and blocked sensitive elements are excluded.
        </p>
      </div>
    </div>
  );
}
