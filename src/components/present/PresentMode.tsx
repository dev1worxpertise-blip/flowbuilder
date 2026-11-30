import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  useReactFlow,
  useViewport,
  useStore,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useEditorStore } from "../../store/editorStore";
import { useThemeStore } from "../../store/themeStore";
import { getEffectiveCanvasBg } from "../../lib/theme";
import { diagramBounds, type Bounds } from "../../lib/exportDiagram";
import { buildGuidedTour, type TourStep } from "../../lib/guidedTour";
import { nodeTypes } from "../nodes";
import { edgeTypes } from "../edges";
import { SimulationDock } from "../simulation/SimulationDock";
import { AudioControls } from "../simulation/AudioControls";
import { useAudioStore } from "../../store/audioStore";
import { useTranscriptStore } from "../../store/transcriptStore";
import { LiveCallTranscript } from "../simulation/LiveCallTranscript";
import { useSimulationStore } from "../../store/simulationStore";
import { HEALTH_STATUS_CONFIG, type NodeHealthStatus } from "../../types";
import { LaserPointer } from "./LaserPointer";

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Zoom in / out / fit buttons */
function ZoomControls({ isDark }: { isDark: boolean }) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const cls = `flex h-8 w-8 items-center justify-center rounded-lg border text-base leading-none transition shadow-sm ${
    isDark
      ? "border-slate-800 bg-[#0d111a]/90 text-slate-200 hover:border-slate-600 hover:text-white"
      : "border-slate-200 bg-white/95 text-slate-700 hover:border-[#c00000] hover:text-[#c00000] shadow-md"
  }`;
  return (
    <div className="absolute left-4 bottom-20 z-20 flex flex-col gap-1.5 shadow-lg">
      <button className={cls} title="Zoom in" aria-label="Zoom in" onClick={() => zoomIn({ duration: 150 })}>+</button>
      <button className={cls} title="Zoom out" aria-label="Zoom out" onClick={() => zoomOut({ duration: 150 })}>−</button>
      <button className={`${cls} text-xs`} title="Fit to view" aria-label="Fit to view"
        onClick={() => fitView({ padding: 0.22, maxZoom: 1.0, duration: 250 })}>⤢</button>
    </div>
  );
}

/** Draggable vertical scrollbar */
function VerticalScrollbar({ bounds }: { bounds: Bounds }) {
  const paneHeight = useStore((s) => s.height);
  const vp = useViewport();
  const { setViewport } = useReactFlow();

  const z = vp.zoom;
  const contentPx = bounds.height * z;
  const trackTop = 88, trackBottom = 24;
  const trackH = Math.max(0, paneHeight - trackTop - trackBottom);

  if (contentPx <= paneHeight + 1 || trackH <= 0) return null;

  const yMax = -bounds.y * z;
  const yMin = paneHeight - (bounds.y + bounds.height) * z;
  const range = yMax - yMin;
  const f = clamp((yMax - vp.y) / range, 0, 1);
  const thumbH = clamp(paneHeight / contentPx, 0.06, 1) * trackH;
  const thumbTop = f * (trackH - thumbH);

  const onThumbDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget;
    const startY = e.clientY;
    const startF = f;
    const travel = trackH - thumbH;
    el.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const nf = clamp(startF + (travel > 0 ? (ev.clientY - startY) / travel : 0), 0, 1);
      setViewport({ x: vp.x, y: yMax - nf * range, zoom: z });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <div className="absolute right-2 z-10 w-2.5" style={{ top: trackTop, height: trackH }}>
      <div className="relative h-full w-full rounded-full bg-gray-700/30">
        <div
          role="scrollbar"
          aria-label="Scroll vertically"
          aria-orientation="vertical"
          onPointerDown={onThumbDown}
          className="absolute left-0 w-full cursor-grab rounded-full bg-gray-400/70 hover:bg-gray-300 active:cursor-grabbing"
          style={{ top: thumbTop, height: thumbH }}
        />
      </div>
    </div>
  );
}

