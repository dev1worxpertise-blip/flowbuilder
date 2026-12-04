import { applyAutoLayout, type LayoutDirection } from "./autoLayout";
import { aiApi } from "./api";
import type {
  Accent,
  CallScenario,
  DiagramCallConfig,
  FlowEdge,
  FlowNode,
  NodeKind,
  TranscriptMessage,
} from "../types";

export type EdgeTone = "positive" | "negative" | "warning" | "neutral";

export interface SketchNodeSpec {
  id: string;
  title: string;
  subtitle?: string;
  kind?: NodeKind;
  accent?: Accent;
  icon?: string;
  metric?: string;
  callRole?: TranscriptMessage["sender"];
  callDialog?: string;
}

export interface SketchEdgeSpec {
  source: string;
  target: string;
  label?: string;
  tone?: EdgeTone;
}

export interface SketchBlueprintSpec {
  name: string;
  description?: string;
  caller?: {
    name?: string;
    phone?: string;
    tier?: string;
  };
  nodes: SketchNodeSpec[];
  edges: SketchEdgeSpec[];
}

export interface HighClassFlowOutput {
  name: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
  callConfig: DiagramCallConfig;
  summary: {
    nodeCount: number;
    edgeCount: number;
    decisionCount: number;
  };
}

export interface DrawnPoint {
  x: number;
  y: number;
}

export interface DrawnStroke {
  id: string;
  points: DrawnPoint[];
  label?: string;
}

export const SKETCH_VISION_PROMPT = `You are a Principal Systems Architect converting a hand-drawn paper or whiteboard diagram into an executive-grade animated software/voicebot flowchart JSON.

Read EVERY handwritten block, oval, diamond, cylinder, arrow, and branch label carefully (supporting English, Hindi, Hinglish, and domain shorthand).

Return ONLY raw valid JSON matching this schema (no markdown fences):
{
  "name": "Concise Professional Diagram Title",
  "description": "One-sentence architecture or call flow summary",
  "caller": { "name": "Caller or User Name", "phone": "+91 72900 80900", "tier": "AI Flow" },
  "nodes": [
    {
      "id": "n1",
      "title": "1. Concise Step Title",
      "subtitle": "Technical or business action detail",
      "kind": "pill | card | decision | database | predefined | document | manualinput | process",
      "accent": "blue | green | amber | crimson | pink | neutral | purple",
      "icon": "single emoji like 🤖, 🎙️, 📋, 🔐, 💳, ✅, 📞, 🏥",
      "metric": "short badge like <120ms, 99.9% SLA, API Sync, Gate",
      "callRole": "system | bot | customer | agent",
      "callDialog": "Realistic 1-sentence spoken dialog or system log event for this exact step"
    }
  ],
  "edges": [
    {
      "source": "n1",
      "target": "n2",
      "label": "Optional branch text like Yes, No, Approved, VIP",
      "tone": "positive | negative | warning | neutral"
    }
  ]
}

Rules:
- Use "pill" for start/end rounded ovals, "decision" for diamond branches/if-else, "database" for DB/storage cylinders, "predefined" for external API/webhooks, "document" for PDF/FAQ/reports, and "card" or "process" for regular steps.
- Clean up handwriting typos into crisp executive wording while staying 100% faithful to the user's paper sketch.
- Connect every arrow accurately from source id to target id.`;

const NODE_DIMENSIONS: Record<NodeKind, { width: number; height: number }> = {
  card: { width: 224, height: 90 },
  decision: { width: 145, height: 145 },
  pill: { width: 190, height: 58 },
  label: { width: 180, height: 48 },
  note: { width: 210, height: 110 },
  group: { width: 420, height: 280 },
  process: { width: 205, height: 80 },
  io: { width: 195, height: 78 },
  database: { width: 195, height: 86 },
  document: { width: 195, height: 82 },
  multidoc: { width: 195, height: 86 },
  predefined: { width: 205, height: 82 },
  preparation: { width: 200, height: 78 },
  connector: { width: 72, height: 72 },
  manualinput: { width: 195, height: 78 },
  delay: { width: 185, height: 76 },
  manualop: { width: 195, height: 78 },
  offpage: { width: 140, height: 82 },
};

