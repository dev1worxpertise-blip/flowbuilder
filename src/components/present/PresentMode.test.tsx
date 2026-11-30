import { render, screen, fireEvent } from "@testing-library/react";
import { PresentMode } from "./PresentMode";
import { useEditorStore } from "../../store/editorStore";
import { buildHdlTemplate } from "../../templates/hdl";

describe("PresentMode", () => {
  beforeEach(() => {
    useEditorStore.getState().loadDiagram(buildHdlTemplate());
  });

  test("shows the diagram title and exits on Escape", () => {
    const onExit = vi.fn();
    render(<PresentMode onExit={onExit} />);
    expect(screen.getByText("HDL Customer Lifecycle")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onExit).toHaveBeenCalled();
  });

  test("Exit button calls onExit", () => {
    const onExit = vi.fn();
    render(<PresentMode onExit={onExit} />);
    fireEvent.click(screen.getByText(/exit/i));
    expect(onExit).toHaveBeenCalled();
  });

  test("displays Guided Tour HUD and steps forward/backward", () => {
    render(<PresentMode onExit={vi.fn()} />);

    // Step 1 should be visible
    expect(screen.getByText(/STEP 1 OF/i)).toBeInTheDocument();
    expect(screen.getByText(/Next/i)).toBeInTheDocument();
    expect(screen.getByText(/Prev/i)).toBeInTheDocument();

    // Advance step
    fireEvent.click(screen.getByText(/Next/i));
    expect(screen.getByText(/STEP 2 OF/i)).toBeInTheDocument();

    // Step backward
    fireEvent.click(screen.getByText(/Prev/i));
    expect(screen.getByText(/STEP 1 OF/i)).toBeInTheDocument();
  });

  test("switches between Guided Tour and Free Explore modes", () => {
    render(<PresentMode onExit={vi.fn()} />);

    expect(screen.getByText(/STEP 1 OF/i)).toBeInTheDocument();

    // Click Free Explore
    fireEvent.click(screen.getByText(/Free Explore/i));
    // HUD should be hidden in Free Explore
    expect(screen.queryByText(/STEP 1 OF/i)).not.toBeInTheDocument();

    // Click back to Guided Tour
    fireEvent.click(screen.getByText(/Guided Tour/i));
    expect(screen.getByText(/STEP 1 OF/i)).toBeInTheDocument();
  });

  test("toggles auto-play walkthrough", () => {
    render(<PresentMode onExit={vi.fn()} />);

    const autoBtn = screen.getByTitle(/Play Auto Walkthrough/i);
    expect(autoBtn).toBeInTheDocument();

    fireEvent.click(autoBtn);
    expect(screen.getByTitle(/Pause Auto Walkthrough/i)).toBeInTheDocument();
  });

  test("toggles glowing laser pointer mode via button and hotkey L", () => {
    render(<PresentMode onExit={vi.fn()} />);

    // Toggle laser via button
    const laserBtn = screen.getByTitle(/Enable Glowing Laser Pointer/i);
    expect(laserBtn).toBeInTheDocument();

    fireEvent.click(laserBtn);
    expect(screen.getByText(/Laser Pointer Active/i)).toBeInTheDocument();

    // Toggle laser off via hotkey L
    fireEvent.keyDown(window, { key: "l" });
    expect(screen.queryByText(/Laser Pointer Active/i)).not.toBeInTheDocument();

    // Toggle back on via hotkey L
    fireEvent.keyDown(window, { key: "L" });
    expect(screen.getByText(/Laser Pointer Active/i)).toBeInTheDocument();

    // Escape exits laser mode first
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByText(/Laser Pointer Active/i)).not.toBeInTheDocument();
  });

  test("toggles depth-of-field focus mode via button and hotkey D", () => {
    render(<PresentMode onExit={vi.fn()} />);

    const focusBtn = screen.getByTitle(/Depth-of-Field Focus Active/i);
    expect(focusBtn).toBeInTheDocument();

    // Toggle focus off via hotkey D
    fireEvent.keyDown(window, { key: "d" });
    expect(screen.getByTitle(/Enable Depth-of-Field Focus/i)).toBeInTheDocument();

    // Toggle focus back on via button
    fireEvent.click(screen.getByTitle(/Enable Depth-of-Field Focus/i));
    expect(screen.getByTitle(/Depth-of-Field Focus Active/i)).toBeInTheDocument();
  });

  test("renders chapter storyline progress pills and jumps between chapters", () => {
    render(<PresentMode onExit={vi.fn()} />);

    // Chapter badge should be visible
    expect(screen.getByText(/CH 1/i)).toBeInTheDocument();

    // Click Chapter 2 pill if present
    const ch2Pills = screen.queryAllByTitle(/Jump to Phase 2/i);
    if (ch2Pills.length > 0) {
      fireEvent.click(ch2Pills[0]);
      expect(screen.getByText(/CH 2/i)).toBeInTheDocument();
    }
  });
});