function PresentContent({ onExit }: { onExit: () => void }) {
  const diagram = useEditorStore((s) => s.diagram);
  const { fitView } = useReactFlow();

  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const isDark = theme === "dark";
  const canvasBg = getEffectiveCanvasBg(diagram?.canvasColor, isDark);

  const [playing, setPlaying] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [restartKey, setRestartKey] = useState(0);
  const [tourActive, setTourActive] = useState(true);
  const [stepIndex, setStepIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [autoProgress, setAutoProgress] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [laserActive, setLaserActive] = useState(false);
  const [focusMode, setFocusMode] = useState(true);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);

  const isSimulating = useSimulationStore((s) => s.isActive);
  const startSimulation = useSimulationStore((s) => s.startSimulation);
  const stopSimulation = useSimulationStore((s) => s.stopSimulation);

  // Audio SFX & Voice Narration
  const playStepSound = useAudioStore((s) => s.playStepSound);
  const narrateStep = useAudioStore((s) => s.narrateStep);
  const stopAllAudio = useAudioStore((s) => s.stopAllAudio);

  // Customer Journey Transcript
  const processTranscriptStep = useTranscriptStore((s) => s.processNodeStep);
  const isTranscriptOpen = useTranscriptStore((s) => s.isOpen);
  const toggleTranscript = useTranscriptStore((s) => s.toggleOpen);

  // Generate guided sequence
  const steps: TourStep[] = useMemo(() => {
    if (!diagram) return [];
    return buildGuidedTour(diagram.nodes, diagram.edges);
  }, [diagram]);

  const currentStep = steps[stepIndex];

  // Storyline Chapters / Phases grouping
  interface ChapterInfo {
    id: string;
    title: string;
    firstStepIndex: number;
    stepCount: number;
  }

  const chapters: ChapterInfo[] = useMemo(() => {
    if (!steps || steps.length === 0) return [];
    const list: ChapterInfo[] = [];
    const seenTitles = new Map<string, number>();

    steps.forEach((step, idx) => {
      const explicitChapter = (step.node.data as any)?.chapter as string | undefined;
      const chapterTitle =
        explicitChapter ||
        (() => {
          if (steps.length <= 4) return `Phase ${idx + 1}`;
          const q = Math.min(3, Math.floor((idx / steps.length) * 4));
          const names = [
            "Phase 1: Ingestion & Ingress",
            "Phase 2: Core Processing & Logic",
            "Phase 3: Decision & Execution",
            "Phase 4: Analytics & Persistence",
          ];
          return names[q];
        })();

      if (!seenTitles.has(chapterTitle)) {
        seenTitles.set(chapterTitle, list.length);
        list.push({
          id: `ch-${list.length + 1}`,
          title: chapterTitle,
          firstStepIndex: idx,
          stepCount: 1,
        });
      } else {
        const itemIdx = seenTitles.get(chapterTitle)!;
        list[itemIdx].stepCount += 1;
      }
    });

    return list;
  }, [steps]);

  // Find the active chapter for current step
  const currentChapter = useMemo(() => {
    if (!chapters || chapters.length === 0 || !currentStep) return null;
    let found = chapters[0];
    for (const ch of chapters) {
      if (stepIndex >= ch.firstStepIndex) {
        found = ch;
      } else {
        break;
      }
    }
    return found;
  }, [chapters, stepIndex, currentStep]);

  const currentChapterIndex = useMemo(() => {
    if (!currentChapter) return 0;
    return chapters.findIndex((c) => c.id === currentChapter.id);
  }, [chapters, currentChapter]);

  // Play contextual sound and voice narration when tour step changes (when not in simulation mode)
  useEffect(() => {
    if (tourActive && currentStep && !isSimulating) {
      playStepSound(currentStep.node.data.title, currentStep.node.type);
      narrateStep(currentStep.node.data.title, currentStep.node.data.subtitle);
      processTranscriptStep(
        currentStep.node.data.title,
        currentStep.node.data.subtitle,
        stepIndex + 1,
        steps.length
      );
    }
  }, [stepIndex, steps.length, tourActive, currentStep, isSimulating, playStepSound, narrateStep, processTranscriptStep]);

  // Stop audio on unmount or when guided tour / present exits
  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, [stopAllAudio]);

  // Camera framing on step with clear, readable focus
  const frameCurrentStep = useCallback((step: TourStep) => {
    if (!step || !diagram) return;
    // For small diagrams (<= 4 nodes), keep full overview framed so user sees whole context
    if (diagram.nodes.length <= 4) {
      fitView({ padding: 0.22, maxZoom: 1.0, duration: 350 });
    } else {
      // For larger diagrams, frame the node with clean comfortable readability
      fitView({
        nodes: [{ id: step.node.id }],
        padding: 0.65,
        maxZoom: 1.05,
        minZoom: 0.6,
        duration: 400,
      });
    }
  }, [diagram, fitView]);

  // Handle step index navigation
  useEffect(() => {
    if (tourActive && currentStep) {
      frameCurrentStep(currentStep);
    }
  }, [stepIndex, tourActive, currentStep, frameCurrentStep]);

  // Auto-frame initial step on load
  useEffect(() => {
    if (tourActive && currentStep) {
      const timer = setTimeout(() => {
        frameCurrentStep(currentStep);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, []);

  // Auto-play timer
  const autoPlayTimerRef = useRef<any>(null);
  useEffect(() => {
    if (!isAutoPlaying || !tourActive || steps.length <= 1) {
      setAutoProgress(0);
      return;
    }

    const intervalMs = 50;
    const durationMs = 4500;
    const increment = (intervalMs / durationMs) * 100;

    autoPlayTimerRef.current = setInterval(() => {
      setAutoProgress((p) => {
        if (p >= 100) {
          setStepIndex((cur) => (cur + 1) % steps.length);
          return 0;
        }
        return p + increment;
      });
    }, intervalMs);

    return () => {
      if (autoPlayTimerRef.current) clearInterval(autoPlayTimerRef.current);
    };
  }, [isAutoPlaying, tourActive, steps.length]);

  // Fullscreen state listener
  useEffect(() => {
    const handleFs = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handleFs);
    return () => document.removeEventListener("fullscreenchange", handleFs);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleExit = useCallback(() => {
    stopAllAudio();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (isSimulating) stopSimulation();
    onExit();
  }, [isSimulating, stopSimulation, stopAllAudio, onExit]);

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (laserActive) {
          setLaserActive(false);
          return;
        }
        handleExit();
        return;
      }
      if (e.key === "l" || e.key === "L") {
        setLaserActive((l) => !l);
        return;
      }
      if (e.key === "d" || e.key === "D") {
        setFocusMode((f) => !f);
        return;
      }
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        if (steps.length > 0) {
          setStepIndex((cur) => (cur + 1) % steps.length);
          setAutoProgress(0);
        }
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (steps.length > 0) {
          setStepIndex((cur) => (cur - 1 + steps.length) % steps.length);
          setAutoProgress(0);
        }
        return;
      }
      if (e.key === "f" || e.key === "F") {
        toggleFullscreen();
        return;
      }
      if (e.key === "t" || e.key === "T") {
        setTourActive((t) => !t);
        return;
      }
      if (e.key === "p" || e.key === "P") {
        setIsAutoPlaying((a) => !a);
        return;
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleExit, steps.length, laserActive]);

  // Dynamic styled edges with flow speed multiplier & Depth-of-Field focus
  const edges = useMemo(() => {
    if (!diagram) return [];
    const activeNodeId = tourActive && currentStep ? currentStep.node.id : null;

    return diagram.edges.map((e) => {
      const isConnectedToActive =
        activeNodeId && (e.source === activeNodeId || e.target === activeNodeId);

      const baseOpacity =
        focusMode && tourActive && !isSimulating && activeNodeId
          ? isConnectedToActive
            ? 1
            : 0.15
          : 1;

      if (!playing) {
        return {
          ...e,
          data: { ...e.data, animation: "none" as const },
          style: { ...((e as any).style || {}), opacity: baseOpacity, transition: "opacity 350ms ease" },
        };
      }

      const baseSpeed = Number((e.data as any)?.speed ?? 1);
      const computedSpeed =
        speedMultiplier !== 1
          ? Math.min(5, Math.max(1, baseSpeed * speedMultiplier))
          : baseSpeed;

      return {
        ...e,
        data: {
          ...e.data,
          speed: computedSpeed,
        },
        style: {
          ...((e as any).style || {}),
          opacity: baseOpacity,
          transition: "opacity 350ms ease",
        },
      };
    });
  }, [diagram, playing, speedMultiplier, focusMode, tourActive, currentStep, isSimulating]);

  // Depth-of-Field Focus: Active node illuminated, non-active dimmed and subtly blurred
  const nodes = useMemo(() => {
    if (!diagram) return [];
    const activeNodeId = tourActive && currentStep ? currentStep.node.id : null;

    // Set of node IDs directly connected to active node
    const connectedNodeIds = new Set<string>();
    if (activeNodeId) {
      for (const e of diagram.edges) {
        if (e.source === activeNodeId) connectedNodeIds.add(e.target);
        if (e.target === activeNodeId) connectedNodeIds.add(e.source);
      }
    }

    return diagram.nodes.map((n: any) => {
      const isActive = n.id === activeNodeId;
      const isConnected = connectedNodeIds.has(n.id);

      if (focusMode && tourActive && !isSimulating && activeNodeId) {
        let opacity = 0.22;
        let filter = "blur(1.5px)";
        let zIndex = n.type === "group" ? -1 : 0;
        let transform = "scale(1)";

        if (isActive) {
          opacity = 1;
          filter = "drop-shadow(0 0 24px rgba(192, 0, 0, 0.45)) drop-shadow(0 0 8px rgba(255, 60, 60, 0.35))";
          zIndex = 50;
          transform = "scale(1.025)";
        } else if (isConnected) {
          opacity = 0.65;
          filter = "none";
          zIndex = 25;
        } else if (n.type === "group") {
          opacity = isDark ? 0.3 : 0.4;
          filter = "none";
          zIndex = -1;
        }

        return {
          ...n,
          zIndex,
          className: `${n.className || ""} ${isActive ? "react-flow__node-present-active" : ""}`.trim(),
          style: {
            ...(n.style || {}),
            opacity,
            filter,
            transform,
            transition:
              "opacity 350ms cubic-bezier(0.4, 0, 0.2, 1), filter 350ms cubic-bezier(0.4, 0, 0.2, 1), transform 350ms cubic-bezier(0.4, 0, 0.2, 1)",
          },
        };
      }

      // Default state when Focus Mode is off or in Free Explore
      return {
        ...n,
        zIndex: isActive ? 40 : n.type === "group" ? -1 : 0,
        className: `${n.className || ""} ${isActive ? "react-flow__node-present-active" : ""}`.trim(),
        style: {
          ...(n.style || {}),
          opacity: 1,
          filter: "none",
          transform: "scale(1)",
          transition: "opacity 250ms ease, filter 250ms ease, transform 250ms ease",
        },
      };
    });
  }, [diagram, tourActive, currentStep, focusMode, isSimulating, isDark]);

  const bounds = useMemo(() => diagramBounds(diagram?.nodes ?? []), [diagram]);

  if (!diagram) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col select-none overflow-hidden transition-colors duration-200 ${
        isDark ? "text-slate-100" : "text-slate-900"
      }`}
      style={{ backgroundColor: canvasBg }}
    >
      {/* Top Header Bar - Worxpertise Corporate Brand */}
      <div className={`relative z-20 flex w-full max-w-full items-center justify-between gap-1.5 sm:gap-2 border-b px-2 sm:px-3 py-1.5 sm:py-2 backdrop-blur-md transition-colors duration-150 overflow-hidden shrink-0 ${
        isDark
          ? "border-[#232c3d] bg-[#0d111a]/95 text-slate-100 shadow-sm"
          : "border-slate-200 bg-white/95 text-slate-800 shadow-xs"
      }`}>
        {/* Left: Brand & Diagram Title (Flex with min-w-0 to allow graceful truncation) */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 max-w-[120px] sm:max-w-[160px] md:max-w-[200px] shrink-0">
          {/* Worxpertise Logo Badge */}
          <div className="bg-white p-1 px-1.5 rounded-lg border border-slate-200 shadow-xs flex items-center shrink-0">
            <img
              src="https://worxpertise.com/wp-content/themes/worxpertise/assets/images/worx-header-logo.png"
              alt="Worxpertise Logo"
              className="h-4 sm:h-5 w-auto object-contain"
              onError={(e) => {
                const parent = (e.target as HTMLElement).parentElement;
                if (parent) {
                  parent.innerHTML = '<span class="text-xs font-black text-[#c00000]">Worx</span>';
                }
              }}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <h1 className={`text-xs sm:text-sm font-extrabold leading-tight truncate ${isDark ? "text-white" : "text-slate-900"}`} title={diagram.name}>
                {diagram.name}
              </h1>
            </div>
          </div>
        </div>

        {/* Central Mode Switcher */}
        <div className={`flex items-center gap-0.5 sm:gap-1 rounded-xl border p-0.5 shrink-0 transition ${
          isDark ? "border-[#232c3d] bg-[#111827]/80" : "border-slate-200 bg-slate-100/90 shadow-inner"
        }`}>
          <button
            onClick={() => {
              if (isSimulating) stopSimulation();
              setTourActive(true);
              if (currentStep) frameCurrentStep(currentStep);
            }}
            className={`rounded-lg px-2 sm:px-2.5 py-1 text-xs font-bold transition flex items-center gap-1 ${
              tourActive && !isSimulating
                ? "bg-[#c00000] text-white shadow-sm"
                : isDark
                ? "text-slate-400 hover:text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
            title="Guided Tour Walkthrough"
          >
            <span>🎯</span>
            <span className="hidden sm:inline">Guided Tour</span>
          </button>
          <button
            onClick={() => {
              if (isSimulating) {
                stopSimulation();
              } else {
                setTourActive(false);
                startSimulation(diagram.nodes, diagram.edges);
              }
            }}
            className={`rounded-lg px-2 sm:px-2.5 py-1 text-xs font-bold transition flex items-center gap-1 ${
              isSimulating
                ? "bg-[#c00000] text-white shadow-sm"
                : isDark
                ? "text-slate-400 hover:text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
            title="Live Packet Flow Simulation"
          >
            <span>{isSimulating ? "⏹" : "▶"}</span>
            <span className="hidden sm:inline">Simulate</span>
          </button>
          <button
            onClick={() => {
              if (isSimulating) stopSimulation();
              setTourActive(false);
              fitView({ padding: 0.22, maxZoom: 1.0, duration: 350 });
            }}
            className={`rounded-lg px-2 sm:px-2.5 py-1 text-xs font-bold transition flex items-center gap-1 ${
              !tourActive && !isSimulating
                ? "bg-[#c00000] text-white shadow-sm"
                : isDark
                ? "text-slate-400 hover:text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
            title="Free Pan & Zoom Exploration"
          >
            <span>🗺️</span>
            <span className="hidden sm:inline">Free Explore</span>
          </button>
        </div>

        {/* Right Controls - ALWAYS PINNED, SHRINK-0, AND NEVER CUT OFF */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 ml-auto">
          {/* Flow Speed Toggles (Shown on ultra-wide screens) */}
          <div className={`hidden 2xl:flex items-center rounded-lg border px-1 py-0.5 text-xs ${
            isDark ? "border-[#232c3d] bg-[#151b27] text-slate-400" : "border-slate-200 bg-white text-slate-700 shadow-xs"
          }`}>
            <span className="text-[10px] px-1 font-semibold text-slate-400">Flow:</span>
            {[1, 2, 3].map((spd) => (
              <button
                key={spd}
                onClick={() => setSpeedMultiplier(spd)}
                className={`rounded px-1.5 py-0.5 text-[11px] font-bold transition ${
                  speedMultiplier === spd
                    ? "bg-[#c00000] text-white"
                    : isDark
                    ? "hover:text-white"
                    : "hover:text-slate-900"
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          {/* Pause / Resume Flows */}
          <button
            className={`rounded-lg border px-2 py-1 text-xs font-semibold transition flex items-center gap-1 shrink-0 ${
              isDark
                ? "border-[#232c3d] bg-[#151b27] text-slate-200 hover:border-slate-500"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 shadow-xs"
            }`}
            onClick={() => setPlaying((p) => !p)}
            title={playing ? "Pause animation flows" : "Resume animation flows"}
          >
            <span>{playing ? "⏸" : "▶"}</span>
            <span className="hidden 2xl:inline">{playing ? "Pause" : "Resume"}</span>
          </button>

          {/* Reset Walkthrough */}
          <button
            className={`rounded-lg border px-2 py-1 text-xs font-semibold transition shrink-0 ${
              isDark
                ? "border-[#232c3d] bg-[#151b27] text-slate-200 hover:border-slate-500"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 shadow-xs"
            }`}
            onClick={() => {
              setRestartKey((k) => k + 1);
              setPlaying(true);
              setStepIndex(0);
              if (currentStep) frameCurrentStep(currentStep);
            }}
            title="Restart Walkthrough"
          >
            <span>↺</span>
            <span className="hidden 2xl:inline ml-0.5">Reset</span>
          </button>

          {/* Depth-of-Field Focus Mode Toggle */}
          <button
            onClick={() => setFocusMode((f) => !f)}
            className={`rounded-lg px-2 py-1 text-xs font-semibold border transition flex items-center gap-1 shrink-0 ${
              focusMode && tourActive && !isSimulating
                ? isDark
                  ? "border-[#c00000] bg-[#c00000]/20 text-white shadow-xs"
                  : "border-[#c00000] bg-rose-50 text-[#c00000] shadow-xs"
                : isDark
                ? "border-[#232c3d] bg-[#151b27] text-slate-300 hover:border-slate-500"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 shadow-xs"
            }`}
            title={focusMode ? "Depth-of-Field Focus Active (Press D)" : "Enable Depth-of-Field Focus (Press D)"}
          >
            <span>🎭</span>
            <span className="hidden 2xl:inline">Focus</span>
          </button>

          {/* Glowing Laser Pointer Mode Toggle */}
          <button
            onClick={() => setLaserActive((l) => !l)}
            className={`rounded-lg px-2 py-1 text-xs font-semibold border transition flex items-center gap-1 shrink-0 ${
              laserActive
                ? "bg-[#c00000] border-[#ff4040] text-white shadow-md shadow-[#c00000]/40"
                : isDark
                ? "border-[#232c3d] bg-[#151b27] text-slate-300 hover:border-slate-500"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 shadow-xs"
            }`}
            title={laserActive ? "Laser Pointer Active (Press L or Esc)" : "Enable Glowing Laser Pointer (Press L)"}
          >
            <span>🔴</span>
            <span className="hidden 2xl:inline">Laser</span>
          </button>

          {/* Theme Toggle (Worxpertise Light vs Dark) */}
          <button
            onClick={toggleTheme}
            className={`rounded-lg px-1.5 sm:px-2 py-1 text-xs font-semibold border transition flex items-center gap-1 shrink-0 ${
              isDark
                ? "border-[#232c3d] bg-[#151b27] text-amber-300 hover:border-amber-400"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 shadow-xs"
            }`}
            title={isDark ? "Switch to Worxpertise Light Theme" : "Switch to Midnight Dark Theme"}
          >
            <span>{isDark ? "☀️" : "🌙"}</span>
          </button>

          {/* Interactive Audio SFX & AI Voice Narration Controls */}
          <div className="shrink-0 flex items-center">
            <AudioControls compact dropdownDirection="down" />
          </div>

          {/* Customer Journey Live Call CX Simulator Toggle */}
          <button
            onClick={toggleTranscript}
            className={`rounded-lg px-2 sm:px-2.5 py-1 text-xs font-semibold border transition flex items-center gap-1 shrink-0 ${
              isTranscriptOpen
                ? "bg-[#c00000] border-[#ff4040] text-white shadow-xs"
                : isDark
                ? "border-[#232c3d] bg-[#151b27] text-slate-300 hover:border-slate-500"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 shadow-xs"
            }`}
            title="Customer Call Experience (CX) — View live caller & AI bot conversation"
          >
            <span>🎧</span>
            <span className="hidden 2xl:inline">Call CX</span>
          </button>

          {/* Fullscreen Toggle */}
          <button
            className={`rounded-lg border px-1.5 sm:px-2 py-1 text-xs font-semibold transition flex items-center gap-1 shrink-0 ${
              isDark
                ? "border-[#232c3d] bg-[#151b27] text-slate-200 hover:border-slate-500"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 shadow-xs"
            }`}
            onClick={toggleFullscreen}
            title="Toggle Fullscreen (F)"
          >
            <span>{isFullscreen ? "🗗" : "⛶"}</span>
          </button>

          {/* Exit Presentation Mode - PROMINENT, PINNED & SHRINK-0 (ALWAYS 100% VISIBLE) */}
          <button
            className="rounded-lg bg-[#c00000] hover:bg-[#a00000] active:scale-95 px-3 py-1.5 text-xs font-extrabold text-white shadow-md shadow-[#c00000]/30 transition flex items-center gap-1 shrink-0 cursor-pointer"
            onClick={handleExit}
            title="Exit Presentation Mode (Esc)"
          >
            <span className="font-bold">✕</span>
            <span>Exit</span>
          </button>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div ref={canvasContainerRef} className="flex-1 relative" key={restartKey}>
        <LaserPointer
          active={laserActive}
          containerRef={canvasContainerRef}
          onClose={() => setLaserActive(false)}
        />
        <ReactFlow
          nodes={nodes as any}
          edges={edges as any}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          onNodeClick={(_, clickedNode) => {
            const foundIdx = steps.findIndex((s) => s.node.id === clickedNode.id);
            if (foundIdx !== -1) {
              setTourActive(true);
              setStepIndex(foundIdx);
              setAutoProgress(0);
            }
          }}
          panOnDrag
          panOnScroll
          zoomOnScroll
          minZoom={0.05}
          fitView
          fitViewOptions={{ padding: 0.22, maxZoom: 1.0 }}
          proOptions={{ hideAttribution: true }}
          style={{ backgroundColor: canvasBg }}
        >
          <Background
            color={isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(100, 116, 139, 0.25)"}
            bgColor={canvasBg}
            gap={24}
          />
          <ZoomControls isDark={isDark} />
          <VerticalScrollbar bounds={bounds} />
          <SimulationDock />
        </ReactFlow>

        {/* Compact Floating Presentation Remote (HUD) - Worxpertise Styled */}
        {tourActive && currentStep && !isSimulating && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-full max-w-xl px-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
            {isMinimized ? (
              /* Minimized Floating Pill */
              <div className={`flex items-center justify-between rounded-full border px-4 py-2 shadow-2xl backdrop-blur-xl ring-1 ${
                isDark
                  ? "border-[#232c3d] bg-[#0d111a]/95 text-slate-200 ring-[#c00000]/20"
                  : "border-slate-200 bg-white/95 text-slate-800 ring-slate-900/5 shadow-slate-300/40"
              }`}>
                <div className="flex items-center gap-2">
                  {currentChapter && (
                    <span className={`rounded-md px-1.5 py-0.5 text-[9px] font-extrabold uppercase border ${
                      isDark ? "bg-amber-500/10 border-amber-500/30 text-amber-300" : "bg-amber-50 border-amber-200 text-amber-800"
                    }`}>
                      CH {currentChapterIndex + 1}
                    </span>
                  )}
                  <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wider border ${
                    isDark
                      ? "bg-[#c00000]/15 border-[#c00000]/40 text-[#ff4040]"
                      : "bg-rose-50 border-rose-200 text-[#c00000]"
                  }`}>
                    STEP {stepIndex + 1} OF {steps.length}
                  </span>
                  <span className={`text-xs font-bold truncate max-w-[180px] ${isDark ? "text-white" : "text-slate-900"}`}>
                    {String((currentStep.node.data as any)?.title || (currentStep.node.data as any)?.label || currentStep.node.id)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setStepIndex((cur) => (cur - 1 + steps.length) % steps.length);
                      setAutoProgress(0);
                    }}
                    className={`p-1 transition ${isDark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"}`}
                    title="Previous Step"
                  >
                    ◀
                  </button>
                  <button
                    onClick={() => {
                      setStepIndex((cur) => (cur + 1) % steps.length);
                      setAutoProgress(0);
                    }}
                    className={`p-1 transition ${isDark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"}`}
                    title="Next Step"
                  >
                    ▶
                  </button>
                  <button
                    onClick={() => setIsMinimized(false)}
                    className="ml-2 text-xs text-[#c00000] hover:text-[#a00000] font-bold"
                    title="Expand Remote"
                  >
                    ▴
                  </button>
                </div>
              </div>
            ) : (
              /* Full Slim Presentation Remote */
              <div className={`relative rounded-2xl border p-4 shadow-2xl backdrop-blur-xl ring-1 ${
                isDark
                  ? "border-[#232c3d] bg-[#0d111a]/95 text-slate-100 ring-[#c00000]/20"
                  : "border-slate-200/90 bg-white/95 text-slate-900 ring-slate-900/5 shadow-slate-300/40"
              }`}>
                {/* Auto-play progress bar */}
                {isAutoPlaying && (
                  <div className="absolute top-0 left-0 right-0 h-1 overflow-hidden rounded-t-2xl bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-[#c00000] via-[#ff4040] to-emerald-500 transition-all duration-75 ease-linear"
                      style={{ width: `${autoProgress}%` }}
                    />
                  </div>
                )}

                {/* Chapter Storyline Phase Stepper */}
                {chapters.length > 1 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 mb-2.5 border-b border-slate-200/50 dark:border-slate-800/80 scrollbar-none">
                    {chapters.map((ch, idx) => {
                      const isCurrentChapter = currentChapter?.id === ch.id;
                      const isPastChapter = currentChapterIndex > idx;
                      return (
                        <button
                          key={ch.id}
                          onClick={() => {
                            setStepIndex(ch.firstStepIndex);
                            setAutoProgress(0);
                          }}
                          className={`group flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wide transition shrink-0 border ${
                            isCurrentChapter
                              ? "bg-[#c00000] border-[#ff4040]/60 text-white shadow-xs shadow-[#c00000]/40"
                              : isPastChapter
                              ? isDark
                                ? "bg-emerald-950/40 border-emerald-800/50 text-emerald-300 hover:bg-emerald-900/60"
                                : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                              : isDark
                              ? "bg-[#151b27] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                              : "bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-200"
                          }`}
                          title={`Jump to ${ch.title} (Step ${ch.firstStepIndex + 1})`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            isCurrentChapter
                              ? "bg-white animate-pulse"
                              : isPastChapter
                              ? "bg-emerald-400"
                              : "bg-slate-400"
                          }`} />
                          <span className="truncate max-w-[130px]">{ch.title}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3">
                  {/* Left: Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 sm:gap-2 mb-0.5 flex-wrap">
                      {currentChapter && (
                        <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider border ${
                          isDark
                            ? "bg-amber-500/10 border-amber-500/30 text-amber-300"
                            : "bg-amber-50 border-amber-200 text-amber-800"
                        }`}>
                          CH {currentChapterIndex + 1}/{chapters.length}
                        </span>
                      )}
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wider border ${
                        isDark
                          ? "bg-[#c00000]/15 border-[#c00000]/40 text-[#ff4040]"
                          : "bg-rose-50 border-rose-200 text-[#c00000]"
                      }`}>
                        STEP {stepIndex + 1} OF {steps.length}
                      </span>
                      <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase border ${
                        isDark
                          ? "bg-slate-800 border-slate-700 text-slate-300"
                          : "bg-slate-100 border-slate-200 text-slate-600"
                      }`}>
                        {currentStep.node.type || "Component"}
                      </span>
                      {(() => {
                        const health = (currentStep.node.data?.healthStatus as NodeHealthStatus) || "healthy";
                        const cfg = HEALTH_STATUS_CONFIG[health] || HEALTH_STATUS_CONFIG.healthy;
                        const metric = (currentStep.node.data as any)?.metric;
                        return (
                          <span
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium border"
                            style={{ backgroundColor: cfg.bg, borderColor: cfg.border, color: cfg.color }}
                          >
                            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: cfg.dot }} />
                            <span>{cfg.label}</span>
                            {metric && <span>• {String(metric)}</span>}
                          </span>
                        );
                      })()}
                    </div>

                    <h3 className={`text-sm font-extrabold truncate leading-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                      {String((currentStep.node.data as any)?.title || (currentStep.node.data as any)?.label || currentStep.node.id)}
                    </h3>

                    {/* Executive Storyline Narrative Talking Points */}
                    {(currentStep.node.data as any)?.storyNarrative && (
                      <div className={`mt-1.5 text-xs rounded-lg px-2.5 py-1 border leading-relaxed flex items-start gap-1.5 ${
                        isDark
                          ? "bg-slate-900/80 border-slate-800/80 text-slate-300"
                          : "bg-slate-50 border-slate-200 text-slate-700"
                      }`}>
                        <span className="text-amber-500 shrink-0">💡</span>
                        <span className="line-clamp-2">{(currentStep.node.data as any).storyNarrative}</span>
                      </div>
                    )}
                  </div>

                  {/* Right: Navigation Controls */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        setStepIndex((cur) => (cur - 1 + steps.length) % steps.length);
                        setAutoProgress(0);
                      }}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition flex items-center gap-1 ${
                        isDark
                          ? "border-[#232c3d] bg-[#151b27] text-slate-200 hover:bg-slate-800"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 shadow-xs"
                      }`}
                      title="Previous Step (Left Arrow)"
                    >
                      <span>◀</span>
                      <span className="hidden sm:inline">Prev</span>
                    </button>

                    <button
                      onClick={() => setIsAutoPlaying((a) => !a)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition flex items-center gap-1 ${
                        isAutoPlaying
                          ? "bg-amber-600 text-white shadow-md shadow-amber-600/30"
                          : isDark
                          ? "border border-emerald-600/60 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/60"
                          : "border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 shadow-xs"
                      }`}
                      title={isAutoPlaying ? "Pause Auto Walkthrough (P)" : "Play Auto Walkthrough (P)"}
                    >
                      <span>{isAutoPlaying ? "⏸" : "▶"}</span>
                      <span className="hidden sm:inline">{isAutoPlaying ? "Pause" : "Auto"}</span>
                    </button>

                    <button
                      onClick={() => {
                        setStepIndex((cur) => (cur + 1) % steps.length);
                        setAutoProgress(0);
                      }}
                      className="rounded-lg bg-[#c00000] hover:bg-[#a00000] active:scale-95 px-3 py-1.5 text-xs font-bold text-white shadow-md shadow-[#c00000]/25 transition flex items-center gap-1"
                      title="Next Step (Right Arrow or Space)"
                    >
                      <span className="hidden sm:inline">Next</span>
                      <span>▶</span>
                    </button>

                    <button
                      onClick={() => fitView({ padding: 0.22, maxZoom: 1.0, duration: 350 })}
                      className={`rounded-lg border px-2 py-1.5 text-xs font-semibold transition ${
                        isDark
                          ? "border-[#232c3d] bg-[#151b27] text-slate-300 hover:text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:text-slate-900 shadow-xs"
                      }`}
                      title="Fit entire diagram in view"
                    >
                      ⤢ Overview
                    </button>

                    <button
                      onClick={() => setIsMinimized(true)}
                      className={`p-1 text-xs transition ${isDark ? "text-slate-400 hover:text-white" : "text-slate-400 hover:text-slate-700"}`}
                      title="Minimize Remote"
                    >
                      ▾
                    </button>
                  </div>
                </div>

                {/* Progress Dot Trail */}
                <div className={`flex items-center justify-center gap-1 mt-2 pt-1.5 border-t ${
                  isDark ? "border-[#232c3d]" : "border-slate-100"
                }`}>
                  {steps.map((st, i) => (
                    <button
                      key={st.node.id}
                      onClick={() => {
                        setStepIndex(i);
                        setAutoProgress(0);
                      }}
                      className={`h-1.5 rounded-full transition-all ${
                        i === stepIndex
                          ? "w-5 bg-[#c00000] shadow-sm shadow-[#c00000]/50"
                          : isDark
                          ? "w-1.5 bg-slate-800 hover:bg-slate-600"
                          : "w-1.5 bg-slate-200 hover:bg-slate-400"
                      }`}
                      title={`Jump to step ${i + 1}: ${String((st.node.data as any)?.title || st.node.id)}`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Live Call Transcript Simulator Widget */}
        <LiveCallTranscript />
      </div>
    </div>
  );
}

export function PresentMode({ onExit }: { onExit: () => void }) {
  return (
    <ReactFlowProvider>
      <PresentContent onExit={onExit} />
    </ReactFlowProvider>
  );
}
