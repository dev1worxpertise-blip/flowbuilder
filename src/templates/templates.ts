import type { Diagram, FlowNode, FlowEdge, Accent, NodeData, NodeKind } from "../types";
import { buildHdlTemplate } from "./hdl";

export interface TemplateMeta {
  id: string;
  name: string;
  category:
    | "AI & Telecom"
    | "DevOps"
    | "Product & Auth"
    | "Operations"
    | "Support & IT"
    | "Hardware & CRM";
  description: string;
  icon: string;
  nodeCount: number;
  badge?: string;
  build: () => Diagram;
}

function cardNode(
  id: string,
  title: string,
  subtitle: string,
  x: number,
  y: number,
  accent: Accent = "neutral",
  icon?: string,
  extra?: Partial<NodeData>
): FlowNode {
  return {
    id,
    type: "card",
    position: { x, y },
    data: {
      title,
      subtitle,
      accent,
      width: 224,
      height: 90,
      glow: true,
      icon,
      healthStatus: "healthy",
      ...extra,
    },
  };
}

function decisionNode(
  id: string,
  title: string,
  x: number,
  y: number,
  accent: Accent = "amber",
  extra?: Partial<NodeData>
): FlowNode {
  return {
    id,
    type: "decision",
    position: { x, y },
    data: {
      title,
      subtitle: "",
      accent,
      width: 145,
      height: 145,
      glow: true,
      healthStatus: "healthy",
      ...extra,
    },
  };
}

function shapeNode(
  id: string,
  type: NodeKind,
  title: string,
  subtitle: string,
  x: number,
  y: number,
  accent: Accent = "blue",
  width = 185,
  height = 80,
  extra?: Partial<NodeData>
): FlowNode {
  return {
    id,
    type,
    position: { x, y },
    data: {
      title,
      subtitle,
      accent,
      width,
      height,
      glow: true,
      healthStatus: "healthy",
      ...extra,
    },
  };
}

function edge(
  id: string,
  source: string,
  target: string,
  color: string,
  animation: "dots" | "pulse" | "gradient" = "dots",
  label?: string
): FlowEdge {
  return {
    id,
    source,
    target,
    type: "animated",
    data: {
      animation,
      color,
      speed: 3,
      lineStyle: "solid",
      path: "smoothstep",
      label,
    },
  };
}

function createDiagram(
  idPrefix: string,
  name: string,
  nodes: FlowNode[],
  edges: FlowEdge[],
  callConfig?: Diagram["callConfig"]
): Diagram {
  const now = Date.now();
  return {
    id: `${idPrefix}-${now}`,
    name,
    createdAt: now,
    updatedAt: now,
    nodes,
    edges,
    theme: "dark",
    canvasColor: "#0a0d15",
    ...(callConfig ? { callConfig } : {}),
  };
}

// 1. Hero MotoCorp (HMC Inbound Sales & Service AI Voice Bot)
export function buildHmcInboundTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("hmc_sip", "pill", "1. Inbound SIP Call", "HMC Trunk • +91 72900 80900", 40, 220, "blue", 215, 62, {
      metric: "LiveKit SIP",
    }),
    cardNode("hmc_priya", "2. Advisor Priya Greeting", "Namaskar! Hero MotoCorp mein swagat hai", 320, 206, "green", "🤖", {
      metric: "Hindi / Hinglish",
    }),
    cardNode("hmc_rec", "3. Call Recording Disclosure", "Training & compliance notice", 610, 206, "blue", "🎙️", {
      metric: "100% Compliance",
    }),
    decisionNode("hmc_hours", "Business Hours Open?", 900, 180, "amber", {
      metric: "9AM–6PM IST",
    }),
    cardNode("hmc_offhour", "Off-Hours Notice", "9:00 AM – 6:00 PM Mon–Sun", 860, 10, "neutral", "⏰", {
      metric: "After-Hours Script",
    }),
    decisionNode("hmc_intent", "Customer Intent?", 1160, 180, "amber", {
      metric: "4 Intent Routes",
    }),
    cardNode("hmc_transfer", "Human Agent Transfer", "Service, Parts, Complaints & General", 1120, 440, "pink", "👩‍💼", {
      metric: "<3s Warm Xfer",
    }),
    cardNode("hmc_vida", "VIDA EV Router", "Destini/Xoom or 1800-266-8432", 1420, 440, "green", "⚡", {
      metric: "EV Cross-Sell",
    }),
    cardNode("hmc_harley", "Harley-Davidson Desk", "Support: 1800-103-8903", 1720, 440, "amber", "🏍️", {
      metric: "Premium Desk",
    }),
    cardNode("hmc_faq", "4. HMC Sales FAQ Engine", "Excel KB • Deduplicate queries", 1420, 206, "blue", "📋", {
      metric: "Excel FAQ KB",
    }),
    cardNode("hmc_model", "5. Features & Retail Finance", "Model features, Cash vs Finance", 1720, 206, "blue", "💳", {
      metric: "EMI / Cash Flow",
    }),
    shapeNode("hmc_pin", "predefined", "6. Pin Code & Premia API", "4 nearest dealers (Premia filter)", 2020, 210, "green", 225, 84, {
      metric: "<180ms Pin API",
    }),
    cardNode("hmc_visit", "7. Dealer Visit Schedule", "Select dealer, date & schedule SMS", 2320, 206, "blue", "📅", {
      metric: "SMS Confirm",
    }),
    shapeNode("hmc_offers", "predefined", "8. Offers & Exchange API", "Special offers + 2W valuation / fallback", 2620, 210, "green", 225, 84, {
      metric: "Live Valuation",
    }),
    cardNode("hmc_closing", "9. Test Ride & Closing", "DL reminder (Test Ride) / Thank You", 2920, 206, "green", "✅", {
      metric: "DL Reminder",
    }),
    shapeNode("hmc_db", "database", "10. Call Data Storage", "Recordings, HMC leads & CSAT", 3220, 206, "blue", 215, 88, {
      metric: "PostgreSQL Sync",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_hmc1", "hmc_sip", "hmc_priya", "#60a5fa", "dots", "SIP INVITE"),
    edge("e_hmc2", "hmc_priya", "hmc_rec", "#10b981", "dots", "Greeting"),
    edge("e_hmc3", "hmc_rec", "hmc_hours", "#60a5fa", "dots", "Disclosure"),
    edge("e_hmc4_off", "hmc_hours", "hmc_offhour", "#94a3b8", "dots", "After 6 PM"),
    edge("e_hmc4_on", "hmc_hours", "hmc_intent", "#10b981", "dots", "9AM–6PM"),
    edge("e_hmc5_sales", "hmc_intent", "hmc_faq", "#10b981", "dots", "Sales"),
    edge("e_hmc5_svc", "hmc_intent", "hmc_transfer", "#f43f5e", "dots", "Service / Parts / Complaint"),
    edge("e_hmc5_vida", "hmc_intent", "hmc_vida", "#34d399", "dots", "VIDA EV"),
    edge("e_hmc5_harley", "hmc_intent", "hmc_harley", "#f59e0b", "dots", "Harley"),
    edge("e_hmc6", "hmc_faq", "hmc_model", "#60a5fa", "dots", "FAQ & Features"),
    edge("e_hmc7", "hmc_model", "hmc_pin", "#60a5fa", "dots", "Pin Code"),
    edge("e_hmc8", "hmc_pin", "hmc_visit", "#10b981", "dots", "4 Nearest Dealers"),
    edge("e_hmc9", "hmc_visit", "hmc_offers", "#60a5fa", "dots", "Visit Scheduled"),
    edge("e_hmc10", "hmc_offers", "hmc_closing", "#10b981", "dots", "Offers & Exchange"),
    edge("e_hmc11", "hmc_closing", "hmc_db", "#60a5fa", "dots", "Archive Lead"),
  ];

  return createDiagram("hmc-inbound", "Hero MotoCorp — HMC Inbound AI Sales Bot", nodes, edges, {
    selectedScenarioId: "hmc-inbound-sales",
  });
}

