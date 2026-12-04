import { expect, test } from "vitest";
import { TEMPLATE_CATALOG } from "./templates";
import { CALL_SCENARIOS } from "../data/callScenarios";

test("all templates build valid, unique diagrams with accurate metadata", () => {
  expect(TEMPLATE_CATALOG.length).toBeGreaterThanOrEqual(19);

  const templateIds = new Set<string>();
  const validScenarioIds = new Set(CALL_SCENARIOS.map((s) => s.id));

  for (const t of TEMPLATE_CATALOG) {
    expect(templateIds.has(t.id)).toBe(false);
    templateIds.add(t.id);

    const d = t.build();
    expect(d.name).toBeTruthy();
    expect(d.nodes.length).toBe(t.nodeCount);
    expect(d.edges.length).toBeGreaterThan(0);

    // Every node has unique ID, non-empty title, and positive size
    const nodeIds = new Set<string>();
    for (const n of d.nodes) {
      expect(nodeIds.has(n.id)).toBe(false);
      nodeIds.add(n.id);
      expect(n.data.title.trim().length).toBeGreaterThan(0);
      expect(n.data.width ?? 200).toBeGreaterThan(0);
      expect(n.data.height ?? 80).toBeGreaterThan(0);
    }

    // Every edge connects valid nodes cleanly with unique edge IDs
    const edgeIds = new Set<string>();
    for (const e of d.edges) {
      expect(edgeIds.has(e.id)).toBe(false);
      edgeIds.add(e.id);
      expect(nodeIds.has(e.source)).toBe(true);
      expect(nodeIds.has(e.target)).toBe(true);
    }

    // Every template carries an explicit valid Call CX scenario binding
    expect(d.callConfig?.selectedScenarioId).toBeTruthy();
    expect(validScenarioIds.has(d.callConfig!.selectedScenarioId!)).toBe(true);
  }
});
