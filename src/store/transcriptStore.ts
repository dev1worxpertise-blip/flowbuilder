import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  CALL_SCENARIOS,
  defaultScenarioForDiagram,
  type CallScenario,
  type TranscriptMessage,
} from "../data/callScenarios";
import type { DiagramCallConfig } from "../types";
import { useEditorStore } from "./editorStore";

export type TranscriptViewMode = "live" | "full" | "edit";

export interface CreateCustomScenarioInput {
  name: string;
  callerName?: string;
  callerPhone?: string;
  advisorTier?: string;
  icon?: string;
  cloneCurrent?: boolean;
}

function pushCallConfigToDiagram(
  activeDiagramId: string | null,
  selectedScenarioId: string,
  diagramCustomScenarios: Record<string, CallScenario>
): void {
  if (!activeDiagramId) return;
  const editorState = useEditorStore.getState();
  if (editorState.diagram?.id !== activeDiagramId) return;
  editorState.setCallConfig({
    selectedScenarioId,
    customScenarios: diagramCustomScenarios,
  });
}

interface TranscriptState {
  isOpen: boolean;
  isMinimized: boolean;
  viewMode: TranscriptViewMode;
  selectedScenarioId: string;
  activeDiagramId: string | null;
  customScenarios: Record<string, CallScenario>;
  diagramCustomScenarios: Record<string, CallScenario>;
  revealedMessageIds: string[];
  activeMessage: TranscriptMessage | null;

  setIsOpen: (isOpen: boolean) => void;
  toggleOpen: () => void;
  setIsMinimized: (isMinimized: boolean) => void;
  toggleMinimized: () => void;
  setViewMode: (mode: TranscriptViewMode) => void;
  setScenario: (scenarioId: string) => void;
  syncFromDiagram: (diagramId: string, diagramName: string, callConfig?: DiagramCallConfig) => void;

  processNodeStep: (title: string, subtitle?: string, stepNumber?: number, totalSteps?: number) => void;
  resetTranscript: () => void;
  revealAllMessages: () => void;

  // Custom Script Editing & Multi-Client Actions
  createCustomScenario: (input: CreateCustomScenarioInput) => CallScenario;
  deleteCustomScenario: (scenarioId: string) => void;
  updateMessageText: (msgId: string, text: string) => void;
  updateMessageSender: (msgId: string, sender: TranscriptMessage["sender"]) => void;
  addMessage: (sender: TranscriptMessage["sender"], text: string) => void;
  addNodeBoundMessage: (
    nodeId: string,
    sender: TranscriptMessage["sender"],
    text: string,
    subtext?: string
  ) => TranscriptMessage;
  updateMessageBinding: (
    msgId: string,
    patch: Partial<
      Pick<TranscriptMessage, "text" | "subtext" | "sender" | "timeOffset" | "targetNodeId" | "triggerNodeKeywords">
    >
  ) => void;
  moveMessage: (msgId: string, direction: "up" | "down") => void;
  deleteMessage: (msgId: string) => void;
  updateCaller: (name: string, phone: string, tier: string) => void;
  resetScenarioToDefault: (scenarioId?: string) => void;

  // Interactive Live CX & Export Actions
  injectInteractiveCustomerMessage: (
    customerText: string,
    timeOffset?: string
  ) => { botMessage: TranscriptMessage; customerMessage: TranscriptMessage };
  exportTranscriptAsText: () => string;

  getAllScenarios: () => CallScenario[];
  getActiveScenario: () => CallScenario;
  getRevealedMessages: () => TranscriptMessage[];
}