// 2. Worxpertise Enterprise AI Voice Platform
export function buildAiVoicePlatformTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("v_sip", "pill", "1. Inbound SIP Call", "PSTN / Asterisk Trunk (G.711)", 40, 220, "blue", 185, 58, {
      metric: "<12ms Jitter",
    }),
    cardNode("v_bridge", "2. LiveKit Media Bridge", "SIP to WebRTC audio conversion", 285, 205, "blue", "📡", {
      metric: "99.99% Uptime",
    }),
    cardNode("v_agent", "3. Worxpertise Voice Agent", "Real-Time Orchestration & VAD", 560, 205, "green", "🤖", {
      metric: "<65ms VAD",
    }),
    cardNode("v_stt", "4. Deepgram Real-Time STT", "Fast streaming speech transcription", 840, 85, "neutral", "🎙️", {
      metric: "120ms Fast-STT",
    }),
    cardNode("v_llm", "5. LLM Reasoning Engine", "Intent classification & tool routing", 1120, 85, "amber", "🧠", {
      metric: "99.1% Accuracy",
    }),
    cardNode("v_tts", "6. Cartesia Real-Time TTS", "Low-latency voice packet generation", 1400, 85, "green", "🔊", {
      metric: "<85ms First-Byte",
    }),
    decisionNode("v_esc", "Transfer Needed?", 870, 305, "amber", {
      metric: "Sentiment Gate",
    }),
    cardNode("v_human", "7A. Human Agent Transfer", "Warm SIP transfer with caller context", 1120, 320, "pink", "👩‍💼", {
      metric: "<3s Warm Xfer",
    }),
    shapeNode("v_db", "database", "7B. PostgreSQL Analytics", "Audio recordings, transcripts & CSAT", 1400, 315, "blue", 205, 84, {
      metric: "SOC2 Encrypted",
    }),
    cardNode("v_webhook", "8. Post-Call Webhook", "Dispatch structured event to CRM", 1680, 320, "green", "🔗", {
      metric: "<200ms SLA",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_v1", "v_sip", "v_bridge", "#60a5fa", "dots", "SIP INVITE"),
    edge("e_v2", "v_bridge", "v_agent", "#60a5fa", "dots", "WebRTC Audio"),
    edge("e_v3_stt", "v_agent", "v_stt", "#60a5fa", "dots", "Audio Stream"),
    edge("e_v4_llm", "v_stt", "v_llm", "#a78bfa", "dots", "Transcript"),
    edge("e_v5_tts", "v_llm", "v_tts", "#f59e0b", "dots", "AI Tokens"),
    edge("e_v6_bot", "v_tts", "v_agent", "#10b981", "dots", "Synthetic Voice"),
    edge("e_v3_esc", "v_agent", "v_esc", "#fbbf24", "dots"),
    edge("e_vesc_yes", "v_esc", "v_human", "#f43f5e", "dots", "Yes (Escalate)"),
    edge("e_vesc_no", "v_esc", "v_db", "#10b981", "dots", "No (Autonomous)"),
    edge("e_vdb_hook", "v_db", "v_webhook", "#10b981", "dots", "CRM Sync"),
  ];

  return createDiagram("ai-voice", "Worxpertise Enterprise AI Voice Platform", nodes, edges, {
    selectedScenarioId: "human-escalation",
  });
}

// 3. Worxpertise AI Voice Platform (Storyline Pitch Edition)
export function buildAiVoicePlatformStorylineTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("v_sip", "pill", "1. Inbound SIP Call", "PSTN / Asterisk Trunk (G.711)", 40, 220, "blue", 190, 60, {
      chapter: "Phase 1: Ingress & Media Transport",
      chapterIndex: 1,
      metric: "<12ms Jitter",
      storyNarrative: "Carrier-grade SIP trunking establishes carrier handoff and authenticates incoming voice packets.",
    }),
    cardNode("v_bridge", "2. LiveKit Media Bridge", "SIP to WebRTC audio conversion", 290, 205, "blue", "📡", {
      chapter: "Phase 1: Ingress & Media Transport",
      chapterIndex: 1,
      metric: "99.99% Stream Sync",
      storyNarrative: "Bridges legacy telecom G.711 RTP to bidirectional Opus WebRTC streams with zero packet loss.",
    }),
    cardNode("v_agent", "3. Worxpertise Voice Agent", "Real-Time Orchestration & VAD", 580, 205, "green", "🤖", {
      chapter: "Phase 2: Voice Orchestration & VAD",
      chapterIndex: 2,
      metric: "<65ms VAD Cutoff",
      storyNarrative: "Core Worxpertise engine monitors speech boundaries, interrupts gracefully, and coordinates AI microservices.",
    }),
    cardNode("v_stt", "4. Deepgram Real-Time STT", "Fast streaming speech transcription", 880, 90, "neutral", "🎙️", {
      chapter: "Phase 3: Real-Time Intelligence & Speech",
      chapterIndex: 3,
      metric: "120ms Fast-STT",
      storyNarrative: "Nova-2 streaming models transcribe spoken caller words with 98.2% Indian and US English accent precision.",
    }),
    cardNode("v_llm", "5. LLM Reasoning Engine", "Intent classification & tool routing", 1170, 90, "amber", "🧠", {
      chapter: "Phase 3: Real-Time Intelligence & Speech",
      chapterIndex: 3,
      metric: "99.1% Intent Acc",
      storyNarrative: "Zero-shot domain prompt reasoning matches customer intent and invokes enterprise CRM tools in parallel.",
    }),
    cardNode("v_tts", "6. Cartesia Real-Time TTS", "Low-latency voice packet generation", 1460, 90, "green", "🔊", {
      chapter: "Phase 3: Real-Time Intelligence & Speech",
      chapterIndex: 3,
      metric: "<85ms First-Byte",
      storyNarrative: "Generates expressive, natural-sounding voice response packets streamed straight to caller's ear.",
    }),
    decisionNode("v_esc", "Transfer Needed?", 900, 310, "amber", {
      chapter: "Phase 4: Analytics & Escalation",
      chapterIndex: 4,
      metric: "88% Autonomous",
      storyNarrative: "Real-time sentiment analyzer and confidence threshold evaluate if human specialist assistance is required.",
    }),
    cardNode("v_human", "7A. Human Agent Transfer", "Warm SIP transfer with caller context", 1170, 320, "pink", "👩‍💼", {
      chapter: "Phase 4: Analytics & Escalation",
      chapterIndex: 4,
      metric: "<3s Warm Transfer",
      storyNarrative: "Warm SIP referral transfers the call with live transcript pre-loaded on the agent's CRM screen.",
    }),
    shapeNode("v_db", "database", "7B. PostgreSQL Analytics", "Audio recordings, transcripts & CSAT", 1460, 310, "blue", 205, 85, {
      chapter: "Phase 4: Analytics & Escalation",
      chapterIndex: 4,
      metric: "100% HIPAA/SOC2",
      storyNarrative: "Securely logs dual-channel audio, token usage, latency percentiles, and AI conversation analytics.",
    }),
    cardNode("v_webhook", "8. Post-Call Webhook", "Dispatch structured event to CRM", 1730, 320, "green", "🔗", {
      chapter: "Phase 4: Analytics & Escalation",
      chapterIndex: 4,
      metric: "<200ms Webhook SLA",
      storyNarrative: "Dispatches automated disposition, CRM ticket resolution, and NPS telemetry to client enterprise APIs.",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_v1", "v_sip", "v_bridge", "#60a5fa", "dots", "SIP INVITE"),
    edge("e_v2", "v_bridge", "v_agent", "#60a5fa", "dots", "WebRTC Audio"),
    edge("e_v3_stt", "v_agent", "v_stt", "#60a5fa", "dots", "Audio Stream"),
    edge("e_v4_llm", "v_stt", "v_llm", "#a78bfa", "dots", "Transcript"),
    edge("e_v5_tts", "v_llm", "v_tts", "#f59e0b", "dots", "AI Tokens"),
    edge("e_v6_bot", "v_tts", "v_agent", "#10b981", "dots", "Synthetic Voice"),
    edge("e_v3_esc", "v_agent", "v_esc", "#fbbf24", "dots"),
    edge("e_vesc_yes", "v_esc", "v_human", "#f43f5e", "dots", "Yes (Escalate)"),
    edge("e_vesc_no", "v_esc", "v_db", "#10b981", "dots", "No (Autonomous)"),
    edge("e_vdb_hook", "v_db", "v_webhook", "#10b981", "dots", "Delivery"),
  ];

  return createDiagram(
    "ai-voice-storyline",
    "Worxpertise AI Voice Platform (Storyline Pitch Edition)",
    nodes,
    edges,
    { selectedScenarioId: "human-escalation" }
  );
}

