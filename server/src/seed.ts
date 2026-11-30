import { prisma } from "./prisma.js";

async function main() {
  console.log("🌱 Checking and seeding enterprise workflow templates...");

  // Find admin user or first user
  let user = await prisma.user.findUnique({
    where: { email: "sachin.chauhan@worxpertise.com" },
  });

  if (!user) {
    user = await prisma.user.findFirst();
  }

  if (!user) {
    console.error("❌ No user found in database to associate template with. Please register or seed users first.");
    process.exit(1);
  }

  console.log(`👤 Target user: ${user.name} (${user.email}, id: ${user.id})`);

  const templateName = "Worxpertise AI Voice Platform (Storyline Pitch Edition)";

  const existing = await prisma.diagram.findFirst({
    where: {
      userId: user.id,
      name: templateName,
    },
  });

  if (existing) {
    console.log(`✅ "${templateName}" already exists in user's workflow list (id: ${existing.id}).`);
    return;
  }

  const nodes = [
    {
      id: "v_sip",
      type: "pill",
      position: { x: 40, y: 220 },
      data: {
        title: "1. Inbound SIP Call",
        subtitle: "PSTN / Asterisk Trunk (G.711)",
        accent: "blue",
        width: 190,
        height: 60,
        glow: true,
        chapter: "Phase 1: Ingress & Media Transport",
        chapterIndex: 1,
        metric: "<12ms Jitter",
        healthStatus: "healthy",
        storyNarrative: "Carrier-grade SIP trunking establishes carrier handoff and authenticates incoming voice packets.",
      },
    },
    {
      id: "v_bridge",
      type: "card",
      position: { x: 290, y: 205 },
      data: {
        title: "2. LiveKit Media Bridge",
        subtitle: "SIP to WebRTC audio conversion",
        accent: "blue",
        width: 230,
        height: 90,
        glow: true,
        icon: "📡",
        chapter: "Phase 1: Ingress & Media Transport",
        chapterIndex: 1,
        metric: "99.99% Stream Sync",
        healthStatus: "healthy",
        storyNarrative: "Bridges legacy telecom G.711 RTP to bidirectional Opus WebRTC streams with zero packet loss.",
      },
    },
    {
      id: "v_agent",
      type: "card",
      position: { x: 580, y: 205 },
      data: {
        title: "3. Worxpertise Voice Agent",
        subtitle: "Real-Time Orchestration & VAD",
        accent: "green",
        width: 240,
        height: 90,
        glow: true,
        icon: "🤖",
        chapter: "Phase 2: Voice Orchestration & VAD",
        chapterIndex: 2,
        metric: "<65ms VAD Cutoff",
        healthStatus: "healthy",
        storyNarrative: "Core Worxpertise engine monitors speech boundaries, interrupts gracefully, and coordinates AI microservices.",
      },
    },
    {
      id: "v_stt",
      type: "card",
      position: { x: 880, y: 90 },
      data: {
        title: "4. Deepgram Real-Time STT",
        subtitle: "Fast streaming speech transcription",
        accent: "neutral",
        width: 230,
        height: 90,
        glow: true,
        icon: "🎙️",
        chapter: "Phase 3: Real-Time Intelligence & Speech",
        chapterIndex: 3,
        metric: "120ms Fast-STT",
        healthStatus: "healthy",
        storyNarrative: "Nova-2 streaming models transcribe spoken caller words with 98.2% Indian and US English accent precision.",
      },
    },
    {
      id: "v_llm",
      type: "card",
      position: { x: 1170, y: 90 },
      data: {
        title: "5. LLM Reasoning Engine",
        subtitle: "Intent classification & tool routing",
        accent: "amber",
        width: 230,
        height: 90,
        glow: true,
        icon: "🧠",
        chapter: "Phase 3: Real-Time Intelligence & Speech",
        chapterIndex: 3,
        metric: "99.1% Intent Acc",
        healthStatus: "healthy",
        storyNarrative: "Zero-shot domain prompt reasoning matches customer intent and invokes enterprise CRM tools in parallel.",
      },
    },
    {
      id: "v_tts",
      type: "card",
      position: { x: 1460, y: 90 },
      data: {
        title: "6. Cartesia Real-Time TTS",
        subtitle: "Low-latency voice packet generation",
        accent: "green",
        width: 230,
        height: 90,
        glow: true,
        icon: "🔊",
        chapter: "Phase 3: Real-Time Intelligence & Speech",
        chapterIndex: 3,
        metric: "<85ms First-Byte",
        healthStatus: "healthy",
        storyNarrative: "Generates expressive, natural-sounding voice response packets streamed straight to caller's ear.",
      },
    },
    {
      id: "v_esc",
      type: "decision",
      position: { x: 880, y: 310 },
      data: {
        title: "Transfer Needed?",
        subtitle: "Sentiment / complex query evaluation",
        accent: "amber",
        width: 140,
        height: 140,
        glow: true,
        chapter: "Phase 4: Analytics & Escalation",
        chapterIndex: 4,
        metric: "88% Autonomous Rate",
        healthStatus: "healthy",
        storyNarrative: "Real-time sentiment analyzer and confidence threshold evaluate if human specialist assistance is required.",
      },
    },
    {
      id: "v_human",
      type: "card",
      position: { x: 1170, y: 320 },
      data: {
        title: "7A. Human Agent Transfer",
        subtitle: "Warm SIP transfer with caller context",
        accent: "pink",
        width: 230,
        height: 90,
        glow: true,
        icon: "👩‍💼",
        chapter: "Phase 4: Analytics & Escalation",
        chapterIndex: 4,
        metric: "<3s Warm Transfer",
        healthStatus: "healthy",
        storyNarrative: "Warm SIP referral transfers the call with live transcript pre-loaded on the agent's CRM screen.",
      },
    },
    {
      id: "v_db",
      type: "database",
      position: { x: 1460, y: 310 },
      data: {
        title: "7B. PostgreSQL Analytics",
        subtitle: "Audio recordings, transcripts & CSAT",
        accent: "blue",
        width: 200,
        height: 85,
        glow: true,
        chapter: "Phase 4: Analytics & Escalation",
        chapterIndex: 4,
        metric: "100% HIPAA/SOC2",
        healthStatus: "healthy",
        storyNarrative: "Securely logs dual-channel audio, token usage, latency percentiles, and AI conversation analytics.",
      },
    },
    {
      id: "v_webhook",
      type: "card",
      position: { x: 1730, y: 320 },
      data: {
        title: "8. Post-Call Webhook",
        subtitle: "Dispatch structured event to CRM",
        accent: "green",
        width: 220,
        height: 90,
        glow: true,
        icon: "🔗",
        chapter: "Phase 4: Analytics & Escalation",
        chapterIndex: 4,
        metric: "<200ms Webhook SLA",
        healthStatus: "healthy",
        storyNarrative: "Dispatches automated disposition, CRM ticket resolution, and NPS telemetry to client enterprise APIs.",
      },
    },
  ];

  const edges = [
    { id: "e_v1", source: "v_sip", target: "v_bridge", type: "animated", data: { color: "#60a5fa", animation: "dots", speed: 2, lineStyle: "solid", path: "smoothstep", label: "SIP INVITE" } },
    { id: "e_v2", source: "v_bridge", target: "v_agent", type: "animated", data: { color: "#60a5fa", animation: "dots", speed: 2, lineStyle: "solid", path: "smoothstep", label: "WebRTC Audio" } },
    { id: "e_v3_stt", source: "v_agent", target: "v_stt", type: "animated", data: { color: "#60a5fa", animation: "dots", speed: 2, lineStyle: "solid", path: "smoothstep", label: "Audio Stream" } },
    { id: "e_v4_llm", source: "v_stt", target: "v_llm", type: "animated", data: { color: "#a78bfa", animation: "dots", speed: 2, lineStyle: "solid", path: "smoothstep", label: "Transcript" } },
    { id: "e_v5_tts", source: "v_llm", target: "v_tts", type: "animated", data: { color: "#f59e0b", animation: "dots", speed: 2, lineStyle: "solid", path: "smoothstep", label: "AI Tokens" } },
    { id: "e_v6_bot", source: "v_tts", target: "v_agent", type: "animated", data: { color: "#10b981", animation: "dots", speed: 2, lineStyle: "solid", path: "smoothstep", label: "Synthetic Voice" } },
    { id: "e_v3_esc", source: "v_agent", target: "v_esc", type: "animated", data: { color: "#fbbf24", animation: "dots", speed: 2, lineStyle: "solid", path: "smoothstep" } },
    { id: "e_vesc_yes", source: "v_esc", target: "v_human", type: "animated", data: { color: "#f43f5e", animation: "dots", speed: 2, lineStyle: "solid", path: "smoothstep", label: "Yes (Escalate)" } },
    { id: "e_vesc_no", source: "v_esc", target: "v_db", type: "animated", data: { color: "#10b981", animation: "dots", speed: 2, lineStyle: "solid", path: "smoothstep", label: "No (Autonomous)" } },
    { id: "e_vdb_hook", source: "v_db", target: "v_webhook", type: "animated", data: { color: "#10b981", animation: "dots", speed: 2, lineStyle: "solid", path: "smoothstep", label: "Delivery" } },
  ];

  const diagram = await prisma.diagram.create({
    data: {
      name: templateName,
      nodes,
      edges,
      theme: "dark",
      isPublic: true,
      userId: user.id,
    },
  });

  console.log(`🎉 Successfully created "${templateName}" (id: ${diagram.id}) for user ${user.email}!`);
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