export const useTranscriptStore = create<TranscriptState>()(
  persist(
    (set, get) => {
      const saveScenarioEdit = (
        scenario: CallScenario,
        extraPatch: Partial<TranscriptState> = {}
      ) => {
        const state = get();
        if (state.activeDiagramId) {
          const nextDiagramCustoms = {
            ...state.diagramCustomScenarios,
            [scenario.id]: scenario,
          };
          set({
            diagramCustomScenarios: nextDiagramCustoms,
            ...extraPatch,
          });
          pushCallConfigToDiagram(state.activeDiagramId, state.selectedScenarioId, nextDiagramCustoms);
        } else {
          set({
            customScenarios: {
              ...state.customScenarios,
              [scenario.id]: scenario,
            },
            ...extraPatch,
          });
        }
      };

      return {
        isOpen: false,
        isMinimized: false,
        viewMode: "live",
        selectedScenarioId: "hmc-inbound-sales",
        activeDiagramId: null,
        customScenarios: {},
        diagramCustomScenarios: {},
        revealedMessageIds: [],
        activeMessage: null,

        setIsOpen: (isOpen) => set({ isOpen }),
        toggleOpen: () => set({ isOpen: !get().isOpen }),
        setIsMinimized: (isMinimized) => set({ isMinimized }),
        toggleMinimized: () => set({ isMinimized: !get().isMinimized }),
        setViewMode: (viewMode) => set({ viewMode }),

        syncFromDiagram: (diagramId, diagramName, callConfig) => {
          const diagramCustoms = callConfig?.customScenarios || {};
          const nextSelected =
            callConfig?.selectedScenarioId || defaultScenarioForDiagram(diagramName);
          set({
            activeDiagramId: diagramId,
            diagramCustomScenarios: diagramCustoms,
            selectedScenarioId: nextSelected,
            revealedMessageIds: [],
            activeMessage: null,
          });
        },

        setScenario: (selectedScenarioId) => {
          const state = get();
          set({
            selectedScenarioId,
            revealedMessageIds: [],
            activeMessage: null,
          });
          pushCallConfigToDiagram(state.activeDiagramId, selectedScenarioId, state.diagramCustomScenarios);
        },

        processNodeStep: (title, subtitle = "", stepNumber, totalSteps) => {
          const scenario = get().getActiveScenario();
          if (!scenario) return;

          const combinedText = `${title} ${subtitle}`.toLowerCase();

          // 1. Match by keyword
          const matchingMessages = scenario.messages.filter((msg) => {
            if (get().revealedMessageIds.includes(msg.id)) return false;
            return msg.triggerNodeKeywords.some((keyword) =>
              combinedText.includes(keyword.toLowerCase())
            );
          });

          if (matchingMessages.length > 0) {
            const newIds = matchingMessages.map((m) => m.id);
            const latest = matchingMessages[matchingMessages.length - 1];
            set({
              revealedMessageIds: [...get().revealedMessageIds, ...newIds],
              activeMessage: latest,
            });
            return;
          }

          // 2. Proportion fallback if simulation step provided
          if (typeof stepNumber === "number" && typeof totalSteps === "number" && totalSteps > 0) {
            const targetIndex = Math.min(
              scenario.messages.length - 1,
              Math.floor((stepNumber / totalSteps) * scenario.messages.length)
            );
            const toReveal = scenario.messages.slice(0, targetIndex + 1);
            const newIds = toReveal.map((m) => m.id);
            set({
              revealedMessageIds: Array.from(new Set([...get().revealedMessageIds, ...newIds])),
              activeMessage: toReveal[toReveal.length - 1] || null,
            });
          }
        },

        resetTranscript: () => {
          set({
            revealedMessageIds: [],
            activeMessage: null,
          });
        },

        revealAllMessages: () => {
          const scenario = get().getActiveScenario();
          set({
            revealedMessageIds: scenario.messages.map((m) => m.id),
            activeMessage: scenario.messages[scenario.messages.length - 1] || null,
          });
        },

        // Multi-Client Scenario Builder
        createCustomScenario: (input) => {
          const state = get();
          const current = get().getActiveScenario();
          const cleanName = input.name.trim() || "Custom Client Voice Flow";
          const newId = `custom_sc_${Date.now()}`;
          const starterMessages: TranscriptMessage[] = input.cloneCurrent
            ? current.messages.map((m, idx) => ({
                ...m,
                id: `${newId}_m${idx + 1}`,
              }))
            : [
                {
                  id: `${newId}_m1`,
                  sender: "system",
                  text: `SIP Session established for ${cleanName}. LiveKit media bridge active.`,
                  timeOffset: "00:01",
                  triggerNodeKeywords: ["sip invite", "media session", "iax2 handoff"],
                },
                {
                  id: `${newId}_m2`,
                  sender: "bot",
                  text: `Namaskar! Welcome to ${cleanName}. How may I assist you today?`,
                  timeOffset: "00:02",
                  triggerNodeKeywords: ["ai agent", "greeting", "campaign configuration"],
                },
                {
                  id: `${newId}_m3`,
                  sender: "customer",
                  text: "Hi, I would like to know more about your offerings and schedule a callback.",
                  timeOffset: "00:05",
                  triggerNodeKeywords: ["audio streaming", "live transcription"],
                },
                {
                  id: `${newId}_m4`,
                  sender: "bot",
                  text: "Sure! Let me verify your details via our API and confirm your request right away.",
                  timeOffset: "00:08",
                  triggerNodeKeywords: ["rest api invocation", "llm request", "generated speech"],
                },
              ];

          const newScenario: CallScenario = {
            id: newId,
            name: cleanName,
            shortLabel: cleanName.slice(0, 24),
            icon: input.icon || "✨",
            description: `Custom client Call CX flow saved for ${cleanName}`,
            caller: {
              name: input.callerName?.trim() || "Customer",
              phone: input.callerPhone?.trim() || "+91 72900 80900",
              verified: true,
              tier: input.advisorTier?.trim() || "Custom Client Flow",
            },
            messages: starterMessages,
          };

          if (state.activeDiagramId) {
            const nextDiagramCustoms = {
              ...state.diagramCustomScenarios,
              [newId]: newScenario,
            };
            set({
              diagramCustomScenarios: nextDiagramCustoms,
              selectedScenarioId: newId,
              viewMode: "edit",
              revealedMessageIds: [],
              activeMessage: null,
            });
            pushCallConfigToDiagram(state.activeDiagramId, newId, nextDiagramCustoms);
          } else {
            set({
              customScenarios: {
                ...state.customScenarios,
                [newId]: newScenario,
              },
              selectedScenarioId: newId,
              viewMode: "edit",
              revealedMessageIds: [],
              activeMessage: null,
            });
          }

          return newScenario;
        },

        deleteCustomScenario: (scenarioId) => {
          const state = get();
          if (!scenarioId.startsWith("custom_sc_")) return;

          const nextDiagramCustoms = { ...state.diagramCustomScenarios };
          delete nextDiagramCustoms[scenarioId];
          const nextGlobalCustoms = { ...state.customScenarios };
          delete nextGlobalCustoms[scenarioId];

          const fallbackId =
            state.selectedScenarioId === scenarioId
              ? CALL_SCENARIOS[0]?.id || "hmc-inbound-sales"
              : state.selectedScenarioId;

          set({
            diagramCustomScenarios: nextDiagramCustoms,
            customScenarios: nextGlobalCustoms,
            selectedScenarioId: fallbackId,
            revealedMessageIds: [],
            activeMessage: null,
          });
          pushCallConfigToDiagram(state.activeDiagramId, fallbackId, nextDiagramCustoms);
        },

        // Custom Script Editing Actions
        updateMessageText: (msgId, text) => {
          const scenario = { ...get().getActiveScenario() };
          scenario.messages = scenario.messages.map((m) =>
            m.id === msgId ? { ...m, text } : m
          );
          saveScenarioEdit(scenario);
        },

        updateMessageSender: (msgId, sender) => {
          const scenario = { ...get().getActiveScenario() };
          scenario.messages = scenario.messages.map((m) =>
            m.id === msgId ? { ...m, sender } : m
          );
          saveScenarioEdit(scenario);
        },

        addMessage: (sender, text) => {
          const scenario = { ...get().getActiveScenario() };
          const newMsg: TranscriptMessage = {
            id: `custom_${Date.now()}`,
            sender,
            text,
            timeOffset: `00:${(scenario.messages.length * 3 + 2).toString().padStart(2, "0")}`,
            triggerNodeKeywords: [],
          };
          scenario.messages = [...scenario.messages, newMsg];
          saveScenarioEdit(scenario, {
            revealedMessageIds: [...get().revealedMessageIds, newMsg.id],
          });
        },

        addNodeBoundMessage: (nodeId, sender, text, subtext) => {
          const scenario = { ...get().getActiveScenario() };
          const newMsg: TranscriptMessage = {
            id: `node_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            sender,
            text,
            ...(subtext ? { subtext } : {}),
            timeOffset: `00:${(scenario.messages.length * 3 + 2).toString().padStart(2, "0")}`,
            targetNodeId: nodeId,
            triggerNodeKeywords: [],
          };
          scenario.messages = [...scenario.messages, newMsg];
          saveScenarioEdit(scenario, {
            revealedMessageIds: [...get().revealedMessageIds, newMsg.id],
            activeMessage: newMsg,
          });
          return newMsg;
        },

        updateMessageBinding: (msgId, patch) => {
          const scenario = { ...get().getActiveScenario() };
          scenario.messages = scenario.messages.map((m) =>
            m.id === msgId ? { ...m, ...patch } : m
          );
          saveScenarioEdit(scenario);
        },

        moveMessage: (msgId, direction) => {
          const scenario = { ...get().getActiveScenario() };
          const list = [...scenario.messages];
          const idx = list.findIndex((m) => m.id === msgId);
          if (idx === -1) return;
          const swapIdx = direction === "up" ? idx - 1 : idx + 1;
          if (swapIdx < 0 || swapIdx >= list.length) return;
          const [moved] = list.splice(idx, 1);
          list.splice(swapIdx, 0, moved);
          scenario.messages = list;
          saveScenarioEdit(scenario);
        },

        deleteMessage: (msgId) => {
          const scenario = { ...get().getActiveScenario() };
          scenario.messages = scenario.messages.filter((m) => m.id !== msgId);
          saveScenarioEdit(scenario, {
            revealedMessageIds: get().revealedMessageIds.filter((id) => id !== msgId),
          });
        },

        updateCaller: (name, phone, tier) => {
          const scenario = { ...get().getActiveScenario() };
          scenario.caller = {
            ...scenario.caller,
            name,
            phone,
            tier,
          };
          saveScenarioEdit(scenario);
        },

        resetScenarioToDefault: (scenarioId) => {
          const state = get();
          const targetId = scenarioId || state.selectedScenarioId;
          const nextDiagramCustoms = { ...state.diagramCustomScenarios };
          delete nextDiagramCustoms[targetId];
          const nextGlobalCustoms = { ...state.customScenarios };
          delete nextGlobalCustoms[targetId];

          set({
            diagramCustomScenarios: nextDiagramCustoms,
            customScenarios: nextGlobalCustoms,
            revealedMessageIds: [],
          });
          pushCallConfigToDiagram(state.activeDiagramId, state.selectedScenarioId, nextDiagramCustoms);
        },

        getAllScenarios: () => {
          const state = get();
          const overrides = state.activeDiagramId
            ? state.diagramCustomScenarios
            : state.customScenarios;

          const customOnly = Object.values(overrides).filter(
            (s) => !CALL_SCENARIOS.some((builtIn) => builtIn.id === s.id)
          );
          const builtIns = CALL_SCENARIOS.map((builtIn) => overrides[builtIn.id] || builtIn);
          return [...customOnly, ...builtIns];
        },

        getActiveScenario: () => {
          const state = get();
          if (state.activeDiagramId && state.diagramCustomScenarios[state.selectedScenarioId]) {
            return state.diagramCustomScenarios[state.selectedScenarioId];
          }
          if (!state.activeDiagramId && state.customScenarios[state.selectedScenarioId]) {
            return state.customScenarios[state.selectedScenarioId];
          }
          return (
            CALL_SCENARIOS.find((s) => s.id === state.selectedScenarioId) ||
            CALL_SCENARIOS[0]
          );
        },

      injectInteractiveCustomerMessage: (customerText, timeOffset = "Live") => {
        const scenario = get().getActiveScenario();
        const lower = customerText.toLowerCase();
        const isHmc = scenario.id.startsWith("hmc-");

        let botReplyText = "";
        let intentName = "";
        let sysKeywords: string[] = ["llm request", "generate response"];
        let botKeywords: string[] = ["generated speech", "text-to-speech request", "live conversation"];
        let sysTargetNodeId: string | undefined;
        let botTargetNodeId: string | undefined;

        if (isHmc || /vida|harley|destini|xoom|hero|premia|pincode|pin code|test ride|exchange/i.test(lower)) {
          if (/vida/i.test(lower) && /not interest|no |only vida|skip/i.test(lower)) {
            intentName = "HMC_VIDA_SUPPORT_HANDOFF";
            sysTargetNodeId = "hmc_intent";
            botTargetNodeId = "hmc_vida";
            botKeywords = ["vida ev router", "vida ev", "generated speech"];
            botReplyText =
              "For detailed information regarding VIDA, please contact VIDA Customer Support at 1 800 266 8432. Is there anything else I can assist you with?";
          } else if (/vida/i.test(lower)) {
            intentName = "HMC_VIDA_CROSS_SELL";
            sysTargetNodeId = "hmc_intent";
            botTargetNodeId = "hmc_vida";
            botKeywords = ["vida ev router", "vida ev", "generated speech"];
            botReplyText =
              "I'd be happy to help you with the VIDA electric scooter! Before that may I know are you also interested in exploring other scooter like Destini, or Xoom?";
          } else if (/harley/i.test(lower)) {
            intentName = "HMC_HARLEY_SUPPORT_ROUTING";
            sysTargetNodeId = "hmc_intent";
            botTargetNodeId = "hmc_harley";
            botKeywords = ["harley-davidson desk", "harley", "generated speech"];
            botReplyText =
              "Wonderful choice! For detailed information regarding Harley please contact Harley Customer Support at 1 800 103 8903. Is there anything else I can assist you with?";
          } else if (/off[\s-]*hour|after 6|closed|timing|business hour/i.test(lower)) {
            intentName = "HMC_OFF_HOURS_NOTICE";
            sysTargetNodeId = "hmc_hours";
            botTargetNodeId = "hmc_offhour";
            botKeywords = ["off-hours notice", "off-hours", "business hours"];
            botReplyText =
              "Our business hours are from 9:00 AM to 6:00 PM, Monday to Sunday. Kindly contact us during business hours. Thank you.";
          } else if (/service|part|complaint|technical|support|query|supervisor|human|agent|transfer/i.test(lower)) {
            intentName = "HMC_HUMAN_AGENT_TRANSFER";
            sysTargetNodeId = "hmc_intent";
            botTargetNodeId = "hmc_transfer";
            sysKeywords = ["customer intent", "human transfer?", "transfer request"];
            botKeywords = ["human agent transfer", "human agent", "iax2 transfer"];
            botReplyText =
              "Ji dhanyavaad. Me apki isme poori help krungi, Batana chahungi ki yh call training ke liye record ki jayegi. Please hold, I am transferring your call to an expert who will help resolve your concern.";
          } else if (/pin[\s-]*code|\b\d{6}\b|dealer|premia/i.test(lower)) {
            const pinMatch = customerText.match(/\b\d{6}\b/);
            const pin = pinMatch ? pinMatch[0] : "110001";
            intentName = "HMC_PINCODE_DEALER_API";
            sysTargetNodeId = "hmc_pin";
            botTargetNodeId = "hmc_pin";
            sysKeywords = ["pin code & premia", "rest api invocation", "api response"];
            botKeywords = ["pin code & premia", "dealer visit schedule", "generated speech"];
            botReplyText = `Thank you! Via Pin Code API (${pin}), the 4 nearest Hero Premia dealers are: 1) Apex Hero Premia, 2) Capital Moto Premia, 3) Metro Hero Premia, 4) Triumph Hero Premia. When do you want to visit the dealer?`;
          } else if (/exchange|old bike|val|glamour|splendor/i.test(lower)) {
            intentName = "HMC_EXCHANGE_API_FLOW";
            sysTargetNodeId = "hmc_offers";
            botTargetNodeId = "hmc_offers";
            sysKeywords = ["offers & exchange", "rest api invocation", "api response"];
            botKeywords = ["offers & exchange", "exchange api", "generated speech"];
            botReplyText =
              "As per our 2-wheeler exchange flow, if live API valuation is unavailable for your variant: Please visit the dealership for the best exchange value as we are currently not able to ascertain any estimated exchange value for your particular Model.";
          } else if (/no test ride|denied|without test/i.test(lower)) {
            intentName = "HMC_CLOSING_NO_TEST_RIDE";
            sysTargetNodeId = "hmc_closing";
            botTargetNodeId = "hmc_closing";
            botKeywords = ["test ride & closing", "call data storage", "live conversation"];
            botReplyText = "Thank you for giving your time to Hero MotoCorp have a great day.";
          } else if (/confirm|visit|test ride|saturday|sunday|tomorrow|book/i.test(lower)) {
            intentName = "HMC_DEALER_VISIT_TEST_RIDE";
            sysTargetNodeId = "hmc_visit";
            botTargetNodeId = "hmc_closing";
            sysKeywords = ["dealer visit schedule", "rest api invocation", "call data storage"];
            botKeywords = ["test ride & closing", "dealer visit", "generated speech"];
            botReplyText =
              "Thank you, you will receive a confirmation message with your visit schedule shortly. You are scheduled to visit our dealer on Saturday — do carry your driving license to enjoy the test ride. We look forward to welcoming you to Hero MotoCorp family.";
          } else if (/finance|cash|emi|loan|offer|price/i.test(lower)) {
            intentName = "HMC_FINANCE_OFFERS_API";
            sysTargetNodeId = "hmc_model";
            botTargetNodeId = "hmc_model";
            sysKeywords = ["features & retail finance", "rest api invocation", "llm request"];
            botKeywords = ["features & retail finance", "retail finance", "generated speech"];
            botReplyText =
              "Under Hero Retail Finance you get fast EMI options plus special dealer offers! May I know your pin code to locate the nearest dealership and to suggest you the best price?";
          } else if (/sales|buy|feature|xtreme|karizma|destini|xoom/i.test(lower)) {
            intentName = "HMC_SALES_FAQ_LOOKUP";
            sysTargetNodeId = "hmc_faq";
            botTargetNodeId = "hmc_faq";
            botKeywords = ["hmc sales faq", "faq engine", "generated speech"];
            botReplyText =
              "Shall I walk you through Hero vehicle features from our FAQ, or would you prefer to complete your purchase now? Will you be buying it through cash payment or finance?";
          } else {
            intentName = "HMC_API_FALLBACK_DISPATCH";
            sysTargetNodeId = "hmc_offers";
            botTargetNodeId = "hmc_closing";
            botReplyText = "The complete information regarding this will be shared at the dealership.";
          }
        } else if (scenario.id === "hospital-triage" || /chest pain|spo2|trauma|icu|ehr|opd|emergency|fever/i.test(lower)) {
          if (/ehr|allergy|record|history/i.test(lower)) {
            intentName = "ER_EHR_LOOKUP";
            sysTargetNodeId = "hosp4b";
            botTargetNodeId = "hosp4b";
            botReplyText = "I have pulled the patient's EHR records via HL7 FHIR: allergies and active medications are synced with the attending physician.";
          } else if (/stable|opd|fever|mild/i.test(lower)) {
            intentName = "ER_OPD_STABLE_ROUTE";
            sysTargetNodeId = "hosp3";
            botTargetNodeId = "hosp5b";
            botReplyText = "Vitals are stable. I have routed the patient to Standard OPD Triage and queued the digital prescription sheet.";
          } else {
            intentName = "ER_CODE_RED_TRAUMA";
            sysTargetNodeId = "hosp3";
            botTargetNodeId = "hosp4a";
            botReplyText = "Code Red Trauma protocol activated! Trauma Bay 2 with oxygen, defibrillator, and the on-call surgeon are ready at the ambulance gate.";
          }
        } else if (scenario.id === "ecommerce-support" || /awb|courier|dispatch|warehouse|upi|order/i.test(lower)) {
          intentName = "ECOMMERCE_ORDER_LOOKUP";
          sysTargetNodeId = "ec4_inv";
          botTargetNodeId = "ec6_ship";
          botReplyText = "Your order payment is verified, warehouse inventory is locked, and Delhivery AWB-902114 is in transit with live WhatsApp tracking sent.";
        } else if (scenario.id === "banking-kyc" || /cibil|digilocker|ekyc|sanction|imps|disburs/i.test(lower)) {
          intentName = "BANKING_UNDERWRITING_API";
          sysTargetNodeId = "bk5";
          botTargetNodeId = "bk6a";
          botReplyText = "DigiLocker eKYC and CIBIL check (Score 792) succeeded! Your Sanction Letter is ready for eSign followed by instant IMPS disbursement.";
        } else if (scenario.id === "itsm-helpdesk" || /okta|sso|vpn|password|unlock|cmdb|l2/i.test(lower)) {
          intentName = "ITSM_SELF_HEAL_EXECUTION";
          sysTargetNodeId = "it3";
          botTargetNodeId = "it4a";
          botReplyText = "CMDB verified! I have unlocked your Okta SSO profile via L1 Self-Heal and pushed a fresh VPN token to your device.";
        } else if (scenario.id === "devops-incident" || /rollback|canary|war room|smoke|post-mortem|rca/i.test(lower)) {
          intentName = "DEVOPS_ROLLBACK_ORCHESTRATION";
          sysTargetNodeId = "inc4_p1";
          botTargetNodeId = "inc6_rca";
          botReplyText = "Rollback to stable v1 completed cleanly! 5xx errors returned to 0.0%, PagerDuty alert resolved, and post-mortem draft published.";
        } else if (scenario.id === "auth-sso-billing" || /otp|2fa|saml|gst invoice|mandate/i.test(lower)) {
          intentName = "SECURITY_BILLING_SYNC";
          sysTargetNodeId = "auth6_verify";
          botTargetNodeId = "auth8_dash";
          botReplyText = "Verification complete! Your RS256 JWT/SSO tokens are active and your subscription GST invoice PDF has been emailed.";
        } else if (scenario.id === "rag-copilot" || /sla|retention|pii|grounding|policy/i.test(lower)) {
          intentName = "RAG_GROUNDED_LOOKUP";
          sysTargetNodeId = "rag3";
          botTargetNodeId = "rag5a";
          botReplyText = "Grounded in Policy KB (0.94 confidence): We guarantee 99.99% uptime SLA with 365-day encrypted retention and strict PII redaction.";
        } else if (scenario.id === "crm-lead-flow" || /quote|seats|brochure|rm|whatsapp/i.test(lower)) {
          intentName = "CRM_QUALIFICATION_ROUTER";
          sysTargetNodeId = "crm4";
          botTargetNodeId = "crm5a";
          botReplyText = "Got it! I have scored your inquiry as Hot Priority, shared our deck on WhatsApp, and assigned a Senior Territory RM right away.";
        } else if (/supervisor|human|agent|manager|escalat/i.test(lower)) {
          intentName = "HUMAN_ESCALATION_REQUEST";
          sysKeywords = ["human transfer?", "transfer request"];
          botKeywords = ["human agent", "iax2 transfer"];
          botReplyText =
            "I completely understand. I am transferring your call to a senior technical manager right now with your full session context.";
        } else if (/ticket|status|bug|issue|progress|update/i.test(lower)) {
          intentName = "CRM_STATUS_LOOKUP";
          botReplyText =
            "I have retrieved your ticket details from the PostgreSQL datastore. The system indicates active progress with expected resolution shortly.";
        } else if (/refund|bill|payment|charge|fraud|money|invoice/i.test(lower)) {
          intentName = "FINANCIAL_LEDGER_QUERY";
          botReplyText =
            "I have verified your account billing ledger. The authorization check is clear and your statement has been synchronized.";
        } else if (/meeting|appointment|review|demo|schedule|call/i.test(lower)) {
          intentName = "CALENDAR_CONFIRMATION";
          botReplyText =
            "Your architecture walkthrough and review session is confirmed on our calendar. I have sent the invite details to your email.";
        } else {
          intentName = "GENERAL_CONVERSATION";
          botReplyText = `Thank you for your inquiry: "${customerText}". I have verified your request and logged it into our enterprise systems.`;
        }

        const msgTimestamp = timeOffset;
        const custMsgId = `cust_${Date.now()}`;
        const sysMsgId = `sys_${Date.now() + 1}`;
        const botMsgId = `bot_${Date.now() + 2}`;

        const custMsg: TranscriptMessage = {
          id: custMsgId,
          sender: "customer",
          text: customerText,
          timeOffset: msgTimestamp,
          ...(isHmc ? { targetNodeId: "hmc_intent" } : {}),
          triggerNodeKeywords: ["customer intent", "audio streaming", "live transcription"],
          latencyMs: Math.floor(Math.random() * 40) + 80,
        };

        const sysMsg: TranscriptMessage = {
          id: sysMsgId,
          sender: "system",
          text: `LLM intent recognized: ${intentName} | Real-Time Latency: ${custMsg.latencyMs}ms`,
          subtext: `Telemetry: Session state synchronized with FlowBuilder live architecture`,
          timeOffset: msgTimestamp,
          ...(sysTargetNodeId ? { targetNodeId: sysTargetNodeId } : {}),
          triggerNodeKeywords: sysKeywords,
          latencyMs: 35,
        };

        const botMsg: TranscriptMessage = {
          id: botMsgId,
          sender: "bot",
          text: botReplyText,
          timeOffset: msgTimestamp,
          ...(botTargetNodeId ? { targetNodeId: botTargetNodeId } : {}),
          triggerNodeKeywords: botKeywords,
          latencyMs: Math.floor(Math.random() * 50) + 95,
        };

        const newMessages = [...scenario.messages, custMsg, sysMsg, botMsg];
        const updatedScenario: CallScenario = {
          ...scenario,
          messages: newMessages,
        };

        saveScenarioEdit(updatedScenario, {
          revealedMessageIds: [
            ...get().revealedMessageIds,
            custMsgId,
            sysMsgId,
            botMsgId,
          ],
          activeMessage: botMsg,
        });

        return { botMessage: botMsg, customerMessage: custMsg };
      },

      exportTranscriptAsText: () => {
        const scenario = get().getActiveScenario();
        const header = [
          "============================================================",
          `WORXPERTISE ENTERPRISE CALL TRANSCRIPT & CX LOG`,
          `Scenario: ${scenario.name} (${scenario.shortLabel})`,
          `Caller: ${scenario.caller.name} (${scenario.caller.phone}) | Tier: ${scenario.caller.tier}`,
          `Channel: SIP Trunk / WebRTC LiveKit Gateway (Opus 48kHz)`,
          `Export Date: ${new Date().toLocaleString()}`,
          "============================================================",
          "",
        ].join("\n");

        const lines = scenario.messages.map((m) => {
          const speaker =
            m.sender === "customer"
              ? scenario.caller.name
              : m.sender === "agent"
              ? "Human Agent (Priya)"
              : m.sender === "system"
              ? "SYSTEM EVENT"
              : "Worxpertise AI Bot";
          const sub = m.subtext ? `\n      ↳ ${m.subtext}` : "";
          const lat = m.latencyMs ? ` [${m.latencyMs}ms]` : "";
          return `[${m.timeOffset}] ${speaker}${lat}: ${m.text}${sub}`;
        });

        return (
          header +
          lines.join("\n\n") +
          "\n\n============================================================\nEnd of Call Log | First Contact Resolution: Verified\n============================================================"
        );
      },

      getRevealedMessages: () => {
        const scenario = get().getActiveScenario();
        const revealedIds = new Set(get().revealedMessageIds);
        return scenario.messages.filter((m) => revealedIds.has(m.id));
      },
      };
    },
    {
      name: "worxpertise-transcript-preferences",
      version: 2,
      migrate: (persistedState: any, version: number) => {
        if (version < 2 && persistedState) {
          const customs = { ...(persistedState.customScenarios || {}) };
          delete customs["inbound-support"];
          const selected =
            !persistedState.selectedScenarioId ||
            persistedState.selectedScenarioId === "inbound-support"
              ? "hmc-inbound-sales"
              : persistedState.selectedScenarioId;
          return {
            ...persistedState,
            selectedScenarioId: selected,
            customScenarios: customs,
          };
        }
        return persistedState;
      },
      partialize: (s) => ({
        isOpen: s.isOpen,
        isMinimized: s.isMinimized,
        viewMode: s.viewMode,
        selectedScenarioId: s.selectedScenarioId,
        customScenarios: s.customScenarios,
      }),
    }
  )
);