// 4. Outbound AI Voice Campaign & Renewal Bot (NEW)
export function buildOutboundCampaignTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("ob1", "pill", "1. CRM Campaign Batch", "Scheduled lead & renewal cohort", 40, 220, "blue", 190, 58, {
      metric: "5,000 Calls/hr",
    }),
    shapeNode("ob2", "predefined", "2. DND & Calling Window", "TRAI DND scrub & 9AM–8PM gate", 290, 210, "neutral", 200, 80, {
      metric: "100% DND Safe",
    }),
    cardNode("ob3", "3. Outbound SIP Dialer", "Predictive multi-trunk origination", 550, 205, "blue", "📣", {
      metric: "68% Connect",
    }),
    decisionNode("ob4", "Human Answered?", 830, 185, "amber", {
      metric: "AMD <600ms",
    }),
    cardNode("ob5a", "4A. AI Reminder Pitch", "Personalized greeting & date confirm", 1090, 90, "green", "🤖", {
      metric: "Hinglish / EN",
    }),
    cardNode("ob5b", "4B. Voicemail / Retry", "Drop missed alert & schedule +4h retry", 1090, 320, "neutral", "🔁", {
      metric: "Auto Retry 3x",
    }),
    decisionNode("ob6", "Confirmed / Paid?", 1380, 70, "amber", {
      metric: "Intent Parse",
    }),
    cardNode("ob7a", "5A. Send Calendar & Link", "WhatsApp / SMS confirmation & calendar", 1640, 15, "green", "📅", {
      metric: "Instant SMS",
    }),
    shapeNode("ob7b", "database", "5B. CRM Disposition Log", "Update status, recording & callback SLA", 1640, 220, "blue", 200, 82, {
      metric: "CRM Synced",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_ob1", "ob1", "ob2", "#60a5fa"),
    edge("e_ob2", "ob2", "ob3", "#60a5fa", "dots", "Cleared Leads"),
    edge("e_ob3", "ob3", "ob4", "#fbbf24", "dots", "RTP Audio"),
    edge("e_ob4_yes", "ob4", "ob5a", "#10b981", "dots", "Yes (Live Human)"),
    edge("e_ob4_no", "ob4", "ob5b", "#94a3b8", "dots", "No / Machine"),
    edge("e_ob5a", "ob5a", "ob6", "#10b981"),
    edge("e_ob6_yes", "ob6", "ob7a", "#10b981", "dots", "Confirmed"),
    edge("e_ob6_log", "ob6", "ob7b", "#60a5fa", "dots", "Callback"),
    edge("e_ob7_sync", "ob7a", "ob7b", "#34d399"),
    edge("e_ob5b_log", "ob5b", "ob7b", "#94a3b8"),
  ];

  return createDiagram(
    "outbound-campaign",
    "Outbound AI Voice Campaign & Renewal Bot",
    nodes,
    edges,
    { selectedScenarioId: "outbound-campaign" }
  );
}

// 5. Enterprise RAG AI Copilot & Knowledge Pipeline (NEW)
export function buildRagSupportAgentTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("rag1", "pill", "1. Omnichannel Query", "Voice STT, WhatsApp & Web Chat", 40, 220, "blue", 190, 58, {
      metric: "Multi-Channel",
    }),
    cardNode("rag2", "2. PII Redaction Guard", "Mask Aadhaar, PAN, cards pre-LLM", 290, 205, "amber", "🛡️", {
      metric: "<15ms DLP",
    }),
    shapeNode("rag3", "database", "3. Hybrid Vector KB", "pgvector + BM25 policy & FAQ index", 570, 205, "blue", 205, 84, {
      metric: "Top-5Chunks",
    }),
    decisionNode("rag4", "Grounding >= 0.82?", 840, 185, "amber", {
      metric: "Hallucination Gate",
    }),
    cardNode("rag5a", "4A. Grounded LLM Synthesis", "Cite verified KB + invoke tool APIs", 1110, 90, "green", "🧠", {
      metric: "99.4% Grounded",
    }),
    cardNode("rag5b", "4B. Human Specialist Queue", "Escalate low-confidence edge queries", 1110, 320, "pink", "👩‍💼", {
      metric: "Zero Guesswork",
    }),
    cardNode("rag6", "5. Output Compliance Check", "Policy tone, language & brand filter", 1400, 90, "blue", "✅", {
      metric: "Guardrail Pass",
    }),
    shapeNode("rag7", "pill", "6. TTS & Eval Telemetry", "Voice playback + faithfulness score", 1690, 215, "green", 195, 58, {
      metric: "4.8★ CSAT",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_r1", "rag1", "rag2", "#60a5fa"),
    edge("e_r2", "rag2", "rag3", "#fbbf24", "dots", "Clean Query"),
    edge("e_r3", "rag3", "rag4", "#60a5fa", "dots", "Retrieved Context"),
    edge("e_r4_yes", "rag4", "rag5a", "#10b981", "dots", "High Confidence"),
    edge("e_r4_no", "rag4", "rag5b", "#f43f5e", "dots", "Low Confidence"),
    edge("e_r5", "rag5a", "rag6", "#10b981"),
    edge("e_r6", "rag6", "rag7", "#34d399"),
    edge("e_r5b", "rag5b", "rag7", "#f43f5e"),
  ];

  return createDiagram("rag-copilot", "Enterprise RAG AI Copilot & Guardrail Flow", nodes, edges, {
    selectedScenarioId: "rag-copilot",
  });
}

// 6. Intelligent Call Center ACD & Skill Routing
export function buildAcdRoutingTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("acd1", "pill", "1. Customer Dial-In", "Toll-Free DID Trunk", 40, 220, "blue", 170, 58, {
      metric: "Toll-Free DID",
    }),
    cardNode("acd2", "2. Conversational IVR", "Speech intent recognition", 270, 205, "neutral", "🤖", {
      metric: "97% Intent",
    }),
    shapeNode("acd3", "predefined", "3. CRM Customer Lookup", "Fetch account tier & past tickets", 530, 205, "neutral", 195, 78, {
      metric: "<90ms Lookup",
    }),
    decisionNode("acd4", "VIP Platinum Tier?", 790, 185, "amber", {
      metric: "Tier Split",
    }),
    cardNode("acd5a", "4A. Priority VIP Queue", "Immediate routing (<10s SLA)", 1035, 90, "green", "⭐", {
      metric: "<10s Wait SLA",
    }),
    cardNode("acd5b", "4B. Standard Skill Queue", "Dynamic FIFO wait with MOH", 1035, 310, "blue", "👥", {
      metric: "Skill Matched",
    }),
    cardNode("acd6", "5. Screen-Pop & Softphone", "Push caller context to agent screen", 1320, 205, "amber", "🖥️", {
      metric: "CRM Screen-Pop",
    }),
    cardNode("acd7", "6. Live Agent Interaction", "Two-way WebRTC conversation", 1595, 205, "green", "🎧", {
      metric: "Opus 48kHz",
    }),
    shapeNode("acd8", "pill", "7. Automated CSAT Survey", "SMS / IVR 1-5 rating", 1870, 220, "green", 185, 58, {
      metric: "94% FCR",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_acd1", "acd1", "acd2", "#60a5fa"),
    edge("e_acd2", "acd2", "acd3", "#60a5fa"),
    edge("e_acd3", "acd3", "acd4", "#fbbf24"),
    edge("e_acd4_yes", "acd4", "acd5a", "#10b981", "dots", "Yes (Platinum)"),
    edge("e_acd4_no", "acd4", "acd5b", "#60a5fa", "dots", "No (Standard)"),
    edge("e_acd5a", "acd5a", "acd6", "#10b981"),
    edge("e_acd5b", "acd5b", "acd6", "#60a5fa"),
    edge("e_acd6", "acd6", "acd7", "#10b981", "dots"),
    edge("e_acd7", "acd7", "acd8", "#10b981"),
  ];

  return createDiagram("acd-routing", "Intelligent Call Center ACD & Skill Routing", nodes, edges, {
    selectedScenarioId: "telecom-acd",
  });
}

