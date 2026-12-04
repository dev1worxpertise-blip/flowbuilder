import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { aiApi } from "../../lib/api";
import type { LayoutDirection } from "../../lib/autoLayout";
import {
  analyzePaperSketchImage,
  buildHighClassDiagramFromSpec,
  convertDrawnStrokesToSpec,
  type DrawnPoint,
  type DrawnStroke,
  type SketchBlueprintSpec,
} from "../../lib/sketchToFlow";
import { useEditorStore } from "../../store/editorStore";
import { useTranscriptStore } from "../../store/transcriptStore";
import type { Accent, NodeKind } from "../../types";

const VISION_KEY_STORAGE = "worxpertise-vision-api-key";
const VISION_PROVIDER_STORAGE = "worxpertise-vision-provider";

const KIND_OPTIONS: { value: NodeKind; label: string }[] = [
  { value: "pill", label: "Start / End Pill" },
  { value: "card", label: "Process Card" },
  { value: "decision", label: "Decision Diamond" },
  { value: "predefined", label: "API / Subroutine" },
  { value: "database", label: "Database Cylinder" },
  { value: "document", label: "Document / PDF" },
  { value: "manualinput", label: "Manual Input" },
];

const ACCENT_OPTIONS: Accent[] = ["blue", "green", "amber", "pink", "crimson", "neutral", "purple"];

/**
 * Downscales large phone camera photos smoothly on an offscreen canvas and
 * boosts local contrast slightly so faint pencil/pen lines on paper read crisply.
 */
