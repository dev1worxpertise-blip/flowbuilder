import React, { useEffect, useRef } from "react";

interface Point {
  x: number;
  y: number;
  time: number;
}

interface ClickRipple {
  x: number;
  y: number;
  startTime: number;
}

interface LaserPointerProps {
  active: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
  onClose?: () => void;
}

export function LaserPointer({ active, containerRef, onClose }: LaserPointerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointsRef = useRef<Point[]>([]);
  const ripplesRef = useRef<ClickRipple[]>([]);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active) {
      pointsRef.current = [];
      ripplesRef.current = [];
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    // Track mouse position
    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const now = performance.now();

      pointsRef.current.push({ x, y, time: now });
    };

    const handlePointerDown = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      ripplesRef.current.push({ x, y, startTime: performance.now() });
    };

    container.addEventListener("pointermove", handlePointerMove);
    container.addEventListener("pointerdown", handlePointerDown);

    return () => {
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [active, containerRef]);

  // High-performance canvas drawing loop (60+ FPS)
  useEffect(() => {
    if (!active) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext ? canvas.getContext("2d") : null;
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    const handleResize = () => {
      if (canvas && containerRef.current) {
        canvas.width = containerRef.current.clientWidth;
        canvas.height = containerRef.current.clientHeight;
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);

    const TRAIL_DURATION = 350; // ms
    const RIPPLE_DURATION = 420; // ms

    const render = () => {
      const now = performance.now();
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Draw expanding click ripples
      ripplesRef.current = ripplesRef.current.filter((r) => now - r.startTime < RIPPLE_DURATION);
      for (const r of ripplesRef.current) {
        const elapsed = now - r.startTime;
        const progress = elapsed / RIPPLE_DURATION;
        const radius = 6 + progress * 32;
        const alpha = Math.max(0, 1 - progress);

        ctx.save();
        ctx.beginPath();
        ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 30, 60, ${alpha * 0.9})`;
        ctx.lineWidth = 2.5 * (1 - progress * 0.5);
        ctx.shadowColor = "#ff0033";
        ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.restore();
      }

      // 2. Prune old laser trail points
      pointsRef.current = pointsRef.current.filter((p) => now - p.time < TRAIL_DURATION);
      const pts = pointsRef.current;

      // 3. Draw smooth glowing laser trail
      if (pts.length > 1) {
        for (let i = 1; i < pts.length; i++) {
          const p1 = pts[i - 1];
          const p2 = pts[i];
          const age = now - p2.time;
          const alpha = Math.max(0, 1 - age / TRAIL_DURATION);
          const width = 1.5 + alpha * 4.5;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = `rgba(255, 10, 60, ${alpha * 0.85})`;
          ctx.lineWidth = width;
          ctx.lineCap = "round";
          ctx.shadowColor = "#ff0033";
          ctx.shadowBlur = 10 * alpha;
          ctx.stroke();
          ctx.restore();
        }
      }

      // 4. Draw glowing laser dot at current position
      if (pts.length > 0) {
        const last = pts[pts.length - 1];
        ctx.save();

        // Ambient outer flare
        const grad = ctx.createRadialGradient(last.x, last.y, 1, last.x, last.y, 20);
        grad.addColorStop(0, "rgba(255, 0, 51, 0.7)");
        grad.addColorStop(0.4, "rgba(255, 30, 80, 0.3)");
        grad.addColorStop(1, "rgba(255, 0, 51, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(last.x, last.y, 20, 0, Math.PI * 2);
        ctx.fill();

        // Bright laser disc
        ctx.beginPath();
        ctx.arc(last.x, last.y, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = "#ff0033";
        ctx.shadowColor = "#ff0033";
        ctx.shadowBlur = 14;
        ctx.fill();

        // Intense white photon core
        ctx.beginPath();
        ctx.arc(last.x, last.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = "#ffffff";
        ctx.shadowBlur = 8;
        ctx.fill();

        ctx.restore();
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener("resize", handleResize);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [active, containerRef]);

  if (!active) return null;

  return (
    <>
      {/* Laser Canvas Overlay */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 z-40 select-none"
        style={{ cursor: "none" }}
      />

      {/* Floating Laser Active Status Pill */}
      <div className="pointer-events-auto absolute top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full border border-rose-500/40 bg-slate-900/90 px-3.5 py-1 text-xs font-semibold text-rose-300 shadow-xl backdrop-blur-md ring-1 ring-rose-500/20 animate-in fade-in slide-in-from-top-2 duration-150">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
        </span>
        <span>Laser Pointer Active (Press &apos;L&apos; to exit)</span>
        {onClose && (
          <button
            onClick={onClose}
            className="ml-1 rounded-full p-0.5 text-rose-400 hover:bg-rose-950 hover:text-white"
            title="Turn off laser pointer"
          >
            ✕
          </button>
        )}
      </div>
    </>
  );
}