// 7. FinTech Banking KYC & Loan Approval Engine
export function buildBankingTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("bk1", "pill", "1. Loan Request", "Customer Web & Mobile Portal", 40, 220, "blue", 170, 58, {
      metric: "LOS Intake",
    }),
    shapeNode("bk2", "manualinput", "2. KYC & Income Form", "Aadhaar eKYC & bank statements", 270, 210, "neutral", 195, 78, {
      metric: "UIDAI / DigiLocker",
    }),
    shapeNode("bk3", "predefined", "3. Credit Bureau API", "CIBIL / Experian live pull", 520, 210, "neutral", 195, 78, {
      metric: "<450ms Bureau",
    }),
    shapeNode("bk4", "database", "4. Core Banking Ledger", "Credit History & Fraud DB", 770, 205, "blue", 190, 86, {
      metric: "ACID Ledger",
    }),
    decisionNode("bk5", "Score >= 750?", 1020, 185, "amber", {
      metric: "Underwriting",
    }),
    shapeNode("bk6a", "document", "5A. Sanction Letter", "Approved terms, ROI & EMI table", 1255, 100, "green", 190, 82, {
      metric: "Auto eSign",
    }),
    shapeNode("bk7a", "delay", "6A. Cooling Buffer", "RBI mandatory cooling window", 1500, 105, "amber", 180, 75, {
      metric: "Compliance Wait",
    }),
    shapeNode("bk8a", "pill", "7A. Funds Disbursed", "Instant IMPS / NEFT transfer", 1740, 115, "green", 170, 58, {
      metric: "<5s Payout",
    }),
    shapeNode("bk6b", "document", "5B. Adverse Notice", "Credit rejection & reason code", 1255, 315, "pink", 190, 82, {
      metric: "Audit Notice",
    }),
    shapeNode("bk7b", "pill", "6B. File Closed", "Logged in Compliance Archive", 1500, 325, "pink", 170, 58, {
      metric: "RBI Archive",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_bk1", "bk1", "bk2", "#60a5fa"),
    edge("e_bk2", "bk2", "bk3", "#60a5fa"),
    edge("e_bk3", "bk3", "bk4", "#60a5fa"),
    edge("e_bk4", "bk4", "bk5", "#fbbf24"),
    edge("e_bk5_yes", "bk5", "bk6a", "#10b981", "dots", "Yes (>= 750)"),
    edge("e_bk6a", "bk6a", "bk7a", "#10b981"),
    edge("e_bk7a", "bk7a", "bk8a", "#34d399", "dots"),
    edge("e_bk5_no", "bk5", "bk6b", "#f43f5e", "dots", "No (< 750)"),
    edge("e_bk6b", "bk6b", "bk7b", "#f43f5e"),
  ];

  return createDiagram("banking", "FinTech Banking KYC & Loan Engine", nodes, edges, {
    selectedScenarioId: "banking-kyc",
  });
}

// 8. FinTech Real-Time Fraud Detection Engine
export function buildFraudEngineTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("fr1", "pill", "1. Payment Transaction", "Card / UPI / NetBanking Auth", 40, 220, "blue", 185, 58, {
      metric: "25k TPS Peak",
    }),
    cardNode("fr2", "2. API Gateway & Tokenize", "PCI-DSS tokenization & TLS 1.3", 285, 205, "neutral", "🔐", {
      metric: "PCI-DSS L1",
    }),
    shapeNode("fr3", "database", "3. Redis Velocity Cache", "Sliding window frequency check", 560, 205, "blue", 195, 82, {
      metric: "<4ms Cache",
    }),
    cardNode("fr4", "4. ML Fraud Engine", "XGBoost scoring (<40ms latency)", 815, 205, "amber", "🧠", {
      metric: "<40ms Inference",
    }),
    decisionNode("fr5", "Risk Score > 80?", 1080, 185, "amber", {
      metric: "Risk Threshold",
    }),
    cardNode("fr6a", "5A. Step-Up 2FA / Voice Bot", "Biometric push & AI fraud verify", 1340, 90, "amber", "📱", {
      metric: "OTP + Call Check",
    }),
    cardNode("fr6b", "5B. Instant Approval", "Clear funds to merchant settlement", 1340, 310, "green", "💳", {
      metric: "99.98% Legit Pass",
    }),
    cardNode("fr7a", "6A. Account Freeze Alert", "Block card & notify SecOps incident", 1620, 90, "pink", "🚨", {
      metric: "Zero Chargeback",
    }),
    shapeNode("fr7b", "pill", "6B. SMS Receipt Sent", "Push notification & balance update", 1620, 320, "green", 185, 58, {
      metric: "Settled ✓",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_fr1", "fr1", "fr2", "#60a5fa"),
    edge("e_fr2", "fr2", "fr3", "#60a5fa"),
    edge("e_fr3", "fr3", "fr4", "#60a5fa"),
    edge("e_fr4", "fr4", "fr5", "#fbbf24"),
    edge("e_fr5_yes", "fr5", "fr6a", "#f43f5e", "dots", "High Risk (>80)"),
    edge("e_fr5_no", "fr5", "fr6b", "#10b981", "dots", "Low Risk (<80)"),
    edge("e_fr6a", "fr6a", "fr7a", "#f43f5e", "dots", "Failed Verify"),
    edge("e_fr6b", "fr6b", "fr7b", "#10b981"),
  ];

  return createDiagram("fraud", "FinTech Real-Time Fraud Detection Engine", nodes, edges, {
    selectedScenarioId: "fraud-verification",
  });
}

// 9. E-Commerce Order Fulfillment
export function buildEcommerceTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("ec1", "pill", "1. Place Order", "Customer checkout & cart lock", 40, 220, "blue", 170, 58, {
      metric: "Cart Checkout",
    }),
    cardNode("ec2", "2. Payment Gateway", "Razorpay / Stripe authorization", 275, 205, "neutral", "💳", {
      metric: "UPI / Card",
    }),
    decisionNode("ec3", "Payment Success?", 555, 185, "amber", {
      metric: "Auth Webhook",
    }),
    cardNode("ec3_fail", "Payment Declined", "Send instant UPI retry WhatsApp link", 515, 405, "pink", "❌", {
      metric: "Recovery Link",
    }),
    cardNode("ec4_inv", "3. Inventory Reserve", "ERP warehouse allocation check", 815, 205, "blue", "🏬", {
      metric: "ERP Real-Time",
    }),
    cardNode("ec5_pack", "4. Pick & Pack Order", "Automated packing & parcel AWB label", 1095, 205, "green", "📦", {
      metric: "WMS Barcode",
    }),
    cardNode("ec6_ship", "5. Courier Dispatch", "Delhivery / BlueDart AWB tracking", 1375, 205, "green", "🚚", {
      metric: "Live Tracking",
    }),
    shapeNode("ec7_done", "pill", "6. Order Delivered", "OTP proof & automated CSAT SMS", 1655, 220, "green", 180, 58, {
      metric: "4.9★ Delivery",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_ec1", "ec1", "ec2", "#60a5fa"),
    edge("e_ec2", "ec2", "ec3", "#60a5fa"),
    edge("e_ec3_no", "ec3", "ec3_fail", "#f43f5e", "dots", "No (Declined)"),
    edge("e_ec3_yes", "ec3", "ec4_inv", "#10b981", "dots", "Yes (Approved)"),
    edge("e_ec4", "ec4_inv", "ec5_pack", "#10b981"),
    edge("e_ec5", "ec5_pack", "ec6_ship", "#34d399"),
    edge("e_ec6", "ec6_ship", "ec7_done", "#34d399"),
  ];

  return createDiagram("ecommerce", "E-Commerce Order Fulfillment", nodes, edges, {
    selectedScenarioId: "ecommerce-support",
  });
}