const VALID_KINDS = new Set<string>(Object.keys(NODE_DIMENSIONS));
const VALID_ACCENTS = new Set<string>([
  "neutral",
  "green",
  "pink",
  "blue",
  "amber",
  "crimson",
  "purple",
]);

function toneColor(tone?: EdgeTone, label?: string): string {
  if (tone === "positive") return "#10b981";
  if (tone === "negative") return "#f43f5e";
  if (tone === "warning") return "#f59e0b";
  if (tone === "neutral") return "#60a5fa";

  const l = (label || "").toLowerCase();
  if (/no|fail|reject|deny|error|block|critical|false/.test(l)) return "#f43f5e";
  if (/yes|pass|approv|ok|success|true|valid/.test(l)) return "#10b981";
  if (/wait|retry|warn|if|check|pending/.test(l)) return "#f59e0b";
  return "#60a5fa";
}

function inferNodeIcon(kind: NodeKind, title: string): string {
  const t = title.toLowerCase();
  if (/call|sip|phone|ivr|dial/.test(t)) return "📞";
  if (/ai|bot|agent|llm|advisor/.test(t)) return "🤖";
  if (/db|database|store|sql|ledger|log/.test(t)) return "🗄️";
  if (/api|webhook|rest|sync/.test(t)) return "🔌";
  if (/pay|cash|finance|loan|emi|bill|price/.test(t)) return "💳";
  if (/user|customer|patient|lead/.test(t)) return "👤";
  if (/verify|auth|otp|2fa|lock|security/.test(t)) return "🔐";
  if (/alert|error|fail|block|fraud/.test(t)) return "🚨";
  if (kind === "pill") return "⚡";
  if (kind === "decision") return "🔀";
  if (kind === "document") return "📄";
  if (kind === "database") return "🗄️";
  return "✨";
}

/**
 * Strips optional markdown code blocks and parses the JSON payload returned by a Vision model.
 */
export function parseSketchJsonResponse(rawText: string): SketchBlueprintSpec {
  const stripped = rawText
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const firstBrace = stripped.indexOf("{");
  const lastBrace = stripped.lastIndexOf("}");
  const jsonSlice =
    firstBrace !== -1 && lastBrace > firstBrace
      ? stripped.slice(firstBrace, lastBrace + 1)
      : stripped;

  const parsed = JSON.parse(jsonSlice);
  if (!parsed || !Array.isArray(parsed.nodes) || parsed.nodes.length === 0) {
    throw new Error("Could not extract any diagram blocks from the sketch.");
  }

  return {
    name: String(parsed.name || "Hand-Drawn Sketch Flow"),
    description: parsed.description ? String(parsed.description) : undefined,
    caller: parsed.caller,
    nodes: parsed.nodes.map((n: any, idx: number) => ({
      id: String(n.id || `sk_${idx + 1}`),
      title: String(n.title || `Step ${idx + 1}`),
      subtitle: n.subtitle ? String(n.subtitle) : "",
      kind: VALID_KINDS.has(n.kind) ? (n.kind as NodeKind) : "card",
      accent: VALID_ACCENTS.has(n.accent) ? (n.accent as Accent) : "blue",
      icon: n.icon ? String(n.icon) : undefined,
      metric: n.metric ? String(n.metric) : undefined,
      callRole:
        n.callRole === "bot" ||
        n.callRole === "customer" ||
        n.callRole === "system" ||
        n.callRole === "agent"
          ? n.callRole
          : undefined,
      callDialog: n.callDialog ? String(n.callDialog) : undefined,
    })),
    edges: Array.isArray(parsed.edges)
      ? parsed.edges.map((e: any) => ({
          source: String(e.source),
          target: String(e.target),
          label: e.label ? String(e.label) : undefined,
          tone: e.tone,
        }))
      : [],
  };
}

/**
 * Converts a structured SketchBlueprintSpec into an executive-grade auto-laid-out
 * FlowBuilder diagram + synchronized Call CX scenario.
 */
