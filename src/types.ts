export const ACCENTS = ["neutral", "green", "pink", "blue", "amber", "crimson", "purple"] as const;
export type Accent = (typeof ACCENTS)[number];

export const NODE_KINDS = [
  "card", "decision", "pill", "label", "note", "group",
  "process", "io", "database", "document", "multidoc", "predefined",
  "preparation", "connector", "manualinput", "delay", "manualop", "offpage",
] as const;
export type NodeKind = (typeof NODE_KINDS)[number];

/** Human-readable palette label per node kind. */
export const NODE_LABELS: Record<NodeKind, string> = {
  card: "Card",
  decision: "Decision",
  pill: "Start / End",
  label: "Label",
  note: "Sticky Note",
  group: "Group Container",
  process: "Process",
  io: "Input / Output",
  database: "Database",
  document: "Document",
  multidoc: "Multi-document",
  predefined: "Predefined Process",
  preparation: "Preparation",
  connector: "Connector",
  manualinput: "Manual Input",
  delay: "Delay",
  manualop: "Manual Operation",
  offpage: "Off-page Connector",
};

export const EDGE_ANIMATIONS = ["dots", "pulse", "gradient", "none"] as const;
export type EdgeAnimation = (typeof EDGE_ANIMATIONS)[number];

export type PathKind = "smoothstep" | "step" | "bezier" | "straight";

export interface PathKindOption {
  id: PathKind;
  label: string;
  icon: string;
  desc: string;
}

export const PATH_KINDS: PathKindOption[] = [
  { id: "smoothstep", label: "Smooth Step", icon: "↳", desc: "Rounded 90° Orthogonal" },
  { id: "step", label: "Sharp Step", icon: "⌐", desc: "Classic 90° Orthogonal" },
  { id: "bezier", label: "Curved", icon: "∿", desc: "Smooth Bezier Curve" },
  { id: "straight", label: "Straight", icon: "─", desc: "Direct Point-to-Point" },
];

export type LineStyle = "solid" | "dashed";

export type NodeHealthStatus = "healthy" | "warning" | "down" | "pending";

export const HEALTH_STATUS_CONFIG: Record<
  NodeHealthStatus,
  { label: string; dot: string; color: string; bg: string; border: string; glow: string }
> = {
  healthy: {
    label: "Healthy",
    dot: "#10b981",
    color: "#34d399",
    bg: "rgba(6, 78, 59, 0.6)",
    border: "rgba(52, 211, 153, 0.4)",
    glow: "rgba(16, 185, 129, 0.4)",
  },
  warning: {
    label: "Warning",
    dot: "#f59e0b",
    color: "#fbbf24",
    bg: "rgba(120, 53, 15, 0.6)",
    border: "rgba(251, 191, 36, 0.4)",
    glow: "rgba(245, 158, 11, 0.4)",
  },
  down: {
    label: "Outage",
    dot: "#ef4444",
    color: "#f87171",
    bg: "rgba(127, 29, 29, 0.6)",
    border: "rgba(248, 113, 113, 0.4)",
    glow: "rgba(239, 68, 68, 0.4)",
  },
  pending: {
    label: "Deploying",
    dot: "#0ea5e9",
    color: "#38bdf8",
    bg: "rgba(12, 74, 110, 0.6)",
    border: "rgba(56, 189, 248, 0.4)",
    glow: "rgba(14, 165, 233, 0.4)",
  },
};

export interface WebhookEvent {
  id: string;
  diagramId: string;
  nodeId: string;
  status: NodeHealthStatus;
  metric?: string;
  message?: string;
  source: "webhook" | "probe" | "manual";
  timestamp: string;
}

export interface NodeWebhookConfig {
  enabled: boolean;
  pollUrl?: string; // Optional synthetic ping target URL
  pollIntervalSec?: number; // e.g. 15, 30, 60s
  lastPingAt?: string;
  lastMessage?: string;
  history?: WebhookEvent[];
}

export interface NodeData {
  title: string;
  subtitle: string;
  accent: Accent;
  width: number;
  height: number;
  glow: boolean;
  borderStyle?: LineStyle; // optional: solid or dashed for group containers
  healthStatus?: NodeHealthStatus; // optional: healthy | warning | down | pending
  metric?: string; // optional: e.g. "18ms", "99.9%", "1.2k rps"
  chapter?: string; // optional: narrative chapter title e.g. "Phase 1: Ingress & Media Transport"
  chapterIndex?: number; // optional: chapter index (1-based)
  storyNarrative?: string; // optional: executive pitch talking points for presentation mode
  webhookConfig?: NodeWebhookConfig; // optional: live API webhook & synthetic probe config
  icon?: string; // optional: an emoji, or an image/data URL shown on the card
  iconify?: string; // optional: an Iconify icon name (e.g. "mdi:rocket-launch"); takes priority over `icon`
  [key: string]: unknown; // React Flow requires index signature on node data
}

export interface EdgeData {
  animation: EdgeAnimation;
  color: string;
  speed: number; // 1..5
  lineStyle: LineStyle;
  path: PathKind;
  strokeWidth?: number;
  label?: string;
  labelOffsetX?: number;
  labelOffsetY?: number;
  [key: string]: unknown;
}

