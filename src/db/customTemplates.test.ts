import { beforeEach, describe, expect, it } from "vitest";
import {
  saveCustomTemplate,
  listCustomTemplates,
  deleteCustomTemplate,
  instantiateCustomTemplate,
} from "./customTemplates";
import { createEmptyDiagram, type FlowNode } from "../types";

describe("customTemplates", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("saves, lists, instantiates with fresh id & preserved callConfig, and deletes custom templates", () => {
    const diagram = createEmptyDiagram("HDFC Auto Loan Bot");
    const node: FlowNode = {
      id: "n1",
      type: "card",
      position: { x: 10, y: 20 },
      data: { title: "Opening", subtitle: "Greeting", accent: "blue", width: 200, height: 80, glow: true },
    };
    diagram.nodes.push(node);
    diagram.callConfig = {
      selectedScenarioId: "hdfc-1",
      customScenarios: {
        "hdfc-1": {
          id: "hdfc-1",
          name: "HDFC Script",
          shortLabel: "HDFC",
          description: "Auto loan flow",
          icon: "🏦",
          caller: { name: "Amit", phone: "+91 98111 22233", verified: true, tier: "Loan Advisor" },
          messages: [
            {
              id: "m1",
              sender: "bot",
              text: "Welcome to HDFC Auto Loans!",
              timeOffset: "00:02",
              targetNodeId: "n1",
              triggerNodeKeywords: ["opening"],
            },
          ],
        },
      },
    };

    const saved = saveCustomTemplate(diagram, {
      name: "HDFC Auto Blueprint",
      description: "Reusable BFSI voice flow",
      icon: "🏦",
    });

    const list = listCustomTemplates();
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe(saved.id);
    expect(list[0].name).toBe("HDFC Auto Blueprint");
    expect(list[0].nodeCount).toBe(1);

    const cloned = instantiateCustomTemplate(saved);
    expect(cloned.id).not.toBe(diagram.id);
    expect(cloned.name).toBe("HDFC Auto Blueprint");
    expect(cloned.nodes).toHaveLength(1);
    expect(cloned.callConfig?.selectedScenarioId).toBe("hdfc-1");
    expect(cloned.callConfig?.customScenarios?.["hdfc-1"]?.messages[0].targetNodeId).toBe("n1");

    deleteCustomTemplate(saved.id);
    expect(listCustomTemplates()).toHaveLength(0);
  });
});
