import "fake-indexeddb/auto";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { ShareView } from "./ShareView";
import { saveDiagram } from "../../db/library";
import { diagramsApi } from "../../lib/api";
import { useTranscriptStore } from "../../store/transcriptStore";
import { createEmptyDiagram } from "../../types";

describe("ShareView", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("loads shared diagram via local fallback, renders Call CX button, and syncs callConfig", async () => {
    const diagram = createEmptyDiagram("Hero Share Demo");
    diagram.callConfig = {
      selectedScenarioId: "custom-share-1",
      customScenarios: {
        "custom-share-1": {
          id: "custom-share-1",
          name: "Shared Client Script",
          shortLabel: "Shared Script",
          description: "Read-only client script",
          icon: "🎧",
          caller: { name: "Kiran", phone: "+91 72900 80900", verified: true, tier: "Priya" },
          messages: [
            {
              id: "sm1",
              sender: "bot",
              text: "Namaskar from Share View!",
              timeOffset: "00:01",
              triggerNodeKeywords: [],
            },
          ],
        },
      },
    };
    await saveDiagram(diagram);

    vi.spyOn(diagramsApi, "getShared").mockRejectedValueOnce(new Error("Offline demo"));

    render(<ShareView diagramId={diagram.id} onGoHome={() => {}} />);

    await waitFor(() => {
      expect(screen.getByText("Hero Share Demo")).toBeInTheDocument();
    });

    expect(screen.getByRole("button", { name: /call cx/i })).toBeInTheDocument();
    expect(useTranscriptStore.getState().selectedScenarioId).toBe("custom-share-1");
    expect(useTranscriptStore.getState().getActiveScenario().messages[0].text).toBe(
      "Namaskar from Share View!"
    );
  });
});
