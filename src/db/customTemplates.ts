import { uid, type Diagram } from "../types";

export interface CustomClientTemplate {
  id: string;
  name: string;
  category: "Custom Client";
  description: string;
  icon: string;
  nodeCount: number;
  badge: string;
  savedAt: number;
  diagramSnapshot: Diagram;
}

const STORAGE_KEY = "worxpertise-custom-client-templates";

function readStore(): CustomClientTemplate[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStore(items: CustomClientTemplate[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    console.warn("Failed to persist custom templates:", e);
  }
}

function deepCloneDiagram(diagram: Diagram): Diagram {
  return JSON.parse(JSON.stringify(diagram)) as Diagram;
}

export function listCustomTemplates(): CustomClientTemplate[] {
  return readStore().sort((a, b) => b.savedAt - a.savedAt);
}

export function saveCustomTemplate(
  diagram: Diagram,
  opts?: { name?: string; description?: string; icon?: string }
): CustomClientTemplate {
  const snapshot = deepCloneDiagram(diagram);
  const name = (opts?.name || diagram.name || "Custom Client Flow").trim();
  const description =
    (opts?.description || "").trim() ||
    `Saved client blueprint (${snapshot.nodes.length} steps, ${snapshot.edges.length} connections)${
      snapshot.callConfig?.selectedScenarioId ? " with Call CX script" : ""
    }.`;

  const entry: CustomClientTemplate = {
    id: `tpl_${uid()}`,
    name,
    category: "Custom Client",
    description,
    icon: opts?.icon || "⭐",
    nodeCount: snapshot.nodes.length,
    badge: "Client Flow",
    savedAt: Date.now(),
    diagramSnapshot: {
      ...snapshot,
      name,
    },
  };

  const existing = readStore();
  writeStore([entry, ...existing]);
  return entry;
}

export function deleteCustomTemplate(id: string): void {
  const next = readStore().filter((t) => t.id !== id);
  writeStore(next);
}

export function instantiateCustomTemplate(tpl: CustomClientTemplate): Diagram {
  const cloned = deepCloneDiagram(tpl.diagramSnapshot);
  const now = Date.now();
  return {
    ...cloned,
    id: uid(),
    name: tpl.name,
    createdAt: now,
    updatedAt: now,
  };
}
