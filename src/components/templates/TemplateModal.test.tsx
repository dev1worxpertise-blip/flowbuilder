import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TemplateModal } from "./TemplateModal";
import { useEditorStore } from "../../store/editorStore";
import { createEmptyDiagram } from "../../types";

describe("TemplateModal", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("saves the active flow as a Custom Client template and instantiates it", () => {
    const diagram = createEmptyDiagram("Kotak MotorBot");
    useEditorStore.getState().loadDiagram(diagram);
    useEditorStore.getState().addNode("card", { x: 0, y: 0 });

    const onSelectTemplate = vi.fn();
    const onClose = vi.fn();

    render(
      <TemplateModal
        isOpen={true}
        onClose={onClose}
        onSelectTemplate={onSelectTemplate}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /save current flow as client template/i }));
    fireEvent.change(screen.getByLabelText("Template Name"), {
      target: { value: "Kotak Reusable Blueprint" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save client template/i }));

    expect(screen.getByText("Kotak Reusable Blueprint")).toBeInTheDocument();

    const useButtons = screen.getAllByRole("button", { name: /use template/i });
    fireEvent.click(useButtons[0]);

    expect(onSelectTemplate).toHaveBeenCalledTimes(1);
    expect(onSelectTemplate.mock.calls[0][0].name).toBe("Kotak Reusable Blueprint");
    expect(onSelectTemplate.mock.calls[0][0].id).not.toBe(diagram.id);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
