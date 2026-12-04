import { describe, expect, it } from "vitest";
import {
  buildHighClassDiagramFromSpec,
  convertDrawnStrokesToSpec,
  parseSketchJsonResponse,
  type DrawnStroke,
} from "./sketchToFlow";

describe("sketchToFlow", () => {
  it("parses Vision JSON wrapped in markdown fences and builds high-class diagram + Call CX", () => {
    const rawResponse = `\`\`\`json
    {
      "name": "Dealer Sales Verification",
      "caller": { "name": "Rohan", "phone": "+91 72900 80900", "tier": "VIP" },
      "nodes": [
        { "id": "s1", "title": "1. Inbound Call", "kind": "pill", "accent": "blue", "callRole": "system", "callDialog": "Call landed on trunk." },
        { "id": "s2", "title": "Interested in Sales?", "kind": "decision", "accent": "amber", "callRole": "bot", "callDialog": "Are you interested in sales?" },
        { "id": "s3", "title": "2. Pin Code API", "kind": "predefined", "accent": "green", "metric": "<150ms", "callRole": "bot", "callDialog": "Checking nearest dealers." }
      ],
      "edges": [
        { "source": "s1", "target": "s2" },
        { "source": "s2", "target": "s3", "label": "Yes", "tone": "positive" }
      ]
    }
    \`\`\``;

    const spec = parseSketchJsonResponse(rawResponse);
    expect(spec.name).toBe("Dealer Sales Verification");
    expect(spec.nodes).toHaveLength(3);

    const built = buildHighClassDiagramFromSpec(spec, "LR");
    expect(built.nodes).toHaveLength(3);
    expect(built.edges).toHaveLength(2);
    expect(built.edges[1].data.color).toBe("#10b981");
    expect(built.summary.decisionCount).toBe(1);

    // Call CX scenario auto-generated & bound to exact node IDs
    const scId = built.callConfig.selectedScenarioId!;
    const sc = built.callConfig.customScenarios?.[scId];
    expect(sc).toBeDefined();
    expect(sc?.messages).toHaveLength(3);
    expect(sc?.messages[1].targetNodeId).toBe("s2");
    expect(sc?.messages[2].text).toBe("Checking nearest dealers.");
  });

  it("classifies drawn rectangle, diamond, and connecting arrow strokes offline", () => {
    const strokes: DrawnStroke[] = [
      {
        id: "box1",
        label: "Start Intake",
        points: [
          { x: 40, y: 80 },
          { x: 160, y: 80 },
          { x: 160, y: 150 },
          { x: 40, y: 150 },
          { x: 40, y: 80 },
        ],
      },
      {
        id: "diamond1",
        label: "Approved?",
        points: [
          { x: 340, y: 60 },
          { x: 400, y: 115 },
          { x: 340, y: 170 },
          { x: 280, y: 115 },
          { x: 340, y: 60 },
        ],
      },
      {
        id: "arrow1",
        label: "Check",
        points: [
          { x: 165, y: 115 },
          { x: 220, y: 115 },
          { x: 275, y: 115 },
        ],
      },
    ];

    const spec = convertDrawnStrokesToSpec(strokes, "Paper Whiteboard Flow");
    expect(spec.name).toBe("Paper Whiteboard Flow");
    expect(spec.nodes).toHaveLength(2);
    expect(spec.nodes[0].title).toBe("Start Intake");
    expect(spec.nodes[1].kind).toBe("decision");
    expect(spec.nodes[1].title).toBe("Approved?");
    expect(spec.edges).toHaveLength(1);
    expect(spec.edges[0].source).toBe(spec.nodes[0].id);
    expect(spec.edges[0].target).toBe(spec.nodes[1].id);
    expect(spec.edges[0].label).toBe("Check");
  });
});