// 10. Enterprise Lead-to-Deal Omnichannel CRM Flow (NEW - Hardware & CRM)
export function buildOmnichannelCrmLeadTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("crm1", "pill", "1. Lead Capture", "Meta Ads, Web Form & Missed Call", 40, 220, "blue", 180, 58, {
      metric: "<5s Webhook",
    }),
    cardNode("crm2", "2. Dedupe & Enrich", "Normalize phone, city & dealer pin", 285, 205, "neutral", "🧹", {
      metric: "Zero Dupes",
    }),
    cardNode("crm3", "3. AI Voice + WhatsApp", "Instant qualification call within 30s", 565, 205, "green", "🤖", {
      metric: "<30s Speed-to-Lead",
    }),
    decisionNode("crm4", "Hot Qualified Lead?", 850, 185, "amber", {
      metric: "Score >= 70",
    }),
    cardNode("crm5a", "4A. Territory RM Assign", "Round-robin CRM push + screen-pop", 1110, 90, "green", "🎯", {
      metric: "3.2x Conversion",
    }),
    cardNode("crm5b", "4B. Automated Drip Nurture", "7-day WhatsApp brochure sequence", 1110, 320, "blue", "💬", {
      metric: "Auto Follow-up",
    }),
    shapeNode("crm6", "pill", "5. Deal Pipeline & ROI", "Conversion tracking & attribution DB", 1400, 215, "green", 190, 58, {
      metric: "Full Funnel",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_c1", "crm1", "crm2", "#60a5fa"),
    edge("e_c2", "crm2", "crm3", "#60a5fa", "dots", "Clean Lead"),
    edge("e_c3", "crm3", "crm4", "#fbbf24", "dots", "AI Score"),
    edge("e_c4_yes", "crm4", "crm5a", "#10b981", "dots", "Yes (Hot Lead)"),
    edge("e_c4_no", "crm4", "crm5b", "#60a5fa", "dots", "No (Nurture)"),
    edge("e_c5a", "crm5a", "crm6", "#10b981"),
    edge("e_c5b", "crm5b", "crm6", "#60a5fa"),
  ];

  return createDiagram("crm-lead", "Omnichannel Lead-to-Deal CRM Automation", nodes, edges, {
    selectedScenarioId: "crm-lead-flow",
  });
}

// 11. User Authentication & 2FA Flow (Product & Auth)
export function buildAuthTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("auth1", "pill", "1. User Visits App", "Browser or mobile login screen", 40, 220, "blue", 175, 58, {
      metric: "TLS 1.3 Edge",
    }),
    cardNode("auth2", "2. Submit Credentials", "Argon2id hash & email validation", 275, 205, "blue", "🔑", {
      metric: "Argon2id Hash",
    }),
    decisionNode("auth3", "Valid Password?", 565, 185, "amber", {
      metric: "Credential Gate",
    }),
    cardNode("auth3_fail", "Account Lock / Error", "Rate limit & brute-force alert", 525, 405, "pink", "🚫", {
      metric: "5x Strike Lock",
    }),
    decisionNode("auth4", "2FA Enabled?", 835, 185, "amber", {
      metric: "MFA Policy",
    }),
    cardNode("auth5_otp", "Send OTP / TOTP", "SMS or Authenticator push token", 1085, 85, "blue", "📱", {
      metric: "60s TTL",
    }),
    cardNode("auth6_verify", "Verify OTP Hash", "Check 6-digit one-time signature", 1370, 85, "blue", "🔐", {
      metric: "Constant-Time",
    }),
    cardNode("auth7_jwt", "Issue RS256 JWT", "Signed access + refresh cookie pair", 1370, 290, "green", "🎟️", {
      metric: "15m Short JWT",
    }),
    shapeNode("auth8_dash", "pill", "Dashboard Session", "Authorized workspace access", 1660, 305, "green", 180, 58, {
      metric: "Session Active",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_auth1", "auth1", "auth2", "#60a5fa"),
    edge("e_auth2", "auth2", "auth3", "#60a5fa"),
    edge("e_auth3_no", "auth3", "auth3_fail", "#f43f5e", "dots", "No (Invalid)"),
    edge("e_auth3_yes", "auth3", "auth4", "#10b981", "dots", "Yes (Valid)"),
    edge("e_auth4_yes", "auth4", "auth5_otp", "#60a5fa", "dots", "Yes (2FA On)"),
    edge("e_auth5", "auth5_otp", "auth6_verify", "#60a5fa"),
    edge("e_auth6", "auth6_verify", "auth7_jwt", "#10b981", "dots", "Verified"),
    edge("e_auth4_no", "auth4", "auth7_jwt", "#10b981", "dots", "No (Standard)"),
    edge("e_auth7", "auth7_jwt", "auth8_dash", "#10b981"),
  ];

  return createDiagram("auth", "User Authentication & 2FA Flow", nodes, edges, {
    selectedScenarioId: "auth-sso-billing",
  });
}

// 12. Zero-Trust Enterprise SSO & API Gateway (NEW - Product & Auth)
export function buildOAuthSsoGatewayTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("sso1", "pill", "1. Client API / App Request", "HTTPS request with Bearer / SSO", 40, 220, "blue", 185, 58, {
      metric: "Zero-Trust",
    }),
    cardNode("sso2", "2. Enterprise IdP (OIDC/SAML)", "Okta / Azure AD federation check", 290, 205, "blue", "🏛️", {
      metric: "SAML 2.0 / OIDC",
    }),
    shapeNode("sso3", "database", "3. Redis Token & JWKS", "Sub-millisecond signature verify", 570, 205, "neutral", 195, 82, {
      metric: "<2ms Verify",
    }),
    decisionNode("sso4", "RBAC & Quota OK?", 840, 185, "amber", {
      metric: "OPA Policy",
    }),
    cardNode("sso5a", "4A. Route to Microservice", "Forward tenant-scoped mTLS request", 1100, 90, "green", "⚡", {
      metric: "mTLS Active",
    }),
    cardNode("sso5b", "4B. 403 / 429 Reject", "Block burst or unauthorized scope", 1100, 320, "pink", "🛑", {
      metric: "WAF Guarded",
    }),
    shapeNode("sso6", "database", "5. Immutable Audit Stream", "SOC2 request & identity trail", 1390, 210, "blue", 195, 82, {
      metric: "100% Audited",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_sso1", "sso1", "sso2", "#60a5fa"),
    edge("e_sso2", "sso2", "sso3", "#60a5fa", "dots", "ID Token"),
    edge("e_sso3", "sso3", "sso4", "#fbbf24"),
    edge("e_sso4_yes", "sso4", "sso5a", "#10b981", "dots", "Authorized"),
    edge("e_sso4_no", "sso4", "sso5b", "#f43f5e", "dots", "Denied / Limit"),
    edge("e_sso5a", "sso5a", "sso6", "#10b981"),
    edge("e_sso5b", "sso5b", "sso6", "#f43f5e"),
  ];

  return createDiagram("sso-gateway", "Zero-Trust Enterprise SSO & API Gateway", nodes, edges, {
    selectedScenarioId: "auth-sso-billing",
  });
}