export function buildHighClassDiagramFromSpec(
  spec: SketchBlueprintSpec,
  direction: LayoutDirection = "LR"
): HighClassFlowOutput {
  const usedIds = new Set<string>();
  const rawNodes: FlowNode[] = spec.nodes.map((n, idx) => {
    let safeId = n.id.trim() || `sk_${idx + 1}`;
    while (usedIds.has(safeId)) {
      safeId = `${safeId}_${idx + 1}`;
    }
    usedIds.add(safeId);

    const kind: NodeKind =
      n.kind && VALID_KINDS.has(n.kind)
        ? n.kind
        : idx === 0 || idx === spec.nodes.length - 1
          ? "pill"
          : "card";
    const dim = NODE_DIMENSIONS[kind];
    const accent: Accent =
      n.accent && VALID_ACCENTS.has(n.accent)
        ? n.accent
        : kind === "decision"
          ? "amber"
          : idx === 0
            ? "blue"
            : idx === spec.nodes.length - 1
              ? "green"
              : "blue";

    return {
      id: safeId,
      type: kind,
      position: { x: idx * 280, y: 200 },
      data: {
        title: n.title.trim() || `Step ${idx + 1}`,
        subtitle: (n.subtitle || "").trim() || (kind === "decision" ? "Branch condition" : "Automated workflow step"),
        accent,
        width: dim.width,
        height: dim.height,
        glow: true,
        healthStatus: "healthy",
        icon: n.icon || inferNodeIcon(kind, n.title),
        metric: n.metric || (kind === "decision" ? "Branch Gate" : idx === 0 ? "Trigger" : "99.9% SLA"),
      },
    };
  });

  const validNodeIds = new Set(rawNodes.map((n) => n.id));
  const rawEdges: FlowEdge[] = [];
  spec.edges.forEach((e, idx) => {
    if (!validNodeIds.has(e.source) || !validNodeIds.has(e.target) || e.source === e.target) {
      return;
    }
    rawEdges.push({
      id: `sk_edge_${idx}_${Date.now().toString(36)}`,
      source: e.source,
      target: e.target,
      type: "animated",
      data: {
        animation: "dots",
        color: toneColor(e.tone, e.label),
        speed: 3,
        lineStyle: "solid",
        path: "smoothstep",
        ...(e.label ? { label: e.label } : {}),
      },
    });
  });

  // Fallback linear chain if no edges were provided
  if (rawEdges.length === 0 && rawNodes.length > 1) {
    for (let i = 0; i < rawNodes.length - 1; i++) {
      rawEdges.push({
        id: `sk_edge_auto_${i}`,
        source: rawNodes[i].id,
        target: rawNodes[i + 1].id,
        type: "animated",
        data: {
          animation: "dots",
          color: "#60a5fa",
          speed: 3,
          lineStyle: "solid",
          path: "smoothstep",
        },
      });
    }
  }

  const { nodes: laidOutNodes, edges: laidOutEdges } = applyAutoLayout(rawNodes, rawEdges, direction);

  // Build synchronized Call CX scenario bound to exact node IDs
  const scenarioId = `sketch_sc_${Date.now().toString(36)}`;
  const messages: TranscriptMessage[] = spec.nodes.map((sn, idx) => {
    const node = laidOutNodes[idx];
    const sender: TranscriptMessage["sender"] =
      sn.callRole ||
      (node.type === "pill" || node.type === "database" || node.type === "predefined"
        ? "system"
        : idx % 2 === 1
          ? "bot"
          : "customer");
    const defaultText =
      sender === "system"
        ? `${node.data.title} executed (${node.data.subtitle || "Flow step synced"}).`
        : sender === "customer"
          ? `Proceeding with ${node.data.title.replace(/^\d+\.\s*/, "")}.`
          : `Now handling ${node.data.title.replace(/^\d+\.\s*/, "")} — ${node.data.subtitle || "step verified cleanly"}.`;

    return {
      id: `${scenarioId}_m${idx + 1}`,
      sender,
      text: sn.callDialog?.trim() || defaultText,
      ...(sender === "system" && node.data.metric ? { subtext: `SLA Telemetry: ${node.data.metric}` } : {}),
      timeOffset: `00:${(idx * 3 + 1).toString().padStart(2, "0")}`,
      targetNodeId: node.id,
      triggerNodeKeywords: [node.data.title.toLowerCase()],
      ...(sender === "customer" ? { latencyMs: 90 } : {}),
    };
  });

  const scenario: CallScenario = {
    id: scenarioId,
    name: `${spec.name} (Sketch Call CX)`,
    shortLabel: spec.name.slice(0, 22),
    icon: "✏️",
    description: spec.description || `Auto-generated Call CX flow from hand-drawn sketch: ${spec.name}`,
    caller: {
      name: spec.caller?.name?.trim() || "Customer",
      phone: spec.caller?.phone?.trim() || "+91 72900 80900",
      verified: true,
      tier: spec.caller?.tier?.trim() || "Sketch Flow",
    },
    messages,
  };

  return {
    name: spec.name,
    nodes: laidOutNodes,
    edges: laidOutEdges,
    callConfig: {
      selectedScenarioId: scenarioId,
      customScenarios: { [scenarioId]: scenario },
    },
    summary: {
      nodeCount: laidOutNodes.length,
      edgeCount: laidOutEdges.length,
      decisionCount: laidOutNodes.filter((n) => n.type === "decision").length,
    },
  };
}

