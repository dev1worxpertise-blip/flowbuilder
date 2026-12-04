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

  it("renders paper upload and live sketch pad tabs, loads sample sketch, recognizes offline shapes, and builds flow", () => {
    useEditorStore.getState().loadDiagram(createEmptyDiagram("Empty"));
    const onClose = vi.fn();

    render(<SketchToFlowModal isOpen={true} onClose={onClose} />);

    expect(screen.getByText(/paper sketch → high-class flowchart studio/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /upload paper photo/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /draw on sketch pad/i }));
    fireEvent.click(screen.getByRole("button", { name: /\+ box/i }));
    const labelInput = screen.getByLabelText("Selected Shape Text");
    fireEvent.change(labelInput, { target: { value: "1. Greet Caller" } });
    expect(labelInput).toHaveValue("1. Greet Caller");

    fireEvent.click(screen.getByRole("button", { name: /sample sketch/i }));
    fireEvent.click(screen.getByRole("button", { name: /recognize shapes offline/i }));

    expect(screen.getByLabelText("Extracted Flow Title")).toHaveValue("Customer Support Sketch");
    expect(screen.getByText(/4 blocks • 3 connectors/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /build high-class flowchart/i }));
    const diagram = useEditorStore.getState().diagram!;
    expect(diagram.name).toBe("Customer Support Sketch");
    expect(diagram.nodes).toHaveLength(4);
    expect(diagram.edges).toHaveLength(3);
    expect(useTranscriptStore.getState().getActiveScenario().messages).toHaveLength(4);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