// 13. SaaS Subscription & Metered Billing Engine (NEW - Product & Auth)
export function buildSaasBillingTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("bill1", "pill", "1. Workspace Signup", "14-day Pro sandbox provisioned", 40, 220, "blue", 180, 58, {
      metric: "Self-Serve",
    }),
    cardNode("bill2", "2. Usage Metering Stream", "Track AI minutes, flows & seats", 285, 205, "neutral", "📊", {
      metric: "Real-Time Usage",
    }),
    decisionNode("bill3", "Upgrade / Charge?", 565, 185, "amber", {
      metric: "Billing Cycle",
    }),
    cardNode("bill4a", "3A. Payment & Plan Unlock", "Stripe / Razorpay auto-mandate", 835, 90, "green", "💳", {
      metric: "98.4% Capture",
    }),
    cardNode("bill4b", "3B. Smart Dunning Retry", "Day 1/3/7 payment reminder emails", 835, 320, "amber", "📧", {
      metric: "42% Recovered",
    }),
    shapeNode("bill5", "document", "4. GST Invoice PDF", "Automated tax invoice & ledger sync", 1120, 95, "blue", 190, 80, {
      metric: "Tax Ready",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_b1", "bill1", "bill2", "#60a5fa"),
    edge("e_b2", "bill2", "bill3", "#fbbf24"),
    edge("e_b3_yes", "bill3", "bill4a", "#10b981", "dots", "Success"),
    edge("e_b3_no", "bill3", "bill4b", "#f59e0b", "dots", "Card Failed"),
    edge("e_b4_retry", "bill4b", "bill4a", "#10b981", "dots", "Recovered"),
    edge("e_b4a_inv", "bill4a", "bill5", "#10b981"),
  ];

  return createDiagram("saas-billing", "SaaS Subscription & Metered Billing Engine", nodes, edges, {
    selectedScenarioId: "auth-sso-billing",
  });
}

// 14. CI/CD Cloud Deployment Pipeline (DevOps)
export function buildCicdTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("ci1", "pill", "1. Code Commit", "Git push / PR merge trigger", 40, 220, "blue", 175, 58, {
      metric: "Git Webhook",
    }),
    cardNode("ci2", "2. Lint & Unit Tests", "Vitest, TypeScript & ESLint suite", 280, 205, "neutral", "🧪", {
      metric: "160+ Tests",
    }),
    cardNode("ci3", "3. Build Docker Image", "Multi-stage container + SBOM push", 560, 205, "neutral", "📦", {
      metric: "OCI Signed",
    }),
    cardNode("ci4", "4. Deploy to Staging", "Kubernetes automated rollout", 840, 205, "blue", "☸️", {
      metric: "Zero-Warn",
    }),
    decisionNode("ci5", "Smoke Tests Pass?", 1120, 185, "amber", {
      metric: "Health Probe",
    }),
    cardNode("ci6a", "5A. Deploy to Production", "Zero-downtime Blue/Green switch", 1380, 85, "green", "🟢", {
      metric: "Zero Downtime",
    }),
    shapeNode("ci7a", "pill", "6A. Release Broadcast", "Slack release notes & telemetry", 1665, 100, "green", 180, 58, {
      metric: "Live ✓",
    }),
    cardNode("ci6b", "5B. Rollback Staging", "Auto-revert bad commit & isolate", 1380, 315, "pink", "🔴", {
      metric: "<15s Revert",
    }),
    shapeNode("ci7b", "pill", "6B. Alert On-Call", "PagerDuty incident escalation", 1665, 330, "pink", 180, 58, {
      metric: "Paged SRE",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_ci1", "ci1", "ci2", "#60a5fa"),
    edge("e_ci2", "ci2", "ci3", "#60a5fa"),
    edge("e_ci3", "ci3", "ci4", "#60a5fa"),
    edge("e_ci4", "ci4", "ci5", "#fbbf24"),
    edge("e_ci5_yes", "ci5", "ci6a", "#10b981", "dots", "Yes (Passed)"),
    edge("e_ci6_yes", "ci6a", "ci7a", "#10b981", "dots"),
    edge("e_ci5_no", "ci5", "ci6b", "#f43f5e", "dots", "No (Failed)"),
    edge("e_ci6_no", "ci6b", "ci7b", "#f43f5e", "dots"),
  ];

  return createDiagram("cicd", "CI/CD Cloud Deployment Pipeline", nodes, edges, {
    selectedScenarioId: "devops-incident",
  });
}

// 15. Kubernetes GitOps & Service Mesh CI/CD (DevOps)
export function buildK8sMeshTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("k8s1", "pill", "1. Git Pull Request", "Main branch merged via GitHub", 40, 220, "blue", 175, 58, {
      metric: "PR Approved",
    }),
    cardNode("k8s2", "2. GitHub Actions Build", "Container security & Trivy SBOM scan", 280, 205, "neutral", "⚙️", {
      metric: "0 High CVEs",
    }),
    cardNode("k8s3", "3. ArgoCD GitOps Sync", "Cluster manifest reconciliation", 550, 205, "blue", "🐙", {
      metric: "GitOpsSynced",
    }),
    cardNode("k8s4", "4. Istio VirtualService", "Canary traffic (90% v1 / 10% v2)", 820, 205, "amber", "☸️", {
      metric: "Canary 10%",
    }),
    decisionNode("k8s5", "5xx Error < 0.1%?", 1095, 185, "amber", {
      metric: "Prometheus SLI",
    }),
    cardNode("k8s6a", "5A. Promote v2 to 100%", "Full production traffic rollout", 1360, 85, "green", "🟢", {
      metric: "100% Traffic",
    }),
    cardNode("k8s6b", "5B. Auto-Rollback to v1", "Instant shift back to stable version", 1360, 315, "pink", "🔴", {
      metric: "Auto-Healed",
    }),
    shapeNode("k8s7", "pill", "6. Slack Release Alert", "Deployment SLA report broadcast", 1645, 215, "green", 185, 58, {
      metric: "SLA Verified",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_k8s1", "k8s1", "k8s2", "#60a5fa"),
    edge("e_k8s2", "k8s2", "k8s3", "#60a5fa"),
    edge("e_k8s3", "k8s3", "k8s4", "#60a5fa"),
    edge("e_k8s4", "k8s4", "k8s5", "#fbbf24"),
    edge("e_k8s5_yes", "k8s5", "k8s6a", "#10b981", "dots", "Healthy (<0.1%)"),
    edge("e_k8s5_no", "k8s5", "k8s6b", "#f43f5e", "dots", "Errors Spike (>0.1%)"),
    edge("e_k8s6a", "k8s6a", "k8s7", "#10b981"),
    edge("e_k8s6b", "k8s6b", "k8s7", "#f43f5e"),
  ];

  return createDiagram("k8s-mesh", "Kubernetes GitOps & Service Mesh CI/CD", nodes, edges, {
    selectedScenarioId: "devops-incident",
  });
}

// 16. Real-Time Big Data & Event Stream ETL Pipeline (DevOps)
export function buildEtlTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("etl1", "io", "1. IoT & Event Stream", "MQTT / HTTP Webhooks ingest", 40, 215, "blue", 190, 78, {
      metric: "10k Events/s",
    }),
    shapeNode("etl2", "multidoc", "2. Kafka Log Partitions", "Distributed partitioned event broker", 290, 205, "neutral", 190, 86, {
      metric: "12 Partitions",
    }),
    shapeNode("etl3", "delay", "3. Micro-Batch Queue", "5-second sliding watermark buffer", 535, 215, "amber", 185, 76, {
      metric: "5s Window",
    }),
    shapeNode("etl4", "process", "4. Spark Transformations", "Deduplicate & enforce schema", 775, 215, "blue", 195, 76, {
      metric: "Zero Schema Drift",
    }),
    shapeNode("etl5", "database", "5. Snowflake Data Lake", "Partitioned columnar warehouse", 1025, 205, "green", 195, 86, {
      metric: "Sub-sec Query",
    }),
    cardNode("etl6", "6. Live BI Dashboard", "Grafana real-time KPIs & alerts", 1280, 205, "green", "📊", {
      metric: "Live KPIs",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_etl1", "etl1", "etl2", "#60a5fa"),
    edge("e_etl2", "etl2", "etl3", "#60a5fa"),
    edge("e_etl3", "etl3", "etl4", "#fbbf24"),
    edge("e_etl4", "etl4", "etl5", "#10b981", "dots"),
    edge("e_etl5", "etl5", "etl6", "#34d399", "dots"),
  ];

  return createDiagram("etl", "Real-Time Big Data ETL Pipeline", nodes, edges, {
    selectedScenarioId: "devops-incident",
  });
}