/**
 * Classifies freehand strokes drawn on the interactive Sketch Pad into
 * geometric FlowBuilder shapes (pill, decision, card) + connecting arrows.
 */
export function convertDrawnStrokesToSpec(
  strokes: DrawnStroke[],
  diagramName = "Hand-Drawn Paper Flow"
): SketchBlueprintSpec {
  if (strokes.length === 0) {
    throw new Error("Draw at least 1 shape on the sketch pad first.");
  }

  interface ShapeBox {
    id: string;
    cx: number;
    cy: number;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    width: number;
    height: number;
    kind: NodeKind;
    label?: string;
  }

  const shapes: ShapeBox[] = [];
  const connectors: { start: DrawnPoint; end: DrawnPoint; label?: string }[] = [];

  strokes.forEach((stroke, idx) => {
    const pts = stroke.points;
    if (pts.length < 2) return;

    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const width = Math.max(1, maxX - minX);
    const height = Math.max(1, maxY - minY);
    const start = pts[0];
    const end = pts[pts.length - 1];
    const endToStart = Math.hypot(end.x - start.x, end.y - start.y);
    const diag = Math.hypot(width, height);

    // Closed stroke -> shape; open elongated stroke -> arrow connector
    const isClosed = endToStart < diag * 0.42 || (pts.length > 10 && Math.min(width, height) > 28 && endToStart < diag * 0.65);

    if (!isClosed) {
      connectors.push({ start, end, label: stroke.label });
      return;
    }

    // Heuristic: compare bounding-box mid-edge density vs corners for diamond vs rectangle vs oval
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    let cornerHits = 0;
    let midEdgeHits = 0;
    for (const p of pts) {
      const nx = Math.abs(p.x - cx) / (width / 2);
      const ny = Math.abs(p.y - cy) / (height / 2);
      if (nx > 0.65 && ny > 0.65) cornerHits++;
      if ((nx > 0.78 && ny < 0.28) || (ny > 0.78 && nx < 0.28)) midEdgeHits++;
    }

    let kind: NodeKind = "card";
    const aspect = width / height;
    if (midEdgeHits > cornerHits * 1.4 && aspect > 0.65 && aspect < 1.55) {
      kind = "decision";
    } else if (cornerHits < pts.length * 0.08 && (aspect > 1.55 || aspect < 1.25)) {
      kind = "pill";
    }

    shapes.push({
      id: `draw_${idx + 1}`,
      cx,
      cy,
      minX,
      maxX,
      minY,
      maxY,
      width,
      height,
      kind,
      label: stroke.label,
    });
  });

  if (shapes.length === 0) {
    throw new Error("No closed shapes detected. Draw boxes, circles, or diamonds first.");
  }

  // Sort left-to-right (primary) then top-to-bottom for clean numbering
  shapes.sort((a, b) => (Math.abs(a.cx - b.cx) > 70 ? a.cx - b.cx : a.cy - b.cy));

  const nearestShape = (pt: DrawnPoint): ShapeBox | null => {
    let best: ShapeBox | null = null;
    let bestDist = Infinity;
    for (const s of shapes) {
      const dist = Math.hypot(pt.x - s.cx, pt.y - s.cy) - Math.min(s.width, s.height) * 0.35;
      if (dist < bestDist) {
        bestDist = dist;
        best = s;
      }
    }
    return bestDist < 190 ? best : null;
  };

  const nodes: SketchNodeSpec[] = shapes.map((s, idx) => ({
    id: s.id,
    title:
      s.label?.trim() ||
      (s.kind === "decision"
        ? `Decision ${idx + 1}?`
        : idx === 0
          ? "1. Start Trigger"
          : idx === shapes.length - 1
            ? `${idx + 1}. End / Output`
            : `${idx + 1}. Process Step`),
    subtitle:
      s.kind === "decision"
        ? "Evaluated branch condition"
        : s.kind === "pill"
          ? idx === 0
            ? "Workflow entry point"
            : "Completed state"
          : "Converted from hand-drawn sketch",
    kind: s.kind,
    accent:
      s.kind === "decision"
        ? "amber"
        : idx === 0
          ? "blue"
          : idx === shapes.length - 1
            ? "green"
            : "blue",
  }));

  const edges: SketchEdgeSpec[] = [];
  const edgeKeys = new Set<string>();
  for (const conn of connectors) {
    const src = nearestShape(conn.start);
    const tgt = nearestShape(conn.end);
    if (src && tgt && src.id !== tgt.id) {
      const key = `${src.id}->${tgt.id}`;
      if (!edgeKeys.has(key)) {
        edgeKeys.add(key);
        edges.push({
          source: src.id,
          target: tgt.id,
          ...(conn.label ? { label: conn.label } : {}),
        });
      }
    }
  }

  return {
    name: diagramName.trim() || "Hand-Drawn Paper Flow",
    nodes,
    edges,
  };
}