export interface FlowNode {
  id: string;
  type: NodeKind;
  position: { x: number; y: number };
  parentId?: string;
  data: NodeData;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
  type: "animated";
  data: EdgeData;
  style?: React.CSSProperties;
}

export interface CanvasColorPreset {
  id: string;
  name: string;
  color: string;
  isDark: boolean;
  border?: string;
}

export const CANVAS_COLOR_PRESETS: CanvasColorPreset[] = [
  { id: "default", name: "Worxpertise Dark (Default)", color: "#0a0d15", isDark: true },
  { id: "midnight", name: "Midnight Navy", color: "#060913", isDark: true },
  { id: "oled", name: "OLED Pitch Black", color: "#000000", isDark: true },
  { id: "slate", name: "Deep Slate", color: "#0f172a", isDark: true },
  { id: "charcoal", name: "Charcoal Gray", color: "#18181b", isDark: true },
  { id: "burgundy", name: "Worxpertise Wine", color: "#1c080a", isDark: true },
  { id: "forest", name: "Deep Forest", color: "#061a12", isDark: true },
  { id: "purple", name: "Deep Purple", color: "#130a24", isDark: true },
  { id: "blueprint", name: "Blueprint Navy", color: "#0b213f", isDark: true },
  { id: "paper", name: "Clean Paper", color: "#f8fafc", isDark: false, border: "#cbd5e1" },
  { id: "sand", name: "Warm Cream", color: "#fafaf9", isDark: false, border: "#d6d3d1" },
  { id: "cool-gray", name: "Cool Gray", color: "#f1f5f9", isDark: false, border: "#cbd5e1" },
  { id: "pure-white", name: "Pure White", color: "#ffffff", isDark: false, border: "#e2e8f0" },
];

export function isLightColor(hex?: string): boolean {
  if (!hex || hex === "transparent") return false;
  const clean = hex.replace("#", "");
  if (clean.length !== 6 && clean.length !== 3) return false;
  let r = 0, g = 0, b = 0;
  if (clean.length === 6) {
    r = parseInt(clean.substring(0, 2), 16);
    g = parseInt(clean.substring(2, 4), 16);
    b = parseInt(clean.substring(4, 6), 16);
  } else if (clean.length === 3) {
    r = parseInt(clean[0] + clean[0], 16);
    g = parseInt(clean[1] + clean[1], 16);
    b = parseInt(clean[2] + clean[2], 16);
  }
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55;
}

export interface TranscriptMessage {
  id: string;
  sender: "customer" | "bot" | "agent" | "system";
  text: string;
  subtext?: string;
  timeOffset: string;
  targetNodeId?: string;
  triggerNodeKeywords: string[];
  latencyMs?: number;
}

export interface CallScenario {
  id: string;
  name: string;
  shortLabel: string;
  icon: string;
  description: string;
  caller: {
    name: string;
    phone: string;
    verified: boolean;
    tier: string;
  };
  messages: TranscriptMessage[];
}

export interface DiagramCallConfig {
  selectedScenarioId?: string;
  customScenarios?: Record<string, CallScenario>;
}

export interface Diagram {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  thumbnail?: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
  theme: "dark";
  canvasColor?: string;
  callConfig?: DiagramCallConfig;
}

export function uid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/** Default data (title + sensible shape size) for a freshly-dropped node of a kind. */
export function defaultNodeData(kind: NodeKind): NodeData {
  const presets: Record<NodeKind, { title: string; subtitle?: string; width: number; height: number }> = {
    card: { title: "New Block", subtitle: "Subtitle", width: 220, height: 88 },
    decision: { title: "Decision?", width: 150, height: 150 },
    pill: { title: "Start", width: 150, height: 56 },
    label: { title: "Label", width: 120, height: 40 },
    note: { title: "Note", subtitle: "Write note or comments here...", width: 190, height: 160 },
    group: { title: "Cloud VPC / Subnet", subtitle: "Architecture Tier", width: 480, height: 280 },
    process: { title: "Process", width: 180, height: 80 },
    io: { title: "Input / Output", width: 190, height: 80 },
    database: { title: "Database", width: 150, height: 120 },
    document: { title: "Document", width: 180, height: 100 },
    multidoc: { title: "Documents", width: 184, height: 110 },
    predefined: { title: "Subroutine", width: 190, height: 80 },
    preparation: { title: "Preparation", width: 190, height: 90 },
    connector: { title: "A", width: 64, height: 64 },
    manualinput: { title: "Manual Input", width: 180, height: 84 },
    delay: { title: "Delay", width: 170, height: 80 },
    manualop: { title: "Manual Op", width: 180, height: 80 },
    offpage: { title: "Off-page", width: 150, height: 96 },
  };
  const p = presets[kind];
  return {
    title: p.title,
    subtitle: p.subtitle ?? "",
    accent: kind === "note" ? "amber" : kind === "group" ? "blue" : "neutral",
    width: p.width,
    height: p.height,
    glow: kind !== "note" && kind !== "group",
    borderStyle: kind === "group" ? "dashed" : "solid",
  };
}

export function createEmptyDiagram(name: string): Diagram {
  const now = Date.now();
  return {
    id: uid(),
    name,
    createdAt: now,
    updatedAt: now,
    nodes: [],
    edges: [],
    theme: "dark",
    canvasColor: "#0a0d15",
  };
}