// 17. Automated ITSM Helpdesk & L1/L2 AI Ticket Triage (NEW - Support & IT)
export function buildItsmHelpdeskTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("it1", "pill", "1. Support Ticket / Call", "Slack, Email, Portal & Voice Bot", 40, 220, "blue", 185, 58, {
      metric: "24x7 Intake",
    }),
    cardNode("it2", "2. AI Classification & CMDB", "Detect category, priority & asset", 285, 205, "neutral", "🔍", {
      metric: "96% Routing Acc",
    }),
    decisionNode("it3", "L1 Auto-Resolvable?", 565, 185, "amber", {
      metric: "Self-Heal Check",
    }),
    cardNode("it4a", "3A. AI Self-Heal Action", "Reset SSO/VPN & unlock account", 830, 85, "green", "🤖", {
      metric: "62% Auto-Closed",
    }),
    cardNode("it4b", "3B. Route L2 Resolver Squad", "Assign Jira / ServiceNow + runbook", 830, 315, "blue", "🛠️", {
      metric: "<15m First Touch",
    }),
    shapeNode("it5", "database", "4. SLA & Audit Knowledge DB", "Sync resolution notes to KB", 1120, 205, "blue", 195, 82, {
      metric: "99.1% SLA Met",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_it1", "it1", "it2", "#60a5fa"),
    edge("e_it2", "it2", "it3", "#fbbf24"),
    edge("e_it3_yes", "it3", "it4a", "#10b981", "dots", "Yes (L1 Auto)"),
    edge("e_it3_no", "it3", "it4b", "#60a5fa", "dots", "No (L2 Squad)"),
    edge("e_it4a", "it4a", "it5", "#10b981"),
    edge("e_it4b", "it4b", "it5", "#60a5fa"),
  ];

  return createDiagram("itsm-helpdesk", "Automated ITSM Helpdesk & L1/L2 Triage", nodes, edges, {
    selectedScenarioId: "itsm-helpdesk",
  });
}

// 18. Hospital Emergency Triage & Patient Admission (Support & IT)
export function buildHospitalTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("hosp1", "pill", "1. Patient Arrival", "Emergency Dept Entry", 40, 220, "blue", 170, 58, {
      metric: "ER Intake",
    }),
    shapeNode("hosp2", "manualop", "2. Nurse Triage Check", "BP, SpO2 & GCS Pulse check", 265, 210, "neutral", 190, 78, {
      metric: "<2m Triage",
    }),
    decisionNode("hosp3", "Critical / Trauma?", 510, 185, "amber", {
      metric: "ESI Score 1–2",
    }),
    shapeNode("hosp4a", "preparation", "3A. Prep Trauma Unit", "Oxygen, Defib & On-call Surgeon", 755, 95, "pink", 200, 78, {
      metric: "Code Red <60s",
    }),
    shapeNode("hosp5a", "process", "4A. Emergency ICU Admit", "Continuous bedside telemetry", 1010, 95, "pink", 195, 78, {
      metric: "ICU Monitored",
    }),
    shapeNode("hosp4b", "database", "3B. EHR Records Search", "Allergies & past medical history", 755, 315, "blue", 195, 84, {
      metric: "HL7 FHIR Sync",
    }),
    shapeNode("hosp5b", "document", "4B. Prescription / OPD", "Medication sheet & OPD advice", 1010, 320, "green", 190, 80, {
      metric: "Digital Rx",
    }),
    shapeNode("hosp6", "pill", "5. Treatment Done", "Discharge / Ward transfer", 1275, 220, "green", 170, 58, {
      metric: "Care Logged",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_h1", "hosp1", "hosp2", "#60a5fa"),
    edge("e_h2", "hosp2", "hosp3", "#60a5fa"),
    edge("e_h3_crit", "hosp3", "hosp4a", "#f43f5e", "dots", "Critical (Red)"),
    edge("e_h4a", "hosp4a", "hosp5a", "#f43f5e"),
    edge("e_h5a", "hosp5a", "hosp6", "#f43f5e"),
    edge("e_h3_non", "hosp3", "hosp4b", "#60a5fa", "dots", "Stable (Green)"),
    edge("e_h4b", "hosp4b", "hosp5b", "#60a5fa"),
    edge("e_h5b", "hosp5b", "hosp6", "#10b981"),
  ];

  return createDiagram("hospital", "Hospital Emergency Triage System", nodes, edges, {
    selectedScenarioId: "hospital-triage",
  });
}

// 19. Incident & Bug Escalation Matrix (Support & IT)
export function buildIncidentTemplate(): Diagram {
  const nodes: FlowNode[] = [
    shapeNode("inc1", "pill", "1. Incident Detected", "Datadog synthetic alert / Sentry error", 40, 220, "amber", 185, 58, {
      metric: "Alert Fired",
    }),
    cardNode("inc2", "2. Initial Triage", "Assess customer & revenue blast radius", 290, 205, "blue", "🔍", {
      metric: "<5m Triage",
    }),
    decisionNode("inc3", "Is P1 Critical?", 570, 185, "amber", {
      metric: "Severity Matrix",
    }),
    cardNode("inc4_p1", "3A. Page Commander", "Instant war room & status page update", 830, 85, "pink", "🚨", {
      metric: "P1 War Room",
    }),
    cardNode("inc5_fix", "4A. Emergency Hotfix", "Rollout canary patch with telemetry", 1110, 85, "pink", "🩹", {
      metric: "MTTR <30m",
    }),
    shapeNode("inc6_rca", "document", "5A. Blameless Post-Mortem", "Document root cause & guardrails", 1390, 90, "green", 195, 80, {
      metric: "Action Items",
    }),
    cardNode("inc4_p2", "3B. Create Jira Ticket", "Assign standard priority to squad", 830, 320, "blue", "🎫", {
      metric: "Jira Synced",
    }),
    shapeNode("inc5_sched", "pill", "4B. Next Sprint Schedule", "Prioritize within sprint backlog", 1115, 335, "neutral", 185, 58, {
      metric: "Sprint Ready",
    }),
  ];

  const edges: FlowEdge[] = [
    edge("e_inc1", "inc1", "inc2", "#60a5fa"),
    edge("e_inc2", "inc2", "inc3", "#60a5fa"),
    edge("e_inc3_yes", "inc3", "inc4_p1", "#f43f5e", "dots", "Yes (P1 Critical)"),
    edge("e_inc4_p1", "inc4_p1", "inc5_fix", "#f43f5e"),
    edge("e_inc5_fix", "inc5_fix", "inc6_rca", "#10b981", "dots", "Resolved"),
    edge("e_inc3_no", "inc3", "inc4_p2", "#60a5fa", "dots", "No (P2/P3)"),
    edge("e_inc4_p2", "inc4_p2", "inc5_sched", "#60a5fa"),
  ];

  return createDiagram("incident", "Incident & Bug Escalation Matrix", nodes, edges, {
    selectedScenarioId: "devops-incident",
  });
}