/**
 * Extracts a structured SketchBlueprintSpec from an uploaded photo using:
 *  - Server proxy (/api/ai/sketch-to-flow) OR
 *  - Direct Gemini Vision API OR
 *  - Direct OpenAI Vision API (gpt-4o-mini / gpt-4o)
 */
export async function analyzePaperSketchImage(params: {
  imageDataUrl: string;
  provider: "server" | "gemini" | "openai";
  apiKey?: string;
  contextHint?: string;
}): Promise<SketchBlueprintSpec> {
  const { imageDataUrl, provider, apiKey, contextHint } = params;
  const userText = contextHint?.trim()
    ? `Extra context / handwriting hint from user: ${contextHint.trim()}`
    : "Convert this hand-drawn diagram into a high-class FlowBuilder JSON specification.";

  if (provider === "server") {
    const res = await aiApi.sketchToFlow(imageDataUrl, contextHint?.trim() || "");
    return parseSketchJsonResponse(JSON.stringify(res.spec));
  }

  const trimmedKey = (apiKey || "").trim();
  if (!trimmedKey) {
    throw new Error("Please enter an API key or switch to Draw Sketch / Server AI mode.");
  }

  const base64Match = imageDataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!base64Match) {
    throw new Error("Invalid image data URL.");
  }
  const mimeType = base64Match[1];
  const base64Data = base64Match[2];

  if (provider === "gemini") {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      trimmedKey
    )}`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: `${SKETCH_VISION_PROMPT}\n\n${userText}` },
              { inline_data: { mime_type: mimeType, data: base64Data } },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.15,
          responseMimeType: "application/json",
        },
      }),
    });
    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      throw new Error(`Gemini Vision failed (${response.status}): ${errBody.slice(0, 180)}`);
    }
    const payload = await response.json();
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    return parseSketchJsonResponse(rawText);
  }

  // OpenAI Vision
  const openaiRes = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${trimmedKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.15,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SKETCH_VISION_PROMPT },
        {
          role: "user",
          content: [
            { type: "text", text: userText },
            { type: "image_url", image_url: { url: imageDataUrl, detail: "high" } },
          ],
        },
      ],
    }),
  });
  if (!openaiRes.ok) {
    const errBody = await openaiRes.text().catch(() => "");
    throw new Error(`OpenAI Vision failed (${openaiRes.status}): ${errBody.slice(0, 180)}`);
  }
  const openaiJson = await openaiRes.json();
  const content = openaiJson?.choices?.[0]?.message?.content || "";
  return parseSketchJsonResponse(content);
}
