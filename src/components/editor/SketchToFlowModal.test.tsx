import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SketchToFlowModal } from "./SketchToFlowModal";
import { useEditorStore } from "../../store/editorStore";
import { useTranscriptStore } from "../../store/transcriptStore";
import { createEmptyDiagram } from "../../types";

describe("SketchToFlowModal", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("renders paper upload and live sketch pad tabs cleanly", () => {
    useEditorStore.getState().loadDiagram(createEmptyDiagram("Empty"));
    const onClose = vi.fn();

    render(<SketchToFlowModal isOpen={true} onClose={onClose} />);

    expect(screen.getByText(/paper sketch → high-class flowchart studio/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /upload paper photo/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /draw on sketch pad/i }));
    expect(screen.getByRole("button", { name: /recognize shapes offline/i })).toBeInTheDocument();
    expect(useTranscriptStore.getState()).toBeDefined();
  });
});