async function preprocessPaperImage(file: File, enhanceContrast: boolean): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });

  if (typeof document === "undefined") return rawUrl;

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      if (enhanceContrast) {
        ctx.filter = "contrast(1.25) saturate(0.85) brightness(1.04)";
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL("image/jpeg", 0.9));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export function SketchToFlowModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [inputMode, setInputMode] = useState<"photo" | "draw">("photo");
  const [provider, setProvider] = useState<"server" | "gemini" | "openai">(() => {
    if (typeof window === "undefined") return "gemini";
    const saved = window.localStorage.getItem(VISION_PROVIDER_STORAGE);
    return saved === "server" || saved === "openai" || saved === "gemini" ? saved : "gemini";
  });
  const [apiKey, setApiKey] = useState<string>(() =>
    typeof window !== "undefined" ? window.localStorage.getItem(VISION_KEY_STORAGE) || "" : ""
  );
  const [serverHasVision, setServerHasVision] = useState(false);

  const [imageDataUrl, setImageDataUrl] = useState<string>("");
  const [enhanceContrast, setEnhanceContrast] = useState(true);
  const [contextHint, setContextHint] = useState("");
  const [direction, setDirection] = useState<LayoutDirection>("LR");
  const [insertMode, setInsertMode] = useState<"replace" | "append">("replace");

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [spec, setSpec] = useState<SketchBlueprintSpec | null>(null);

  // Interactive Paper Sketch Pad state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const draggingStrokeIdRef = useRef<string | null>(null);
  const dragLastPtRef = useRef<DrawnPoint | null>(null);
  const liveStrokeRef = useRef<DrawnPoint[]>([]);
  const [strokes, setStrokes] = useState<DrawnStroke[]>([]);
  const [selectedStrokeId, setSelectedStrokeId] = useState<string | null>(null);
  const [drawFlowTitle, setDrawFlowTitle] = useState("Paper Sketch Voice Flow");
  const [drawTool, setDrawTool] = useState<"pen" | "move" | "arrow">("pen");

  const diagram = useEditorStore((s) => s.diagram);
  const setName = useEditorStore((s) => s.setName);
  const setNodes = useEditorStore((s) => s.setNodes);
  const setEdges = useEditorStore((s) => s.setEdges);
  const setCallConfig = useEditorStore((s) => s.setCallConfig);
  const commitSnapshot = useEditorStore((s) => s.commitSnapshot);

  useEffect(() => {
    if (!isOpen) return;
    aiApi
      .getStatus()
      .then((res) => {
        const hasServer = Boolean(res?.providers?.gemini || res?.providers?.openai);
        setServerHasVision(hasServer);
        if (hasServer && !window.localStorage.getItem(VISION_KEY_STORAGE)) {
          setProvider("server");
        }
      })
      .catch(() => setServerHasVision(false));
  }, [isOpen]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(VISION_PROVIDER_STORAGE, provider);
    }
  }, [provider]);

  const redrawSketchCanvas = (extraPoints?: DrawnPoint[]) => {
    const canvas = canvasRef.current;
    if (!canvas || inputMode !== "draw") return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      return;
    }
    if (!ctx) return;

    // Crisp architectural paper background with visible dot grid
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#94a3b8";
    for (let x = 20; x < canvas.width; x += 24) {
      for (let y = 20; y < canvas.height; y += 24) {
        ctx.fillRect(x, y, 1.6, 1.6);
      }
    }

    if (strokes.length === 0 && (!extraPoints || extraPoints.length === 0)) {
      ctx.fillStyle = "#64748b";
      ctx.font = "600 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        "Draw boxes, ovals, diamonds & arrows here with mouse/touch — or use quick shape buttons above!",
        canvas.width / 2,
        canvas.height / 2
      );
    }

    const drawPolyline = (
      pts: DrawnPoint[],
      label?: string,
      color = "#0f172a",
      isSelected = false
    ) => {
      if (pts.length < 2) return;
      const minX = Math.min(...pts.map((p) => p.x));
      const maxX = Math.max(...pts.map((p) => p.x));
      const minY = Math.min(...pts.map((p) => p.y));
      const maxY = Math.max(...pts.map((p) => p.y));

      if (isSelected) {
        ctx!.save();
        ctx!.strokeStyle = "#0284c7";
        ctx!.lineWidth = 1.6;
        ctx!.setLineDash([5, 4]);
        ctx!.strokeRect(minX - 8, minY - 8, Math.max(16, maxX - minX + 16), Math.max(16, maxY - minY + 16));
        ctx!.restore();
      }

      ctx!.strokeStyle = isSelected ? "#0369a1" : color;
      ctx!.lineWidth = isSelected ? 3.2 : 2.8;
      ctx!.lineCap = "round";
      ctx!.lineJoin = "round";
      ctx!.beginPath();
      ctx!.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx!.lineTo(pts[i].x, pts[i].y);
      }
      ctx!.stroke();

      if (label) {
        ctx!.fillStyle = "#c00000";
        ctx!.font = "bold 12px sans-serif";
        ctx!.textAlign = "center";
        ctx!.fillText(label, (minX + maxX) / 2, (minY + maxY) / 2 + 4);
      }
    };

    strokes.forEach((s) => drawPolyline(s.points, s.label, "#0f172a", s.id === selectedStrokeId));
    if (extraPoints && extraPoints.length > 1) {
      drawPolyline(extraPoints, undefined, drawTool === "arrow" ? "#0284c7" : "#0f172a", false);
    }
  };

  useEffect(() => {
    redrawSketchCanvas();
  }, [strokes, selectedStrokeId, inputMode, isOpen, drawTool]);

  if (!isOpen) return null;

  const handleFileSelected = async (file?: File) => {
    if (!file) return;
    setErrorMsg(null);
    setSpec(null);
    try {
      const url = await preprocessPaperImage(file, enhanceContrast);
      setImageDataUrl(url);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to load selected image.");
    }
  };

  const handleAnalyzePhoto = async () => {
    if (!imageDataUrl) return;
    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      if (typeof window !== "undefined" && apiKey.trim()) {
        window.localStorage.setItem(VISION_KEY_STORAGE, apiKey.trim());
      }
      const extracted = await analyzePaperSketchImage({
        imageDataUrl,
        provider,
        apiKey,
        contextHint,
      });
      setSpec(extracted);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to analyze sketch image.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleConvertDrawnStrokes = async (useVisionIfAvailable: boolean) => {
    setErrorMsg(null);
    if (strokes.length === 0) {
      setErrorMsg("Draw boxes, circles/ovals, diamonds, and connecting arrows first.");
      return;
    }

    if (useVisionIfAvailable && (provider === "server" ? serverHasVision : Boolean(apiKey.trim()))) {
      const canvas = canvasRef.current;
      if (canvas) {
        setIsAnalyzing(true);
        try {
          const dataUrl = canvas.toDataURL("image/png");
          const extracted = await analyzePaperSketchImage({
            imageDataUrl: dataUrl,
            provider,
            apiKey,
            contextHint: contextHint || drawFlowTitle,
          });
          setSpec(extracted);
          return;
        } catch (err: any) {
          setErrorMsg(err?.message || "Vision recognition failed; switched to local geometry recognizer.");
        } finally {
          setIsAnalyzing(false);
        }
      }
    }

    try {
      const localSpec = convertDrawnStrokesToSpec(strokes, drawFlowTitle);
      setSpec(localSpec);
    } catch (err: any) {
      setErrorMsg(err?.message || "Could not parse strokes.");
    }
  };

  const handleApplyToCanvas = () => {
    if (!spec) return;
    const output = buildHighClassDiagramFromSpec(spec, direction);

    if (insertMode === "replace" || !diagram) {
      setName(output.name);
      setNodes(output.nodes);
      setEdges(output.edges);
      setCallConfig(output.callConfig);
      useTranscriptStore
        .getState()
        .syncFromDiagram(diagram?.id || `sketch_${Date.now()}`, output.name, output.callConfig);
    } else {
      const maxX = diagram.nodes.reduce((max, n) => Math.max(max, n.position.x + (n.data.width || 220)), 0);
      const offsetX = maxX + 120;
      const stamp = Date.now().toString(36);
      const idMap = new Map<string, string>();
      const shiftedNodes = output.nodes.map((n) => {
        const nextId = `${n.id}_${stamp}`;
        idMap.set(n.id, nextId);
        return {
          ...n,
          id: nextId,
          position: { x: n.position.x + offsetX, y: n.position.y },
        };
      });
      const shiftedEdges = output.edges.map((e, i) => ({
        ...e,
        id: `sk_app_${i}_${stamp}`,
        source: idMap.get(e.source) || e.source,
        target: idMap.get(e.target) || e.target,
      }));
      setNodes([...diagram.nodes, ...shiftedNodes]);
      setEdges([...diagram.edges, ...shiftedEdges]);
    }

    commitSnapshot();
    onClose();
  };

  const getCanvasPoint = (clientX: number, clientY: number): DrawnPoint => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || canvas.width;
    const h = rect.height || canvas.height;
    return {
      x: ((clientX - rect.left) * canvas.width) / w,
      y: ((clientY - rect.top) * canvas.height) / h,
    };
  };

  const findStrokeAtPoint = (pt: DrawnPoint): DrawnStroke | null => {
    for (let i = strokes.length - 1; i >= 0; i--) {
      const s = strokes[i];
      if (!s.points.length) continue;
      const minX = Math.min(...s.points.map((p) => p.x)) - 12;
      const maxX = Math.max(...s.points.map((p) => p.x)) + 12;
      const minY = Math.min(...s.points.map((p) => p.y)) - 12;
      const maxY = Math.max(...s.points.map((p) => p.y)) + 12;
      if (pt.x >= minX && pt.x <= maxX && pt.y >= minY && pt.y <= maxY) {
        return s;
      }
    }
    return null;
  };

  const selectedStroke =
    strokes.find((s) => s.id === selectedStrokeId) ||
    strokes[strokes.length - 1] ||
    null;

  const updateSelectedStrokeLabel = (nextLabel: string) => {
    if (!selectedStroke) return;
    const targetId = selectedStroke.id;
    setSelectedStrokeId(targetId);
    setStrokes((prev) =>
      prev.map((s) => (s.id === targetId ? { ...s, label: nextLabel } : s))
    );
  };

  const finishActiveStroke = () => {
    draggingStrokeIdRef.current = null;
    dragLastPtRef.current = null;
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const pts = liveStrokeRef.current;
    liveStrokeRef.current = [];
    if (pts.length >= 2) {
      const newId = `st_${Date.now()}_${strokes.length}`;
      setStrokes((prev) => [...prev, { id: newId, points: pts }]);
      setSelectedStrokeId(newId);
    }
  };

  const handleStartCanvasInteraction = (clientX: number, clientY: number) => {
    const pt = getCanvasPoint(clientX, clientY);
    if (drawTool === "move") {
      const hit = findStrokeAtPoint(pt);
      if (hit) {
        setSelectedStrokeId(hit.id);
        draggingStrokeIdRef.current = hit.id;
        dragLastPtRef.current = pt;
      } else {
        setSelectedStrokeId(null);
      }
      return;
    }
    isDrawingRef.current = true;
    liveStrokeRef.current = [pt];
    redrawSketchCanvas(liveStrokeRef.current);
  };

  const handleMoveCanvasInteraction = (clientX: number, clientY: number) => {
    const pt = getCanvasPoint(clientX, clientY);
    if (drawTool === "move" && draggingStrokeIdRef.current && dragLastPtRef.current) {
      const dx = pt.x - dragLastPtRef.current.x;
      const dy = pt.y - dragLastPtRef.current.y;
      dragLastPtRef.current = pt;
      const dragId = draggingStrokeIdRef.current;
      setStrokes((prev) =>
        prev.map((s) =>
          s.id === dragId
            ? { ...s, points: s.points.map((p) => ({ x: p.x + dx, y: p.y + dy })) }
            : s
        )
      );
      return;
    }
    if (!isDrawingRef.current) return;
    liveStrokeRef.current = [...liveStrokeRef.current, pt];
    redrawSketchCanvas(liveStrokeRef.current);
  };

  const addQuickStamp = (kind: "pill" | "box" | "decision" | "arrow") => {
    const idx = strokes.length;
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const cx = 130 + col * 240;
    const cy = 95 + row * 110;
    let pts: DrawnPoint[] = [];
    let label = "";

    if (kind === "pill") {
      label = idx === 0 ? "1. Start" : "End";
      for (let a = 0; a <= 16; a++) {
        const theta = (a / 16) * Math.PI * 2;
        pts.push({ x: cx + Math.cos(theta) * 58, y: cy + Math.sin(theta) * 28 });
      }
    } else if (kind === "box") {
      label = `Step ${idx + 1}`;
      pts = [
        { x: cx - 60, y: cy - 32 },
        { x: cx + 60, y: cy - 32 },
        { x: cx + 60, y: cy + 32 },
        { x: cx - 60, y: cy + 32 },
        { x: cx - 60, y: cy - 32 },
      ];
    } else if (kind === "decision") {
      label = "Valid?";
      pts = [
        { x: cx, y: cy - 44 },
        { x: cx + 56, y: cy },
        { x: cx, y: cy + 44 },
        { x: cx - 56, y: cy },
        { x: cx, y: cy - 44 },
      ];
    } else {
      const prev = strokes[strokes.length - 1];
      const nextCx = cx;
      const prevCx = prev
        ? prev.points.reduce((sum, p) => sum + p.x, 0) / prev.points.length
        : cx - 180;
      const prevCy = prev
        ? prev.points.reduce((sum, p) => sum + p.y, 0) / prev.points.length
        : cy;
      pts = [
        { x: prevCx + 45, y: prevCy },
        { x: nextCx - 20, y: prevCy },
      ];
      label = "Next";
    }

    const newId = `stamp_${Date.now()}_${strokes.length}`;
    setStrokes((prev) => [...prev, { id: newId, points: pts, label }]);
    setSelectedStrokeId(newId);
    setDrawTool("move");
  };

  const loadSampleSketch = () => {
    setDrawFlowTitle("Customer Support Sketch");
    setStrokes([
      {
        id: "smp_1",
        label: "1. Call In",
        points: Array.from({ length: 17 }, (_, a) => {
          const th = (a / 16) * Math.PI * 2;
          return { x: 105 + Math.cos(th) * 52, y: 135 + Math.sin(th) * 28 };
        }),
      },
      {
        id: "smp_e1",
        label: "SIP",
        points: [
          { x: 158, y: 135 },
          { x: 245, y: 135 },
        ],
      },
      {
        id: "smp_2",
        label: "AI Sales?",
        points: [
          { x: 305, y: 85 },
          { x: 365, y: 135 },
          { x: 305, y: 185 },
          { x: 245, y: 135 },
          { x: 305, y: 85 },
        ],
      },
      {
        id: "smp_e2",
        label: "Yes",
        points: [
          { x: 365, y: 120 },
          { x: 475, y: 85 },
        ],
      },
      {
        id: "smp_3",
        label: "2. Sales FAQ",
        points: [
          { x: 475, y: 48 },
          { x: 615, y: 48 },
          { x: 615, y: 112 },
          { x: 475, y: 112 },
          { x: 475, y: 48 },
        ],
      },
      {
        id: "smp_e3",
        label: "No",
        points: [
          { x: 365, y: 150 },
          { x: 475, y: 205 },
        ],
      },
      {
        id: "smp_4",
        label: "Human Agent",
        points: [
          { x: 475, y: 175 },
          { x: 615, y: 175 },
          { x: 615, y: 235 },
          { x: 475, y: 235 },
          { x: 475, y: 175 },
        ],
      },
    ]);
    setSelectedStrokeId("smp_1");
    setDrawTool("move");
    setErrorMsg(null);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-[#232c3d] bg-[#0d111a] shadow-2xl overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#232c3d] bg-[#0a0d15]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#c00000] to-[#ff4040] text-lg shadow-lg shadow-[#c00000]/30">
              📸
            </div>
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                Paper Sketch → High-Class Flowchart Studio
                <span className="rounded-full bg-[#c00000]/20 border border-[#c00000]/50 px-2 py-0.5 text-[10px] font-bold text-[#ff9999]">
                  Vision AI + Sketch Pad
                </span>
              </h2>
              <p className="text-xs text-[#94a3b8]">
                Upload a hand-drawn paper/whiteboard diagram or sketch live to generate an executive diagram + synced Call CX
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#858591] hover:bg-[#1e2636] hover:text-white transition cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Input Source Mode Tabs & Vision Engine Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-[#232c3d] bg-[#151b27] p-1">
              <button
                type="button"
                onClick={() => setInputMode("photo")}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  inputMode === "photo" ? "bg-[#c00000] text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                📷 Upload Paper Photo
              </button>
              <button
                type="button"
                onClick={() => setInputMode("draw")}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  inputMode === "draw" ? "bg-[#c00000] text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                ✏️ Draw on Sketch Pad
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="text-[11px] font-semibold text-slate-400">Vision Engine:</label>
              <select
                aria-label="Vision Provider"
                value={provider}
                onChange={(e) => setProvider(e.target.value as any)}
                className="rounded-lg border border-[#232c3d] bg-[#151b27] px-2.5 py-1.5 text-xs font-semibold text-slate-200 focus:border-[#c00000] focus:outline-none"
              >
                <option value="gemini">✨ Gemini 2.5 Flash Vision</option>
                <option value="openai">🧠 OpenAI GPT-4o Vision</option>
                <option value="server">
                  ☁️ Server AI {serverHasVision ? "(Ready)" : "(Needs .env key)"}
                </option>
              </select>

              {provider !== "server" && (
                <input
                  type="password"
                  aria-label="Vision API Key"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={provider === "gemini" ? "Paste Gemini API Key..." : "Paste OpenAI API Key..."}
                  className="w-48 rounded-lg border border-[#232c3d] bg-[#151b27] px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
              )}
            </div>
          </div>

          {inputMode === "photo" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Dropzone / Upload */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleFileSelected(e.dataTransfer.files?.[0]);
                }}
                className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#2d384d] bg-[#111622] p-5 text-center gap-3 min-h-[210px]"
              >
                {imageDataUrl ? (
                  <div className="w-full space-y-2">
                    <img
                      src={imageDataUrl}
                      alt="Uploaded paper sketch"
                      className="max-h-44 w-full object-contain rounded-lg border border-[#232c3d] bg-black/40"
                    />
                    <div className="flex items-center justify-between text-[11px]">
                      <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={enhanceContrast}
                          onChange={(e) => setEnhanceContrast(e.target.checked)}
                        />
                        <span>Paper contrast boost</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setImageDataUrl("");
                          setSpec(null);
                        }}
                        className="text-rose-400 hover:underline font-semibold cursor-pointer"
                      >
                        ✕ Clear Image
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <span className="text-3xl">📄</span>
                    <div className="text-xs font-semibold text-slate-200">
                      Drop your hand-drawn paper photo or whiteboard image here
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Supports pen/pencil sketches, arrows, diamonds, Hindi/Hinglish/English labels (JPG, PNG, WebP)
                    </p>
                    <label className="rounded-lg bg-[#c00000] hover:bg-[#a00000] px-4 py-2 text-xs font-bold text-white cursor-pointer transition">
                      📷 Choose Photo / Camera
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => void handleFileSelected(e.target.files?.[0])}
                      />
                    </label>
                  </>
                )}
              </div>

              {/* Photo Instructions + Hint + Trigger */}
              <div className="flex flex-col justify-between rounded-xl border border-[#232c3d] bg-[#111622] p-4 space-y-3">
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-sky-400">
                    Optional Context / Handwriting Hint
                  </label>
                  <textarea
                    rows={3}
                    value={contextHint}
                    onChange={(e) => setContextHint(e.target.value)}
                    placeholder="Optional: e.g. 'Hero MotoCorp dealership sales bot with Pin Code API, exchange flow, and VIDA router' — helps clarify messy handwriting!"
                    className="w-full rounded-lg border border-[#232c3d] bg-[#0a0d15] p-2.5 text-xs text-white placeholder-slate-500 focus:border-[#c00000] focus:outline-none"
                  />
                  <div className="rounded-lg border border-sky-900/40 bg-sky-950/20 p-2.5 text-[11px] text-sky-200/90 space-y-1">
                    <div className="font-bold">✨ High-Class Conversion Includes:</div>
                    <div>• Auto shapes: Start/End Pills, Decision Diamonds, API Blocks, DBs</div>
                    <div>• Clean Dagre auto-layout with color-coded animated paths</div>
                    <div>• Synchronized interactive Call CX conversation script</div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!imageDataUrl || isAnalyzing}
                  onClick={handleAnalyzePhoto}
                  className="w-full rounded-lg bg-gradient-to-r from-[#c00000] to-[#e11d48] hover:opacity-95 disabled:opacity-40 py-2.5 text-xs font-bold text-white shadow-lg transition cursor-pointer"
                >
                  {isAnalyzing ? "⏳ Reading Paper Sketch & Synthesizing..." : "✨ Convert Paper Sketch to High-Class Flow"}
                </button>
              </div>
            </div>
          ) : (
            /* Tab 2: Live Draw on Sketch Pad */
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={drawFlowTitle}
                  onChange={(e) => setDrawFlowTitle(e.target.value)}
                  placeholder="Diagram title..."
                  className="rounded-lg border border-[#232c3d] bg-[#151b27] px-3 py-1.5 text-xs font-semibold text-white w-52"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDrawTool("move")}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                      drawTool === "move"
                        ? "border-sky-400 bg-sky-600 text-white"
                        : "border-[#232c3d] bg-[#151b27] text-slate-300 hover:text-white"
                    }`}
                    title="Select, Drag & Move any shape on the Sketch Pad"
                  >
                    ✋ Move / Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawTool("pen")}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                      drawTool === "pen"
                        ? "border-[#c00000] bg-[#c00000] text-white"
                        : "border-[#232c3d] bg-[#151b27] text-slate-300 hover:text-white"
                    }`}
                  >
                    ✏️ Draw
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawTool("arrow")}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                      drawTool === "arrow"
                        ? "border-sky-500 bg-sky-700 text-white"
                        : "border-[#232c3d] bg-[#151b27] text-slate-300 hover:text-white"
                    }`}
                  >
                    ➔ Arrow
                  </button>
                  <button
                    type="button"
                    onClick={() => addQuickStamp("pill")}
                    className="rounded-lg border border-sky-700/60 bg-sky-950/40 px-2 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-900/50 cursor-pointer"
                  >
                    + Pill
                  </button>
                  <button
                    type="button"
                    onClick={() => addQuickStamp("box")}
                    className="rounded-lg border border-blue-700/60 bg-blue-950/40 px-2 py-1 text-[11px] font-semibold text-blue-200 hover:bg-blue-900/50 cursor-pointer"
                  >
                    + Box
                  </button>
                  <button
                    type="button"
                    onClick={() => addQuickStamp("decision")}
                    className="rounded-lg border border-amber-700/60 bg-amber-950/40 px-2 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-900/50 cursor-pointer"
                  >
                    + Diamond
                  </button>
                  <button
                    type="button"
                    onClick={loadSampleSketch}
                    className="rounded-lg border border-emerald-700/60 bg-emerald-950/40 px-2 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-900/50 cursor-pointer"
                  >
                    ✨ Sample Sketch
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    aria-label="Selected Shape Text"
                    value={selectedStroke?.label ?? ""}
                    onChange={(e) => updateSelectedStrokeLabel(e.target.value)}
                    disabled={!selectedStroke}
                    placeholder={selectedStroke ? "Type text inside shape..." : "Select or add a shape first..."}
                    className="rounded-lg border border-[#232c3d] bg-[#151b27] px-2.5 py-1.5 text-xs text-white w-48 focus:border-sky-500 focus:outline-none disabled:opacity-50"
                  />
                  {selectedStroke && (
                    <button
                      type="button"
                      onClick={() => {
                        const delId = selectedStroke.id;
                        setStrokes((prev) => prev.filter((s) => s.id !== delId));
                        setSelectedStrokeId(null);
                      }}
                      className="rounded-lg border border-rose-800/60 bg-rose-950/40 px-2 py-1.5 text-xs text-rose-300 hover:bg-rose-900/50 cursor-pointer"
                      title="Delete selected shape"
                    >
                      🗑️
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setStrokes((prev) => prev.slice(0, -1));
                      setSelectedStrokeId(null);
                    }}
                    className="rounded-lg border border-[#232c3d] bg-[#151b27] px-2.5 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
                  >
                    ↶ Undo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStrokes([]);
                      setSelectedStrokeId(null);
                      setSpec(null);
                    }}
                    className="rounded-lg border border-rose-900/60 bg-rose-950/40 px-2.5 py-1.5 text-xs text-rose-300 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <canvas
                ref={canvasRef}
                width={760}
                height={270}
                onMouseDown={(e) => {
                  if (e.button !== 0) return;
                  handleStartCanvasInteraction(e.clientX, e.clientY);
                }}
                onMouseMove={(e) => {
                  handleMoveCanvasInteraction(e.clientX, e.clientY);
                }}
                onMouseUp={finishActiveStroke}
                onMouseLeave={finishActiveStroke}
                onTouchStart={(e) => {
                  const t = e.touches[0];
                  if (!t) return;
                  handleStartCanvasInteraction(t.clientX, t.clientY);
                }}
                onTouchMove={(e) => {
                  const t = e.touches[0];
                  if (!t) return;
                  handleMoveCanvasInteraction(t.clientX, t.clientY);
                }}
                onTouchEnd={finishActiveStroke}
                className={`w-full h-[270px] rounded-xl border-2 border-[#334155] bg-[#f8fafc] touch-none shadow-inner block ${
                  drawTool === "move" ? "cursor-move" : "cursor-crosshair"
                }`}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>
                  💡 Tip: Use <strong>✋ Move / Edit</strong> to drag any shape &amp; edit its text live, or switch to <strong>✏️ Draw / ➔ Arrow</strong> to sketch freehand.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleConvertDrawnStrokes(false)}
                    className="rounded-lg border border-emerald-600/60 bg-emerald-950/50 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-900/60 cursor-pointer"
                  >
                    ⚡ Recognize Shapes Offline ({strokes.length} strokes)
                  </button>
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => void handleConvertDrawnStrokes(true)}
                    className="rounded-lg bg-[#c00000] hover:bg-[#a00000] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                  >
                    {isAnalyzing ? "Analyzing..." : "✨ Convert with Vision AI"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-rose-800/70 bg-rose-950/40 px-4 py-2.5 text-xs text-rose-200">
              ⚠️ {errorMsg}
            </div>
          )}

          {/* Extracted Blueprint Review & Fine-Tuning Editor */}
          {spec && (
            <div className="rounded-xl border border-emerald-700/50 bg-[#0b1220] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1e293b] pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-base">🎯</span>
                  <input
                    type="text"
                    aria-label="Extracted Flow Title"
                    value={spec.name}
                    onChange={(e) => setSpec({ ...spec, name: e.target.value })}
                    className="rounded-lg border border-[#2d384d] bg-[#111827] px-2.5 py-1 text-xs font-bold text-white w-72"
                  />
                </div>
                <span className="rounded-full bg-emerald-950/60 border border-emerald-700/60 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-300">
                  {spec.nodes.length} Blocks • {spec.edges.length} Connectors • Auto Call CX Ready
                </span>
              </div>

              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {spec.nodes.map((node, idx) => (
                  <div
                    key={node.id}
                    className="grid grid-cols-12 gap-1.5 items-center rounded-lg border border-[#1e293b] bg-[#111827]/70 p-1.5 text-xs"
                  >
                    <input
                      value={node.icon || "✨"}
                      onChange={(e) => {
                        const next = [...spec.nodes];
                        next[idx] = { ...node, icon: e.target.value };
                        setSpec({ ...spec, nodes: next });
                      }}
                      className="col-span-1 rounded bg-[#0a0d15] border border-[#232c3d] px-1 py-1 text-center text-xs"
                      title="Icon"
                    />
                    <select
                      value={node.kind || "card"}
                      onChange={(e) => {
                        const next = [...spec.nodes];
                        next[idx] = { ...node, kind: e.target.value as NodeKind };
                        setSpec({ ...spec, nodes: next });
                      }}
                      className="col-span-3 rounded bg-[#0a0d15] border border-[#232c3d] px-1.5 py-1 text-[11px] text-slate-200"
                    >
                      {KIND_OPTIONS.map((k) => (
                        <option key={k.value} value={k.value}>
                          {k.label}
                        </option>
                      ))}
                    </select>
                    <input
                      value={node.title}
                      onChange={(e) => {
                        const next = [...spec.nodes];
                        next[idx] = { ...node, title: e.target.value };
                        setSpec({ ...spec, nodes: next });
                      }}
                      className="col-span-3 rounded bg-[#0a0d15] border border-[#232c3d] px-2 py-1 text-xs font-semibold text-white"
                      placeholder="Block title"
                    />
                    <input
                      value={node.subtitle || ""}
                      onChange={(e) => {
                        const next = [...spec.nodes];
                        next[idx] = { ...node, subtitle: e.target.value };
                        setSpec({ ...spec, nodes: next });
                      }}
                      className="col-span-3 rounded bg-[#0a0d15] border border-[#232c3d] px-2 py-1 text-[11px] text-slate-300"
                      placeholder="Subtitle / details"
                    />
                    <select
                      value={node.accent || "blue"}
                      onChange={(e) => {
                        const next = [...spec.nodes];
                        next[idx] = { ...node, accent: e.target.value as Accent };
                        setSpec({ ...spec, nodes: next });
                      }}
                      className="col-span-1 rounded bg-[#0a0d15] border border-[#232c3d] px-1 py-1 text-[10px] text-slate-300"
                    >
                      {ACCENT_OPTIONS.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const remaining = spec.nodes.filter((_, i) => i !== idx);
                        const remIds = new Set(remaining.map((r) => r.id));
                        setSpec({
                          ...spec,
                          nodes: remaining,
                          edges: spec.edges.filter((ed) => remIds.has(ed.source) && remIds.has(ed.target)),
                        });
                      }}
                      className="col-span-1 text-center text-slate-500 hover:text-rose-400 cursor-pointer"
                      title="Remove step"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              {/* Layout & Placement */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="flex rounded-lg border border-[#232c3d] bg-[#151b27] p-1">
                  <button
                    type="button"
                    onClick={() => setDirection("LR")}
                    className={`flex-1 rounded py-1 text-xs font-semibold ${
                      direction === "LR" ? "bg-sky-600 text-white" : "text-slate-400"
                    }`}
                  >
                    Horizontal (Left → Right)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirection("TB")}
                    className={`flex-1 rounded py-1 text-xs font-semibold ${
                      direction === "TB" ? "bg-sky-600 text-white" : "text-slate-400"
                    }`}
                  >
                    Vertical (Top ↓ Down)
                  </button>
                </div>

                <div className="flex rounded-lg border border-[#232c3d] bg-[#151b27] p-1">
                  <button
                    type="button"
                    onClick={() => setInsertMode("replace")}
                    className={`flex-1 rounded py-1 text-xs font-semibold ${
                      insertMode === "replace" ? "bg-[#c00000] text-white" : "text-slate-400"
                    }`}
                  >
                    Replace Canvas
                  </button>
                  <button
                    type="button"
                    onClick={() => setInsertMode("append")}
                    className={`flex-1 rounded py-1 text-xs font-semibold ${
                      insertMode === "append" ? "bg-[#c00000] text-white" : "text-slate-400"
                    }`}
                  >
                    + Append to Flow
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-[#232c3d] bg-[#0a0d15]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#232c3d] bg-[#151b27] px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
          >
            Cancel
          </button>

          {spec && (
            <button
              type="button"
              disabled={spec.nodes.length === 0}
              onClick={handleApplyToCanvas}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 px-5 py-2 text-xs font-bold text-white shadow-lg shadow-emerald-600/30 transition cursor-pointer"
            >
              <span>✓</span>
              <span>Build High-Class Flowchart + Sync Call CX</span>
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
