import { describe, it, expect, beforeEach } from "vitest";
import { useTranscriptStore } from "./transcriptStore";
import { useEditorStore } from "./editorStore";
import { createEmptyDiagram } from "../types";

describe("transcriptStore", () => {
  beforeEach(() => {
    useTranscriptStore.setState({
      isOpen: false,
      isMinimized: false,
      viewMode: "live",
      selectedScenarioId: "hmc-inbound-sales",
      activeDiagramId: null,
      customScenarios: {},
      diagramCustomScenarios: {},
      revealedMessageIds: [],
      activeMessage: null,
    });
  });

  it("initializes with default scenario", () => {
    const scenario = useTranscriptStore.getState().getActiveScenario();
    expect(scenario.id).toBe("hmc-inbound-sales");
    expect(scenario.caller.phone).toBe("+91 72900 80900");
  });

  it("switches scenario and resets revealed messages", () => {
    useTranscriptStore.getState().processNodeStep("SIP INVITE", "Hero MotoCorp Trunk");
    expect(useTranscriptStore.getState().revealedMessageIds.length).toBeGreaterThan(0);

    useTranscriptStore.getState().setScenario("human-escalation");
    expect(useTranscriptStore.getState().selectedScenarioId).toBe("human-escalation");
    expect(useTranscriptStore.getState().revealedMessageIds.length).toBe(0);
    expect(useTranscriptStore.getState().getActiveScenario().caller.name).toBe("Amit Patel");
  });

  it("reveals messages corresponding to matching node titles", () => {
    useTranscriptStore.getState().processNodeStep("SIP INVITE", "Media Session");
    const revealed = useTranscriptStore.getState().getRevealedMessages();

    expect(revealed.length).toBeGreaterThan(0);
    expect(revealed.some((m) => m.text.includes("SIP Trunk") || m.text.includes("LiveKit"))).toBe(true);
  });

  it("handles resetTranscript cleanly", () => {
    useTranscriptStore.getState().processNodeStep("Call Initiated");
    useTranscriptStore.getState().resetTranscript();
    expect(useTranscriptStore.getState().revealedMessageIds.length).toBe(0);
    expect(useTranscriptStore.getState().activeMessage).toBeNull();
  });

  it("toggles open and minimized state", () => {
    expect(useTranscriptStore.getState().isOpen).toBe(false);
    useTranscriptStore.getState().toggleOpen();
    expect(useTranscriptStore.getState().isOpen).toBe(true);

    expect(useTranscriptStore.getState().isMinimized).toBe(false);
    useTranscriptStore.getState().toggleMinimized();
    expect(useTranscriptStore.getState().isMinimized).toBe(true);
  });

  it("supports switching viewMode between live, full and edit", () => {
    expect(useTranscriptStore.getState().viewMode).toBe("live");
    useTranscriptStore.getState().setViewMode("full");
    expect(useTranscriptStore.getState().viewMode).toBe("full");
    useTranscriptStore.getState().setViewMode("edit");
    expect(useTranscriptStore.getState().viewMode).toBe("edit");
  });

  it("reveals all messages on revealAllMessages", () => {
    useTranscriptStore.getState().revealAllMessages();
    const scenario = useTranscriptStore.getState().getActiveScenario();
    expect(useTranscriptStore.getState().revealedMessageIds.length).toBe(scenario.messages.length);
  });

  it("handles step-based fallback when keywords do not match directly", () => {
    useTranscriptStore.getState().processNodeStep("Custom Step A", "Unknown module", 1, 10);
    expect(useTranscriptStore.getState().revealedMessageIds.length).toBeGreaterThan(0);
  });

  it("allows custom script editing (update text, add message, delete message, update caller)", () => {
    const originalCount = useTranscriptStore.getState().getActiveScenario().messages.length;
    const firstMsgId = useTranscriptStore.getState().getActiveScenario().messages[0].id;

    // Update text
    useTranscriptStore.getState().updateMessageText(firstMsgId, "Customized Greeting Text");
    expect(useTranscriptStore.getState().getActiveScenario().messages[0].text).toBe("Customized Greeting Text");

    // Add message
    useTranscriptStore.getState().addMessage("bot", "New bot dialogue line");
    expect(useTranscriptStore.getState().getActiveScenario().messages.length).toBe(originalCount + 1);

    // Update caller
    useTranscriptStore.getState().updateCaller("Suresh Kumar", "+91 99999 88888", "VIP Tier");
    expect(useTranscriptStore.getState().getActiveScenario().caller.name).toBe("Suresh Kumar");

    // Delete message
    useTranscriptStore.getState().deleteMessage(firstMsgId);
    expect(useTranscriptStore.getState().getActiveScenario().messages.length).toBe(originalCount);

    // Reset to default
    useTranscriptStore.getState().resetScenarioToDefault();
    expect(useTranscriptStore.getState().getActiveScenario().caller.name).toBe("Rohan Sharma");
    expect(useTranscriptStore.getState().getActiveScenario().caller.phone).toBe("+91 72900 80900");
  });

  it("supports Hero MotoCorp (HMC Inbound) scenario and interactive client intents", () => {
    useTranscriptStore.getState().setScenario("hmc-inbound-sales");
    const hmc = useTranscriptStore.getState().getActiveScenario();
    expect(hmc.id).toBe("hmc-inbound-sales");
    expect(hmc.messages.some((m) => m.text.includes("Hero MotoCorp mein aapka swagat hai"))).toBe(true);

    const vidaRes = useTranscriptStore.getState().injectInteractiveCustomerMessage("Tell me about VIDA EV");
    expect(vidaRes.botMessage.text).toContain("Destini, or Xoom");

    const harleyRes = useTranscriptStore.getState().injectInteractiveCustomerMessage("Harley-Davidson info");
    expect(harleyRes.botMessage.text).toContain("1 800 103 8903");

    const svcRes = useTranscriptStore.getState().injectInteractiveCustomerMessage("Service complaint help");
    expect(svcRes.botMessage.text).toContain("Please hold, I am transferring your call to an expert");
  });

  it("creates, deletes, and syncs custom client scripts per diagram into editorStore.callConfig", () => {
    const diagram = createEmptyDiagram("HDFC Loan Bot Flow");
    useEditorStore.getState().loadDiagram(diagram);
    useTranscriptStore.getState().syncFromDiagram(diagram.id, diagram.name, diagram.callConfig);

    // Smart default for FinTech/Loan diagram
    expect(useTranscriptStore.getState().activeDiagramId).toBe(diagram.id);

    // Create new custom client scenario
    const created = useTranscriptStore.getState().createCustomScenario({
      name: "HDFC Personal Loan",
      callerName: "Vikram",
      callerPhone: "+91 98111 22222",
      advisorTier: "Advisor: Ananya",
    });

    expect(created.id.startsWith("custom_sc_")).toBe(true);
    expect(useTranscriptStore.getState().selectedScenarioId).toBe(created.id);
    expect(useTranscriptStore.getState().viewMode).toBe("edit");

    // Verify synced back to diagram.callConfig for cloud persistence
    const savedConfig = useEditorStore.getState().diagram?.callConfig;
    expect(savedConfig?.selectedScenarioId).toBe(created.id);
    expect(savedConfig?.customScenarios?.[created.id]?.name).toBe("HDFC Personal Loan");

    // All scenarios lists custom script first
    expect(useTranscriptStore.getState().getAllScenarios().some((s) => s.id === created.id)).toBe(true);

    // Delete custom script
    useTranscriptStore.getState().deleteCustomScenario(created.id);
    expect(useTranscriptStore.getState().selectedScenarioId).not.toBe(created.id);
    expect(useEditorStore.getState().diagram?.callConfig?.customScenarios?.[created.id]).toBeUndefined();
  });

  it("auto-selects domain-specific Call CX scripts instead of defaulting every template to HMC Priya", () => {
    const store = useTranscriptStore.getState();

    store.syncFromDiagram("d_hosp", "Hospital Emergency Triage System");
    expect(useTranscriptStore.getState().selectedScenarioId).toBe("hospital-triage");
    expect(useTranscriptStore.getState().getActiveScenario().caller.name).toBe("Meera Nair");

    store.syncFromDiagram("d_ec", "E-Commerce Order Fulfillment");
    expect(useTranscriptStore.getState().selectedScenarioId).toBe("ecommerce-support");

    store.syncFromDiagram("d_itsm", "Automated ITSM Helpdesk & L1/L2 Triage");
    expect(useTranscriptStore.getState().selectedScenarioId).toBe("itsm-helpdesk");

    store.syncFromDiagram("d_cicd", "CI/CD Cloud Deployment Pipeline");
    expect(useTranscriptStore.getState().selectedScenarioId).toBe("devops-incident");

    store.syncFromDiagram("d_bank", "FinTech Banking KYC & Loan Engine");
    expect(useTranscriptStore.getState().selectedScenarioId).toBe("banking-kyc");

    store.syncFromDiagram("d_hmc", "Hero MotoCorp — HMC Inbound AI Sales Bot");
    expect(useTranscriptStore.getState().selectedScenarioId).toBe("hmc-inbound-sales");
  });
});