// Master Template Catalog (20 Production-Grade Templates across 6 Categories)
export const TEMPLATE_CATALOG: TemplateMeta[] = [
  {
    id: "template-hmc-inbound",
    name: "Hero MotoCorp — HMC Inbound Sales Bot",
    category: "AI & Telecom",
    description: "Complete HMC Advisor Priya flow: Sales FAQ, Retail Finance, Pin Code & Premia Dealers API, Dealer Visit, Offers, Exchange valuation, Test Ride & VIDA/Harley routing.",
    icon: "🏍️",
    badge: "Client Blueprint",
    nodeCount: 16,
    build: buildHmcInboundTemplate,
  },
  {
    id: "template-ai-voice",
    name: "Worxpertise Enterprise AI Voice Platform",
    category: "AI & Telecom",
    description: "Flagship voice orchestration: SIP trunking, WebRTC media bridge, STT, LLM reasoning, TTS synthesis, human transfer, and PostgreSQL analytics.",
    icon: "🎙️",
    badge: "Flagship",
    nodeCount: 10,
    build: buildAiVoicePlatformTemplate,
  },
  {
    id: "template-outbound-campaign",
    name: "Outbound AI Voice Campaign & Renewal Bot",
    category: "AI & Telecom",
    description: "TRAI DND-compliant predictive dialer with Answering Machine Detection (AMD), Hindi/English AI pitch, calendar confirmation & CRM disposition.",
    icon: "📣",
    badge: "Outbound AI",
    nodeCount: 9,
    build: buildOutboundCampaignTemplate,
  },
  {
    id: "template-rag-copilot",
    name: "Enterprise RAG AI Copilot & Guardrail Flow",
    category: "AI & Telecom",
    description: "PII-redacted hybrid vector retrieval (pgvector + BM25), hallucination confidence gating, grounded synthesis & human specialist handoff.",
    icon: "🧠",
    badge: "RAG + Voice",
    nodeCount: 8,
    build: buildRagSupportAgentTemplate,
  },
  {
    id: "template-ai-voice-storyline",
    name: "Worxpertise AI Voice Platform (Storyline Pitch Edition)",
    category: "AI & Telecom",
    description: "Executive presentation template with 4 structured story chapters (Ingress, Orchestration, Intelligence, Analytics) & client pitch metrics.",
    icon: "📑",
    badge: "Storyline Pitch",
    nodeCount: 10,
    build: buildAiVoicePlatformStorylineTemplate,
  },
  {
    id: "template-acd-routing",
    name: "Intelligent Call Center ACD & Skill Routing",
    category: "AI & Telecom",
    description: "Enterprise telephony ACD flow with conversational IVR, VIP priority queue, CRM screen-pop, WebRTC softphone & automated CSAT.",
    icon: "📞",
    nodeCount: 9,
    build: buildAcdRoutingTemplate,
  },
  {
    id: "template-crm-lead",
    name: "Omnichannel Lead-to-Deal CRM Automation",
    category: "Hardware & CRM",
    description: "Meta/Web/Missed-Call intake with <30s AI voice + WhatsApp speed-to-lead qualification, territory RM routing & 7-day nurture drip.",
    icon: "🎯",
    badge: "CRM Automation",
    nodeCount: 7,
    build: buildOmnichannelCrmLeadTemplate,
  },
  {
    id: "template-hdl",
    name: "HDL Customer Lifecycle Flow",
    category: "Hardware & CRM",
    description: "Multi-touchpoint customer engagement, lead prioritization, CRM scrub, omnichannel SMS/IVR execution, and experience metric tracking.",
    icon: "⚡",
    nodeCount: 8,
    build: buildHdlTemplate,
  },
  {
    id: "template-sso-gateway",
    name: "Zero-Trust Enterprise SSO & API Gateway",
    category: "Product & Auth",
    description: "SAML 2.0 / OIDC federation, <2ms Redis JWKS verification, OPA RBAC & quota gate, mTLS microservice routing & SOC2 audit stream.",
    icon: "🏛️",
    badge: "Zero-Trust",
    nodeCount: 7,
    build: buildOAuthSsoGatewayTemplate,
  },
  {
    id: "template-saas-billing",
    name: "SaaS Subscription & Metered Billing Engine",
    category: "Product & Auth",
    description: "Self-serve sandbox onboarding, real-time usage metering, Stripe/Razorpay auto-mandate, smart dunning retries & automated GST invoicing.",
    icon: "💳",
    badge: "Revenue Ops",
    nodeCount: 6,
    build: buildSaasBillingTemplate,
  },
  {
    id: "template-auth",
    name: "User Authentication & 2FA Flow",
    category: "Product & Auth",
    description: "Argon2id credential validation, brute-force rate limiting, two-factor OTP/TOTP verification, and RS256 JWT session issuance.",
    icon: "🔐",
    nodeCount: 9,
    build: buildAuthTemplate,
  },
  {
    id: "template-fraud-engine",
    name: "FinTech Real-Time Fraud Detection Engine",
    category: "Operations",
    description: "Sub-40ms transaction fraud scoring with Redis velocity cache, XGBoost risk threshold, AI step-up verification & ledger settlement.",
    icon: "🛡️",
    badge: "Real-Time ML",
    nodeCount: 9,
    build: buildFraudEngineTemplate,
  },
  {
    id: "template-banking",
    name: "FinTech Banking KYC & Loan Engine",
    category: "Operations",
    description: "DigiLocker eKYC manual input, CIBIL/Experian bureau API, core banking ledger, sanction letter, cooling window & instant disbursement.",
    icon: "🏦",
    nodeCount: 10,
    build: buildBankingTemplate,
  },
  {
    id: "template-ecommerce",
    name: "E-Commerce Order Fulfillment",
    category: "Operations",
    description: "Shopping cart checkout, UPI/Card payment gateway recovery, real-time ERP inventory lock, WMS packing & live courier tracking.",
    icon: "🛒",
    nodeCount: 8,
    build: buildEcommerceTemplate,
  },
  {
    id: "template-k8s-mesh",
    name: "Kubernetes GitOps & Service Mesh CI/CD",
    category: "DevOps",
    description: "Cloud-native deployment: Git push, Trivy SBOM scan, ArgoCD GitOps, Istio canary traffic splitting, Prometheus SLI checks & auto-rollback.",
    icon: "☸️",
    nodeCount: 8,
    build: buildK8sMeshTemplate,
  },
  {
    id: "template-etl",
    name: "Real-Time Big Data ETL Pipeline",
    category: "DevOps",
    description: "High-throughput I/O ingestion, Kafka partitioned logs, 5s watermark buffer, Spark schema transforms, Snowflake warehouse & live KPIs.",
    icon: "📡",
    nodeCount: 6,
    build: buildEtlTemplate,
  },
  {
    id: "template-cicd",
    name: "CI/CD Cloud Deployment Pipeline",
    category: "DevOps",
    description: "Automated Vitest/TypeScript suite, signed Docker multi-stage build, staging Kubernetes rollout, smoke checks & Blue/Green production.",
    icon: "🚀",
    nodeCount: 9,
    build: buildCicdTemplate,
  },
  {
    id: "template-itsm-helpdesk",
    name: "Automated ITSM Helpdesk & L1/L2 Triage",
    category: "Support & IT",
    description: "Omnichannel ticket/voice intake with CMDB classification, AI L1 self-heal automation, L2 resolver routing & SLA knowledge capture.",
    icon: "🛠️",
    badge: "ITSM Auto",
    nodeCount: 6,
    build: buildItsmHelpdeskTemplate,
  },
  {
    id: "template-hospital",
    name: "Hospital Emergency Triage System",
    category: "Support & IT",
    description: "ER vitals triage, Code Red trauma bay prep, ICU telemetry admission, HL7 FHIR EHR lookup & digital OPD prescription flow.",
    icon: "🏥",
    nodeCount: 8,
    build: buildHospitalTemplate,
  },
  {
    id: "template-incident",
    name: "Incident & Bug Escalation Matrix",
    category: "Support & IT",
    description: "Datadog alert triage, P1 war room dispatch, canary hotfix rollout, Jira squad escalation & blameless post-mortem documentation.",
    icon: "🚨",
    nodeCount: 8,
    build: buildIncidentTemplate,
  },
];
