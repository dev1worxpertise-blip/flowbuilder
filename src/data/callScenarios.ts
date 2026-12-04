/**
 * Worxpertise AI Voice Platform - Customer Journey Call Scenarios
 * Realistic enterprise telecom call dialogs mapped to architecture nodes.
 */

import type { TranscriptMessage, CallScenario } from "../types";
export type { TranscriptMessage, CallScenario };

export const CALL_SCENARIOS: CallScenario[] = [
  {
    id: "hmc-inbound-sales",
    name: "HMC Inbound — Hero MotoCorp Sales, Finance & Test Ride",
    shortLabel: "HMC Inbound: Sales",
    icon: "🏍️",
    description:
      "Hero MotoCorp AI Advisor (Priya) handles Sales FAQ, Retail Finance, Pin Code Premia Dealership lookup, Offers API, 2-Wheeler Exchange & Test Ride booking.",
    caller: {
      name: "Rohan Sharma",
      phone: "+91 72900 80900",
      verified: true,
      tier: "Advisor: Priya • Sales",
    },
    messages: [
      {
        id: "hmc_s1",
        sender: "system",
        text: "Inbound call landed on Hero MotoCorp SIP Trunk. LiveKit WebRTC media bridge connected & recording started.",
        timeOffset: "00:01",
        targetNodeId: "hmc_sip",
        triggerNodeKeywords: ["inbound sip call", "hmc trunk", "iax2 handoff", "sip invite", "media session"],
      },
      {
        id: "hmc_s2",
        sender: "bot",
        text: "Namaskar! Hero MotoCorp mein aapka swagat hai, mera naam Priya hai. Mai app ki kya sahayta kr sakti hun?",
        timeOffset: "00:02",
        targetNodeId: "hmc_priya",
        triggerNodeKeywords: ["advisor priya", "greeting", "ai agent joins", "campaign configuration"],
      },
      {
        id: "hmc_s3",
        sender: "customer",
        text: "Hi Priya, I am interested in Sales inquiry for a Hero Xtreme 160R 4V premium bike.",
        timeOffset: "00:05",
        targetNodeId: "hmc_priya",
        triggerNodeKeywords: ["advisor priya", "customer intent", "audio streaming", "live transcription"],
        latencyMs: 95,
      },
      {
        id: "hmc_s4",
        sender: "bot",
        text: "Ji dhanyavaad. Me apki isme poori help krungi, Batana chahungi ki yh call training ke liye record ki jayegi.",
        timeOffset: "00:07",
        targetNodeId: "hmc_rec",
        triggerNodeKeywords: ["call recording disclosure", "recording disclosure", "start recording"],
      },
      {
        id: "hmc_s5",
        sender: "system",
        text: "Intent Identified: SALES (Model confirmed: Hero Xtreme 160R 4V). Querying HMC FAQ Excel Knowledge Base; repetitive queries filtered.",
        subtext: "Intent=SALES | Model=Xtreme_160R_4V | Segment=PREMIUM",
        timeOffset: "00:09",
        targetNodeId: "hmc_intent",
        triggerNodeKeywords: ["customer intent", "llm request", "generate response"],
        latencyMs: 42,
      },
      {
        id: "hmc_s6",
        sender: "bot",
        text: "Shall I walk you through Hero Xtreme 160R 4V features, or would you prefer to complete your purchase now?",
        timeOffset: "00:11",
        targetNodeId: "hmc_faq",
        triggerNodeKeywords: ["hmc sales faq", "sales faq", "text-to-speech request", "generated speech"],
      },
      {
        id: "hmc_s7",
        sender: "customer",
        text: "Yes, please share the short features and let me know payment options.",
        timeOffset: "00:14",
        targetNodeId: "hmc_faq",
        triggerNodeKeywords: ["hmc sales faq", "faq engine", "audio streaming", "live transcription"],
      },
      {
        id: "hmc_s8",
        sender: "bot",
        text: "From HMC FAQ: Hero Xtreme 160R 4V features a 163.2cc 4-valve oil-cooled engine, USD front forks, dual-channel ABS & smart connectivity. Will you be buying it through cash payment or finance?",
        timeOffset: "00:16",
        targetNodeId: "hmc_model",
        triggerNodeKeywords: ["features & retail finance", "retail finance", "pronunciation processing", "text-to-speech request"],
        latencyMs: 118,
      },
      {
        id: "hmc_s9",
        sender: "customer",
        text: "I would like to opt for Retail Finance.",
        timeOffset: "00:20",
        targetNodeId: "hmc_model",
        triggerNodeKeywords: ["features & retail finance", "retail finance", "tool required"],
      },
      {
        id: "hmc_s10",
        sender: "bot",
        text: "Sure! As per our Finance FAQ, Hero Retail Finance offers fast digital approval with low down payment and flexible EMIs. May I know your pin code to locate the nearest dealership and to suggest you the best price?",
        timeOffset: "00:22",
        targetNodeId: "hmc_model",
        triggerNodeKeywords: ["features & retail finance", "retail finance", "generate response", "live conversation"],
      },
      {
        id: "hmc_s11",
        sender: "customer",
        text: "My pin code is 110001.",
        timeOffset: "00:26",
        targetNodeId: "hmc_pin",
        triggerNodeKeywords: ["pin code & premia", "pin code", "audio streaming"],
      },
      {
        id: "hmc_s12",
        sender: "system",
        text: "Pin Code API invoked (110001). Premium model detected -> filtering HERO PREMIA DEALERS ONLY. 4 nearest dealers returned.",
        subtext: "GET /api/hmc/dealers?pincode=110001&premiaOnly=true -> 200 OK (4 dealers)",
        timeOffset: "00:28",
        targetNodeId: "hmc_pin",
        triggerNodeKeywords: ["pin code & premia", "premia api", "rest api invocation", "tool invocation log"],
        latencyMs: 68,
      },
      {
        id: "hmc_s13",
        sender: "bot",
        text: "Here are the 4 nearest Hero Premia dealers for pin code 110001: 1) Apex Hero Premia CP, 2) Capital Moto Premia Karol Bagh, 3) Metro Hero Premia South Ex, 4) Triumph Hero Premia Noida. Which dealer would you like to select?",
        timeOffset: "00:30",
        targetNodeId: "hmc_pin",
        triggerNodeKeywords: ["pin code & premia", "premia api", "text-to-speech request"],
      },
      {
        id: "hmc_s14",
        sender: "customer",
        text: "Apex Hero Premia CP please.",
        timeOffset: "00:34",
        targetNodeId: "hmc_visit",
        triggerNodeKeywords: ["dealer visit schedule", "dealer visit", "live transcription"],
      },
      {
        id: "hmc_s15",
        sender: "bot",
        text: "Thank you for selecting Apex Hero Premia CP. When do you want to visit dealer?",
        timeOffset: "00:36",
        targetNodeId: "hmc_visit",
        triggerNodeKeywords: ["dealer visit schedule", "dealer visit", "live conversation"],
      },
      {
        id: "hmc_s16",
        sender: "customer",
        text: "Please confirm my visit for this Saturday at 11:30 AM.",
        timeOffset: "00:39",
        targetNodeId: "hmc_visit",
        triggerNodeKeywords: ["dealer visit schedule", "dealer visit", "audio streaming"],
      },
      {
        id: "hmc_s17",
        sender: "system",
        text: "Offers API & 2-Wheeler Exchange API queried for Apex Hero Premia CP. Visit confirmation SMS queued.",
        subtext: "GET /api/hmc/offers?dealer=APEX_CP & POST /api/hmc/exchange/estimate",
        timeOffset: "00:41",
        targetNodeId: "hmc_offers",
        triggerNodeKeywords: ["offers & exchange", "exchange api", "rest api invocation", "api response"],
        latencyMs: 74,
      },
      {
        id: "hmc_s18",
        sender: "bot",
        text: "Thank you, you will receive a confirmation message with your visit schedule shortly. Mr. Rohan, I'm glad to tell you that there are some special offers available right-now that you can take advantage of. I would also like to share that we have excellent exchange offers for 2 wheelers. Would you like to avail our exchange offer?",
        timeOffset: "00:43",
        targetNodeId: "hmc_offers",
        triggerNodeKeywords: ["offers & exchange", "exchange api", "text-to-speech request"],
      },
      {
        id: "hmc_s19",
        sender: "customer",
        text: "Yes, I want to exchange my 2020 Glamour 125. Ok, confirm my visit with test ride.",
        timeOffset: "00:48",
        targetNodeId: "hmc_offers",
        triggerNodeKeywords: ["offers & exchange", "exchange api", "audio streaming"],
      },
      {
        id: "hmc_s20",
        sender: "system",
        text: "Scenario 1 (API Value Found): Est. exchange ₹44,500. (Fallback Scenario 2 if unavailable: advise customer to visit dealership for best exchange value).",
        timeOffset: "00:50",
        targetNodeId: "hmc_offers",
        triggerNodeKeywords: ["offers & exchange", "exchange api", "api response"],
      },
      {
        id: "hmc_s21",
        sender: "bot",
        text: "Thank you Mr. Rohan. You are scheduled to visit our dealer on Saturday 11:30 AM — do carry your driving license to enjoy the test ride. We look forward to welcoming you to Hero MotoCorp family.",
        timeOffset: "00:52",
        targetNodeId: "hmc_closing",
        triggerNodeKeywords: ["test ride & closing", "dealer visit & test ride", "live conversation", "generated speech"],
      },
      {
        id: "hmc_s22",
        sender: "system",
        text: "Call completed gracefully. Recording, HMC Sales lead, dealer booking & CSAT archived to PostgreSQL.",
        timeOffset: "00:56",
        targetNodeId: "hmc_db",
        triggerNodeKeywords: ["call data storage", "structured analysis", "post-call webhook"],
      },
    ],
  },
  {
    id: "hmc-service-transfer",
    name: "HMC Inbound — Service, Parts, Complaints & Human Transfer",
    shortLabel: "HMC Service & Transfer",
    icon: "🔧",
    description:
      "Routes non-Sales HMC inquiries (Service, Parts, Complaints, Technical Support, Retail Finance, General Query) to live human specialists with call recording disclosure.",
    caller: {
      name: "Ankit Verma",
      phone: "+91 72900 80900",
      verified: true,
      tier: "Advisor: Priya • Service",
    },
    messages: [
      {
        id: "hmc_t1",
        sender: "system",
        text: "SIP INVITE received on HMC Inbound Trunk. Call recording & WebRTC session active.",
        timeOffset: "00:01",
        targetNodeId: "hmc_sip",
        triggerNodeKeywords: ["inbound sip call", "hmc trunk", "iax2 handoff", "sip invite"],
      },
      {
        id: "hmc_t2",
        sender: "bot",
        text: "Namaskar! Hero MotoCorp mein aapka swagat hai, mera naam Priya hai. Mai app ki kya sahayta kr sakti hun?",
        timeOffset: "00:02",
        targetNodeId: "hmc_priya",
        triggerNodeKeywords: ["advisor priya", "greeting", "ai agent joins"],
      },
      {
        id: "hmc_t3",
        sender: "customer",
        text: "Hello, I have a Service and genuine Spare Parts complaint for my Splendor Plus.",
        timeOffset: "00:05",
        targetNodeId: "hmc_priya",
        triggerNodeKeywords: ["advisor priya", "audio streaming", "live transcription"],
        latencyMs: 92,
      },
      {
        id: "hmc_t4",
        sender: "bot",
        text: "Ji dhanyavaad. Me apki isme poori help krungi, Batana chahungi ki yh call training ke liye record ki jayegi.",
        timeOffset: "00:07",
        targetNodeId: "hmc_rec",
        triggerNodeKeywords: ["call recording disclosure", "recording disclosure", "start recording"],
      },
      {
        id: "hmc_t5",
        sender: "system",
        text: "Intent Identified: SERVICE / PARTS / COMPLAINT (Non-Sales route). Escalation Condition = HUMAN_TRANSFER (Business Hours 9 AM - 6 PM Mon-Sun verified).",
        timeOffset: "00:09",
        targetNodeId: "hmc_intent",
        triggerNodeKeywords: ["customer intent", "business hours", "llm request", "human transfer?"],
        latencyMs: 48,
      },
      {
        id: "hmc_t6",
        sender: "bot",
        text: "Please hold, I am transferring your call to an expert who will help resolve your concern.",
        timeOffset: "00:11",
        targetNodeId: "hmc_transfer",
        triggerNodeKeywords: ["human agent transfer", "transfer request", "human transfer?"],
      },
      {
        id: "hmc_t7",
        sender: "system",
        text: "IAX2 Warm Transfer initiated to Hero MotoCorp Service Desk Queue with caller context & recording flag.",
        timeOffset: "00:13",
        targetNodeId: "hmc_transfer",
        triggerNodeKeywords: ["human agent transfer", "iax2 transfer", "human agent"],
      },
      {
        id: "hmc_t8",
        sender: "agent",
        text: "Hello Ankit, I am Vikram from Hero MotoCorp Service Support. Priya has shared your vehicle & complaint summary—let's resolve this right away.",
        timeOffset: "00:15",
        targetNodeId: "hmc_transfer",
        triggerNodeKeywords: ["human agent transfer", "human agent", "live conversation"],
      },
      {
        id: "hmc_t9",
        sender: "system",
        text: "Call archived to PostgreSQL. (Note: Outside 9:00 AM–6:00 PM Mon–Sun, bot plays Off-Hour script automatically).",
        timeOffset: "00:18",
        targetNodeId: "hmc_db",
        triggerNodeKeywords: ["call data storage", "structured analysis"],
      },
    ],
  },
  {
    id: "hmc-vida-harley",
    name: "HMC Inbound — VIDA EV & Harley-Davidson Routing",
    shortLabel: "HMC VIDA & Harley",
    icon: "⚡",
    description:
      "Demonstrates VIDA electric scooter cross-sell to Destini/Xoom with 1800-266-8432 fallback, Harley-Davidson routing (1800-103-8903), and API/without-test-ride closings.",
    caller: {
      name: "Neha Kapoor",
      phone: "+91 72900 80900",
      verified: true,
      tier: "Advisor: Priya • EV",
    },
    messages: [
      {
        id: "hmc_vh1",
        sender: "bot",
        text: "Namaskar! Hero MotoCorp mein aapka swagat hai, mera naam Priya hai. Mai app ki kya sahayta kr sakti hun?",
        timeOffset: "00:02",
        targetNodeId: "hmc_priya",
        triggerNodeKeywords: ["advisor priya", "greeting", "ai agent joins"],
      },
      {
        id: "hmc_vh2",
        sender: "customer",
        text: "Hi Priya, I want details about the VIDA electric scooter.",
        timeOffset: "00:05",
        targetNodeId: "hmc_intent",
        triggerNodeKeywords: ["customer intent", "audio streaming", "live transcription"],
      },
      {
        id: "hmc_vh3",
        sender: "bot",
        text: "Ji dhanyavaad. Me apki isme poori help krungi, Batana chahungi ki yh call training ke liye record ki jayegi. I'd be happy to help you with the VIDA electric scooter! Before that may I know are you also interested in exploring other scooter like Destini, or Xoom?",
        timeOffset: "00:07",
        targetNodeId: "hmc_vida",
        triggerNodeKeywords: ["vida ev router", "vida ev", "generate response"],
      },
      {
        id: "hmc_vh4",
        sender: "customer",
        text: "No, I am only looking for VIDA right now. Also, can you share details on Harley-Davidson?",
        timeOffset: "00:12",
        targetNodeId: "hmc_harley",
        triggerNodeKeywords: ["harley-davidson desk", "harley", "audio streaming"],
      },
      {
        id: "hmc_vh5",
        sender: "bot",
        text: "For detailed information regarding VIDA, please contact VIDA Customer Support at 1 800 266 8432. And wonderful choice! For detailed information regarding Harley please contact Harley Customer Support at 1 800 103 8903. Is there anything else I can assist you with?",
        timeOffset: "00:15",
        targetNodeId: "hmc_vida",
        triggerNodeKeywords: ["vida ev router", "harley-davidson desk", "text-to-speech request"],
      },
      {
        id: "hmc_vh6",
        sender: "customer",
        text: "No thanks, I also don't need a test ride today.",
        timeOffset: "00:20",
        targetNodeId: "hmc_closing",
        triggerNodeKeywords: ["test ride & closing", "dealer visit & test ride", "live conversation"],
      },
      {
        id: "hmc_vh7",
        sender: "bot",
        text: "Thank you for giving your time to Hero MotoCorp have a great day.",
        timeOffset: "00:22",
        targetNodeId: "hmc_closing",
        triggerNodeKeywords: ["test ride & closing", "dealer visit & test ride", "generated speech"],
      },
      {
        id: "hmc_vh8",
        sender: "system",
        text: "Call ended cleanly (Without Test Ride flow). Telemetry & lead tags stored in PostgreSQL.",
        timeOffset: "00:25",
        targetNodeId: "hmc_db",
        triggerNodeKeywords: ["call data storage", "structured analysis"],
      },
    ],
  },
  {
    id: "outbound-campaign",
    name: "Outbound AI Voice Campaign & Reminder",
    shortLabel: "Outbound Campaign",
    icon: "📞",
    description: "Worxpertise automated dialer initiates call to customer; AI agent interacts, confirms appointment, and triggers webhook.",
    caller: {
      name: "Vikram Malhotra",
      phone: "+91 97112 55819",
      verified: true,
      tier: "Enterprise Partner",
    },
    messages: [
      {
        id: "o1",
        sender: "system",
        text: "Outbound campaign dialer placed SIP call via Asterisk Server. LiveKit media bridge connected.",
        timeOffset: "00:01",
        triggerNodeKeywords: ["call initiated", "dialer", "asterisk", "sip invite", "campaign configuration"],
      },
      {
        id: "o2",
        sender: "customer",
        text: "Hello?",
        timeOffset: "00:02",
        triggerNodeKeywords: ["voice activity detection", "audio streaming", "live transcription"],
      },
      {
        id: "o3",
        sender: "bot",
        text: "Hello Vikram! This is Worxpertise automated assistant calling regarding your scheduled architecture review meeting tomorrow at 11:00 AM. Are you available?",
        timeOffset: "00:04",
        triggerNodeKeywords: ["ai agent", "session ready", "text-to-speech request", "generated speech"],
      },
      {
        id: "o4",
        sender: "customer",
        text: "Yes, I will be attending the review meeting.",
        timeOffset: "00:07",
        triggerNodeKeywords: ["voice activity detection", "live transcription", "llm request"],
      },
      {
        id: "o5",
        sender: "system",
        text: "LLM confirmed intent: MEETING_CONFIRMED. Updating calendar webhook.",
        subtext: "POST https://api.worxpertise.internal/meetings/confirm",
        timeOffset: "00:09",
        triggerNodeKeywords: ["tool required", "client api invocation", "api response"],
        latencyMs: 74,
      },
      {
        id: "o6",
        sender: "bot",
        text: "Wonderful! Your attendance has been confirmed, and a calendar invite reminder will be sent 1 hour prior. Have a great day!",
        timeOffset: "00:11",
        triggerNodeKeywords: ["return conversational audio", "live voice conversation"],
      },
      {
        id: "o7",
        sender: "system",
        text: "Call completed. Campaign result logged as CONFIRMED in PostgreSQL analytics datastore.",
        timeOffset: "00:14",
        triggerNodeKeywords: ["call data storage", "structured analysis", "post-call webhook"],
      },
    ],
  },
  {
    id: "human-escalation",
    name: "Urgent Escalation & Warm Human Transfer",
    shortLabel: "Human Escalation",
    icon: "🚨",
    description: "Detects urgency or complex request; AI bot initiates warm SIP/IAX2 transfer to live support executive with full context.",
    caller: {
      name: "Amit Patel",
      phone: "+91 97430 11928",
      verified: true,
      tier: "Corporate VIP",
    },
    messages: [
      {
        id: "h1",
        sender: "system",
        text: "Inbound call detected. High-priority VIP route engaged.",
        timeOffset: "00:01",
        triggerNodeKeywords: ["call initiated", "iax2 handoff", "customer context"],
      },
      {
        id: "h2",
        sender: "bot",
        text: "Worxpertise Priority Desk. How may I help you, Amit?",
        timeOffset: "00:02",
        triggerNodeKeywords: ["ai agent", "session ready"],
      },
      {
        id: "h3",
        sender: "customer",
        text: "I am facing an urgent production API outage! I need to speak to a senior technical manager immediately!",
        timeOffset: "00:04",
        triggerNodeKeywords: ["voice activity detection", "audio streaming", "live transcription"],
      },
      {
        id: "h4",
        sender: "system",
        text: "Urgent Sentiment detected: PRODUCTION_INCIDENT. Route condition met: HUMAN_ESCALATION required.",
        timeOffset: "00:06",
        triggerNodeKeywords: ["llm request", "ai response generation", "tool required"],
        latencyMs: 65,
      },
      {
        id: "h5",
        sender: "bot",
        text: "I completely understand, Amit. I am immediately transferring your call to Priya, our Senior Operations Manager, with full incident details.",
        timeOffset: "00:08",
        triggerNodeKeywords: ["text-to-speech request", "voice delivery", "human transfer"],
      },
      {
        id: "h6",
        sender: "system",
        text: "IAX2 warm transfer initiated to Asterisk Human Queue (Skill: INCIDENT_RESPONSE). Full context & audio forwarded.",
        timeOffset: "00:10",
        triggerNodeKeywords: ["transfer request", "iax2 transfer", "human escalation", "human agent"],
      },
      {
        id: "h7",
        sender: "agent",
        text: "Hello Amit, this is Priya from Senior Support. I have your server logs open on my screen right now. Let's resolve this immediately.",
        timeOffset: "00:12",
        triggerNodeKeywords: ["human agent", "live voice conversation"],
      },
      {
        id: "h8",
        sender: "customer",
        text: "Thank you Priya, the gateway started returning 504 gateway timeouts at 2:10 PM...",
        timeOffset: "00:15",
        triggerNodeKeywords: ["human agent", "call data storage", "structured analysis"],
      },
    ],
  },
  {
    id: "telecom-acd",
    name: "Intelligent Call Center ACD & Skill Routing",
    shortLabel: "ACD & Skill Routing",
    icon: "📞",
    description: "Enterprise telephony ACD flow with conversational IVR, VIP priority queue, and CRM softphone handoff.",
    caller: {
      name: "Sunita Verma",
      phone: "+91 98114 77201",
      verified: true,
      tier: "Diamond Partner",
    },
    messages: [
      {
        id: "acd_m1",
        sender: "system",
        text: "PSTN Call arrived on Toll-Free DID trunk. SIP INVITE accepted by Asterisk PBX.",
        timeOffset: "00:01",
        triggerNodeKeywords: ["customer dial-in", "did trunk", "sip", "dialer"],
      },
      {
        id: "acd_m2",
        sender: "bot",
        text: "Thank you for calling Worxpertise Global Support. Please state the reason for your call in a few words.",
        timeOffset: "00:03",
        triggerNodeKeywords: ["conversational ivr", "intent", "session ready"],
      },
      {
        id: "acd_m3",
        sender: "customer",
        text: "I need to discuss our enterprise contract renewal and upgrade our voice concurrency channels.",
        timeOffset: "00:06",
        triggerNodeKeywords: ["speech intent", "audio streaming", "live transcription"],
        latencyMs: 105,
      },
      {
        id: "acd_m4",
        sender: "system",
        text: "CRM Lookup matched phone +91 98114 77201: Sunita Verma (Diamond Partner, ARR: $250k). Priority routing rule engaged.",
        subtext: "Skill required: ENTERPRISE_ACCOUNTS | Queue: VIP_FASTLANE (<10s SLA)",
        timeOffset: "00:08",
        triggerNodeKeywords: ["crm customer lookup", "vip platinum tier", "priority vip queue"],
        latencyMs: 42,
      },
      {
        id: "acd_m5",
        sender: "bot",
        text: "Welcome back Sunita! As a Diamond Partner, I am connecting you directly with Vikram, your Dedicated Enterprise Account Director.",
        timeOffset: "00:10",
        triggerNodeKeywords: ["priority vip queue", "screen-pop", "softphone"],
        latencyMs: 95,
      },
      {
        id: "acd_m6",
        sender: "system",
        text: "Screen-Pop event pushed to Agent Softphone WebRTC interface with full contract history.",
        timeOffset: "00:12",
        triggerNodeKeywords: ["screen-pop", "softphone", "live agent"],
      },
      {
        id: "acd_m7",
        sender: "agent",
        text: "Hello Sunita, Vikram here. Great to hear from you! I see you are looking to expand voice concurrency. Let's get that setup for you right now.",
        timeOffset: "00:14",
        triggerNodeKeywords: ["live agent interaction", "agent transfer"],
      },
      {
        id: "acd_m8",
        sender: "customer",
        text: "Perfect, Vikram! We are launching our peak campaign next Monday and need 500 concurrent SIP channels.",
        timeOffset: "00:18",
        triggerNodeKeywords: ["live agent", "call data storage"],
      },
      {
        id: "acd_m9",
        sender: "system",
        text: "Call completed successfully. Automated post-call CSAT rating: 5/5 Stars. Call recording saved to S3/Postgres.",
        timeOffset: "00:22",
        triggerNodeKeywords: ["automated csat survey", "post-call", "storage"],
      },
    ],
  },
  {
    id: "fraud-verification",
    name: "FinTech Immediate Fraud Alert & Card Verification",
    shortLabel: "Fraud Verification",
    icon: "🛡️",
    description: "Automated real-time fraud alert call: bot detects high-risk anomaly, alerts cardholder, and takes immediate security action.",
    caller: {
      name: "Rohan Mehra",
      phone: "+91 99302 11984",
      verified: true,
      tier: "Corporate Platinum",
    },
    messages: [
      {
        id: "fr_m1",
        sender: "system",
        text: "Transaction Alert: ₹84,500 at Luxury Retail London, UK on Card ending in 4109. ML Risk Score: 92/100 (HIGH RISK).",
        subtext: "Triggering automated outbound customer voice verification via Worxpertise Telephony.",
        timeOffset: "00:01",
        triggerNodeKeywords: ["payment transaction", "fraud engine", "risk score"],
      },
      {
        id: "fr_m2",
        sender: "bot",
        text: "Hello Rohan, this is an urgent security alert from Worxpertise Fraud Prevention regarding your Corporate Platinum Card ending in 4109. Did you authorize a transaction of ₹84,500 in London just now?",
        timeOffset: "00:03",
        triggerNodeKeywords: ["step-up 2fa challenge", "ai agent", "voice delivery"],
      },
      {
        id: "fr_m3",
        sender: "customer",
        text: "No! I am currently in Mumbai, I did not make that transaction at all!",
        timeOffset: "00:07",
        triggerNodeKeywords: ["voice activity detection", "audio streaming", "live transcription"],
        latencyMs: 90,
      },
      {
        id: "fr_m4",
        sender: "system",
        text: "Customer confirmed FRAUDULENT_ACTIVITY. SecOps API invoked: Card #4109 permanently frozen. Dispute case #FR-9942 opened.",
        timeOffset: "00:09",
        triggerNodeKeywords: ["account freeze alert", "ml fraud engine", "secops"],
        latencyMs: 35,
      },
      {
        id: "fr_m5",
        sender: "bot",
        text: "I have immediately blocked your card to prevent any further charges. A temporary virtual card has been issued in your mobile app, and a replacement physical card will be delivered in 2 business days. Is there anything else I can secure for you?",
        timeOffset: "00:12",
        triggerNodeKeywords: ["instant approval", "sms receipt", "resolution"],
        latencyMs: 110,
      },
      {
        id: "fr_m6",
        sender: "customer",
        text: "No, thank you so much for the quick catch and immediate block!",
        timeOffset: "00:16",
        triggerNodeKeywords: ["voice activity detection", "call data storage"],
      },
      {
        id: "fr_m7",
        sender: "system",
        text: "SecOps dispute case confirmed. Confirmation SMS & Email dispatched. First Contact Resolution (FCR): 100%.",
        timeOffset: "00:19",
        targetNodeId: "fr7b",
        triggerNodeKeywords: ["sms receipt sent", "post-call", "storage"],
      },
    ],
  },
  {
    id: "hospital-triage",
    name: "Hospital Emergency Triage & ICU Dispatch",
    shortLabel: "Hospital ER Triage",
    icon: "🏥",
    description: "Emergency room AI triage desk: assesses vitals, detects Critical trauma cases, prepares ICU bay, and syncs EHR prescriptions.",
    caller: {
      name: "Meera Nair",
      phone: "+91 98204 55110",
      verified: true,
      tier: "ER Priority Care",
    },
    messages: [
      {
        id: "hosp_m1",
        sender: "system",
        text: "ER Helpline Intake connected. Caller linked to Emergency Dept Triage Desk.",
        subtext: "HL7 FHIR Patient Lookup ready • LiveKit Voice Bridge active",
        timeOffset: "00:01",
        targetNodeId: "hosp1",
        triggerNodeKeywords: ["patient arrival", "emergency dept", "er intake"],
      },
      {
        id: "hosp_m2",
        sender: "bot",
        text: "Hello, this is the Hospital Emergency Triage Desk. Please tell me the patient's main symptoms, breathing status, and current pulse or SpO2 if available.",
        timeOffset: "00:03",
        targetNodeId: "hosp2",
        triggerNodeKeywords: ["nurse triage check", "spo2", "gcs pulse"],
      },
      {
        id: "hosp_m3",
        sender: "customer",
        text: "My father is having severe chest pain, sweating heavily, and his SpO2 dropped to 88%!",
        timeOffset: "00:08",
        targetNodeId: "hosp2",
        triggerNodeKeywords: ["nurse triage check", "triage"],
        latencyMs: 92,
      },
      {
        id: "hosp_m4",
        sender: "system",
        text: "ESI Score 1 (CRITICAL / TRAUMA) flagged! Chest pain + SpO2 88% triggers Code Red Trauma protocol.",
        subtext: "Alerting On-Call Cardiologist & Trauma Bay 2",
        timeOffset: "00:10",
        targetNodeId: "hosp3",
        triggerNodeKeywords: ["critical / trauma", "critical", "esi score"],
        latencyMs: 38,
      },
      {
        id: "hosp_m5",
        sender: "bot",
        text: "I am triggering Code Red Emergency Preparation right now. Trauma Bay 2 with Oxygen and Defibrillator standby is ready, and our trauma surgeon is alerted at the gate.",
        timeOffset: "00:12",
        targetNodeId: "hosp4a",
        triggerNodeKeywords: ["prep trauma unit", "oxygen", "surgeon"],
      },
      {
        id: "hosp_m6",
        sender: "system",
        text: "Emergency ICU Admit queued. EHR allergies & past cardiac medications pre-loaded on bedside monitor.",
        timeOffset: "00:16",
        targetNodeId: "hosp5a",
        triggerNodeKeywords: ["emergency icu admit", "bedside telemetry", "icu"],
      },
      {
        id: "hosp_m7",
        sender: "customer",
        text: "Thank you! We are pulling into the ER ambulance bay in 2 minutes. Does the doctor have his allergy records?",
        timeOffset: "00:19",
        targetNodeId: "hosp4b",
        triggerNodeKeywords: ["ehr records search", "allergies", "medical history"],
        latencyMs: 88,
      },
      {
        id: "hosp_m8",
        sender: "bot",
        text: "Yes, his EHR allergies and prescription sheet have been synced directly to the attending doctor. Please proceed straight to Emergency Bay 2.",
        timeOffset: "00:22",
        targetNodeId: "hosp6",
        triggerNodeKeywords: ["treatment done", "discharge", "prescription"],
      },
    ],
  },
  {
    id: "ecommerce-support",
    name: "E-Commerce Order Fulfillment & Tracking",
    shortLabel: "E-Commerce Orders",
    icon: "🛒",
    description: "AI commerce assistant: handles checkout payment retries, ERP warehouse reservation, WMS packing, and live courier AWB tracking.",
    caller: {
      name: "Karan Malhotra",
      phone: "+91 98118 44210",
      verified: true,
      tier: "Prime Member",
    },
    messages: [
      {
        id: "ec_m1",
        sender: "system",
        text: "Order #ORD-88412 checkout event received. Invoking Payment Gateway check.",
        timeOffset: "00:01",
        targetNodeId: "ec1",
        triggerNodeKeywords: ["place order", "cart lock", "checkout"],
      },
      {
        id: "ec_m2",
        sender: "bot",
        text: "Hi Karan! Welcome to ExpressMart Order Support. I see you placed order #ORD-88412 — how can I help with your order today?",
        timeOffset: "00:03",
        targetNodeId: "ec2",
        triggerNodeKeywords: ["payment gateway", "razorpay", "stripe"],
      },
      {
        id: "ec_m3",
        sender: "customer",
        text: "My UPI payment succeeded on retry, can you confirm if inventory is reserved and when it will ship?",
        timeOffset: "00:07",
        targetNodeId: "ec3",
        triggerNodeKeywords: ["payment success", "payment gate"],
        latencyMs: 95,
      },
      {
        id: "ec_m4",
        sender: "system",
        text: "Payment Webhook APPROVED. ERP Inventory reserved at Mumbai Hub; WMS packing label AWB-902114 generated.",
        timeOffset: "00:10",
        targetNodeId: "ec4_inv",
        triggerNodeKeywords: ["inventory reserve", "erp", "pick & pack"],
        latencyMs: 42,
      },
      {
        id: "ec_m5",
        sender: "bot",
        text: "Great news! Your payment is confirmed, stock is locked in our warehouse, and your parcel is packed and handed over to courier partner Delhivery under tracking AWB-902114.",
        timeOffset: "00:13",
        targetNodeId: "ec6_ship",
        triggerNodeKeywords: ["courier dispatch", "tracking", "pick & pack"],
      },
      {
        id: "ec_m6",
        sender: "bot",
        text: "Delivery is scheduled tomorrow by 6 PM with OTP verification at doorstep. I have also sent the live tracking link to your WhatsApp.",
        timeOffset: "00:17",
        targetNodeId: "ec7_done",
        triggerNodeKeywords: ["order delivered", "otp proof", "csat"],
      },
    ],
  },
  {
    id: "banking-kyc",
    name: "FinTech Loan KYC & Instant Disbursal",
    shortLabel: "Banking KYC & Loan",
    icon: "🏦",
    description: "Digital lending voice assistant: guides eKYC document upload, CIBIL bureau check, sanction letter eSign, and IMPS disbursement.",
    caller: {
      name: "Sneha Kulkarni",
      phone: "+91 97650 33120",
      verified: true,
      tier: "Pre-Approved Borrower",
    },
    messages: [
      {
        id: "bk_m1",
        sender: "system",
        text: "Loan Application #LN-55201 opened from FinTech Portal. Starting DigiLocker eKYC check.",
        timeOffset: "00:01",
        targetNodeId: "bk1",
        triggerNodeKeywords: ["loan request", "los intake", "portal"],
      },
      {
        id: "bk_m2",
        sender: "bot",
        text: "Hello Sneha! Welcome to FinTrust Loan Desk. I have received your loan request for ₹5,00,000. Have you submitted your Aadhaar eKYC and 6-month bank statement?",
        timeOffset: "00:03",
        targetNodeId: "bk2",
        triggerNodeKeywords: ["kyc & income form", "aadhaar", "digilocker"],
      },
      {
        id: "bk_m3",
        sender: "customer",
        text: "Yes, I completed DigiLocker eKYC just now. Can you check my eligibility and CIBIL status?",
        timeOffset: "00:07",
        targetNodeId: "bk3",
        triggerNodeKeywords: ["credit bureau api", "cibil", "experian"],
        latencyMs: 90,
      },
      {
        id: "bk_m4",
        sender: "system",
        text: "Credit Bureau API response: CIBIL Score 792 (>= 750 threshold). Core Banking Ledger risk check passed.",
        timeOffset: "00:10",
        targetNodeId: "bk5",
        triggerNodeKeywords: ["score >= 750", "core banking ledger", "underwriting"],
        latencyMs: 44,
      },
      {
        id: "bk_m5",
        sender: "bot",
        text: "Congratulations Sneha! Your CIBIL score is 792 and your loan is approved at 10.5% p.a. Your digital Sanction Letter is ready for eSign.",
        timeOffset: "00:13",
        targetNodeId: "bk6a",
        triggerNodeKeywords: ["sanction letter", "auto esign", "approved"],
      },
      {
        id: "bk_m6",
        sender: "bot",
        text: "After the mandatory RBI cooling confirmation, ₹5,00,000 will be disbursed straight to your bank account via instant IMPS.",
        timeOffset: "00:18",
        targetNodeId: "bk8a",
        triggerNodeKeywords: ["funds disbursed", "cooling buffer", "imps"],
      },
    ],
  },
  {
    id: "crm-lead-flow",
    name: "Omnichannel Lead-to-Deal CRM Qualification",
    shortLabel: "CRM Lead & HDL",
    icon: "🎯",
    description: "Speed-to-lead AI qualification call within 30 seconds of web/Meta inquiry, lead scoring, and RM assignment.",
    caller: {
      name: "Vikram Verma",
      phone: "+91 98711 60450",
      verified: true,
      tier: "Inbound Hot Lead",
    },
    messages: [
      {
        id: "crm_m1",
        sender: "system",
        text: "Meta Lead Webhook captured. Deduplication & city/pin enrichment complete in 4ms.",
        timeOffset: "00:01",
        targetNodeId: "crm1",
        triggerNodeKeywords: ["lead capture", "customer engagement", "dedupe"],
      },
      {
        id: "crm_m2",
        sender: "bot",
        text: "Hello Vikram! Thank you for inquiring with us 20 seconds ago. Are you evaluating this solution for immediate deployment this month?",
        timeOffset: "00:03",
        targetNodeId: "crm3",
        triggerNodeKeywords: ["ai voice + whatsapp", "lead prioritization", "speed-to-lead"],
      },
      {
        id: "crm_m3",
        sender: "customer",
        text: "Yes, we need a team deployment for 50 seats starting next week and want a commercial quote.",
        timeOffset: "00:08",
        targetNodeId: "crm4",
        triggerNodeKeywords: ["hot qualified lead", "high-priority route", "score"],
        latencyMs: 96,
      },
      {
        id: "crm_m4",
        sender: "system",
        text: "Lead Score: 92/100 (HOT LEAD). Assigning Territory Relationship Manager with full CRM screen-pop.",
        timeOffset: "00:11",
        targetNodeId: "crm5a",
        triggerNodeKeywords: ["territory rm assign", "intelligent contact", "data scrub"],
      },
      {
        id: "crm_m5",
        sender: "bot",
        text: "Wonderful! I have shared our pricing deck on your WhatsApp and connected your profile to our Senior RM who will call you right away.",
        timeOffset: "00:15",
        targetNodeId: "crm6",
        triggerNodeKeywords: ["deal pipeline", "channel execution", "experience tracking"],
      },
    ],
  },
  {
    id: "itsm-helpdesk",
    name: "Automated ITSM Helpdesk & L1/L2 Triage",
    shortLabel: "ITSM Helpdesk",
    icon: "🛠️",
    description: "Enterprise IT Service Desk voice bot: verifies CMDB asset, auto-heals L1 VPN/SSO locks, or escalates L2 Jira ticket.",
    caller: {
      name: "Pooja Iyer",
      phone: "Ext. 4092 (IT Internal)",
      verified: true,
      tier: "Engineering Staff",
    },
    messages: [
      {
        id: "it_m1",
        sender: "system",
        text: "ITSM Voice Ticket #INC-4402 created. CMDB asset lookup matched MacBook Pro #AST-992.",
        timeOffset: "00:01",
        targetNodeId: "it1",
        triggerNodeKeywords: ["support ticket", "intake", "cmdb"],
      },
      {
        id: "it_m2",
        sender: "bot",
        text: "Hi Pooja, welcome to Enterprise IT Helpdesk AI. Are you calling about an SSO/VPN password lockout or hardware/software access?",
        timeOffset: "00:03",
        targetNodeId: "it2",
        triggerNodeKeywords: ["ai classification", "cmdb", "routing"],
      },
      {
        id: "it_m3",
        sender: "customer",
        text: "My Okta SSO account got locked after changing my password and VPN won't connect.",
        timeOffset: "00:07",
        targetNodeId: "it3",
        triggerNodeKeywords: ["l1 auto-resolvable", "self-heal"],
        latencyMs: 88,
      },
      {
        id: "it_m4",
        sender: "bot",
        text: "This is an L1 self-heal issue. After verifying your MFA token, I have unlocked your Okta SSO profile and pushed a fresh VPN certificate automatically.",
        timeOffset: "00:11",
        targetNodeId: "it4a",
        triggerNodeKeywords: ["ai self-heal action", "reset sso", "unlock"],
      },
      {
        id: "it_m5",
        sender: "system",
        text: "Ticket #INC-4402 auto-resolved in 24 seconds. SLA Knowledge Base updated.",
        timeOffset: "00:15",
        targetNodeId: "it5",
        triggerNodeKeywords: ["sla & audit", "knowledge db"],
      },
    ],
  },
  {
    id: "devops-incident",
    name: "DevOps CI/CD Release & P1 Incident War Room",
    shortLabel: "DevOps & Incident",
    icon: "🚀",
    description: "AIOps incident & release copilot: tracks Kubernetes canary rollouts, smoke check failures, P1 pager alerts, and auto-rollbacks.",
    caller: {
      name: "Arjun Rao",
      phone: "+91 99100 77812",
      verified: true,
      tier: "On-Call SRE Commander",
    },
    messages: [
      {
        id: "dev_m1",
        sender: "system",
        text: "Datadog & ArgoCD Webhook received: Production canary v2.14.0 showing 5xx spike (> 0.4%).",
        timeOffset: "00:01",
        targetNodeId: "inc1",
        triggerNodeKeywords: ["incident detected", "code commit", "git pull request", "event stream"],
      },
      {
        id: "dev_m2",
        sender: "bot",
        text: "Alert Arjun! Staging smoke checks passed, but Istio Canary 10% detected elevated 5xx errors in Checkout Service. Should I trigger instant rollback to v2.13.9?",
        timeOffset: "00:04",
        targetNodeId: "inc3",
        triggerNodeKeywords: ["smoke tests pass", "5xx error", "is p1 critical", "triage"],
      },
      {
        id: "dev_m3",
        sender: "customer",
        text: "Yes, execute immediate auto-rollback to stable v1 and open a P1 War Room bridge with post-mortem logs.",
        timeOffset: "00:08",
        targetNodeId: "inc4_p1",
        triggerNodeKeywords: ["page commander", "rollback staging", "auto-rollback"],
        latencyMs: 85,
      },
      {
        id: "dev_m4",
        sender: "bot",
        text: "Auto-rollback complete in 11 seconds! Traffic is back to 100% healthy on stable release, PagerDuty alert cleared, and Slack + Post-Mortem RCA draft are ready.",
        timeOffset: "00:13",
        targetNodeId: "inc6_rca",
        triggerNodeKeywords: ["post-mortem", "slack release", "alert on-call"],
      },
    ],
  },
  {
    id: "auth-sso-billing",
    name: "Enterprise Security Auth, SSO & Billing Desk",
    shortLabel: "Auth, SSO & Billing",
    icon: "🔐",
    description: "SaaS Account & Security Voice Desk: resolves 2FA/OTP verification, Okta SAML federation, and subscription dunning/GST invoices.",
    caller: {
      name: "Devika Sen",
      phone: "+91 98301 22480",
      verified: true,
      tier: "Workspace Admin",
    },
    messages: [
      {
        id: "auth_m1",
        sender: "system",
        text: "Tenant Auth/Billing verification initiated via Zero-Trust Gateway.",
        timeOffset: "00:01",
        targetNodeId: "auth1",
        triggerNodeKeywords: ["user visits app", "client api", "workspace signup"],
      },
      {
        id: "auth_m2",
        sender: "bot",
        text: "Hello Devika! Welcome to Worxpertise Security & Billing Support. I can verify your 2FA OTP, check SAML SSO federation, or resend your GST invoice.",
        timeOffset: "00:03",
        targetNodeId: "auth4",
        triggerNodeKeywords: ["2fa enabled", "enterprise idp", "usage metering"],
      },
      {
        id: "auth_m3",
        sender: "customer",
        text: "Please verify my 6-digit OTP 482910 and send our updated Pro subscription GST invoice.",
        timeOffset: "00:07",
        targetNodeId: "auth6_verify",
        triggerNodeKeywords: ["verify otp", "rbac & quota", "upgrade / charge"],
        latencyMs: 90,
      },
      {
        id: "auth_m4",
        sender: "bot",
        text: "OTP verified cleanly! Your RS256 JWT session and Enterprise SSO tokens are active, payment mandate succeeded, and the GST Invoice PDF has been emailed.",
        timeOffset: "00:12",
        targetNodeId: "auth8_dash",
        triggerNodeKeywords: ["dashboard session", "route to microservice", "gst invoice"],
      },
    ],
  },
  {
    id: "rag-copilot",
    name: "Enterprise RAG AI Copilot & Grounding Check",
    shortLabel: "RAG AI Copilot",
    icon: "🧠",
    description: "Knowledge-grounded AI voice agent: strips PII, searches hybrid pgvector KB, verifies >= 0.82 confidence, and answers with citations.",
    caller: {
      name: "Ritesh Kapoor",
      phone: "+91 98105 90112",
      verified: true,
      tier: "Enterprise Architect",
    },
    messages: [
      {
        id: "rag_m1",
        sender: "system",
        text: "Omnichannel query received. PII Redaction Guard active (zero Aadhaar/card tokens exposed).",
        timeOffset: "00:01",
        targetNodeId: "rag2",
        triggerNodeKeywords: ["pii redaction guard", "omnichannel query"],
      },
      {
        id: "rag_m2",
        sender: "customer",
        text: "What is our SLA uptime guarantee and data retention policy for call recordings?",
        timeOffset: "00:04",
        targetNodeId: "rag3",
        triggerNodeKeywords: ["hybrid vector kb", "pgvector"],
        latencyMs: 91,
      },
      {
        id: "rag_m3",
        sender: "system",
        text: "Hybrid Vector Search returned Top-5 policy chunks. Grounding Confidence: 0.94 (>= 0.82 pass).",
        timeOffset: "00:06",
        targetNodeId: "rag4",
        triggerNodeKeywords: ["grounding >= 0.82", "hallucination gate"],
        latencyMs: 42,
      },
      {
        id: "rag_m4",
        sender: "bot",
        text: "Per Section 4.2 of our Enterprise Policy KB, we guarantee 99.99% voice uptime SLA with encrypted dual-channel PostgreSQL/S3 retention for 365 days.",
        timeOffset: "00:09",
        targetNodeId: "rag5a",
        triggerNodeKeywords: ["grounded llm synthesis", "output compliance"],
      },
      {
        id: "rag_m5",
        sender: "system",
        text: "Response Guardrail Check passed. CSAT Faithfulness Telemetry logged: 4.9/5.",
        timeOffset: "00:13",
        targetNodeId: "rag7",
        triggerNodeKeywords: ["tts & eval telemetry", "output compliance"],
      },
    ],
  },
];

/**
 * Resolves the best matching built-in Call CX scenario for a diagram's title
 * so each template opens with its own domain-authentic Call CX script.
 */
export function defaultScenarioForDiagram(diagramName: string): string {
  const n = (diagramName || "").toLowerCase();
  if (
    n.includes("hero") ||
    n.includes("hmc") ||
    n.includes("vida") ||
    n.includes("harley")
  ) {
    return "hmc-inbound-sales";
  }
  if (n.includes("itsm") || n.includes("helpdesk")) return "itsm-helpdesk";
  if (
    n.includes("hospital") ||
    n.includes("emergency") ||
    n.includes("patient") ||
    n.includes("medical triage")
  ) {
    return "hospital-triage";
  }
  if (
    n.includes("e-commerce") ||
    n.includes("ecommerce") ||
    n.includes("fulfillment") ||
    n.includes("order ")
  ) {
    return "ecommerce-support";
  }
  if (n.includes("fraud")) return "fraud-verification";
  if (
    n.includes("banking") ||
    n.includes("kyc") ||
    n.includes("loan") ||
    n.includes("fintech")
  ) {
    return "banking-kyc";
  }
  if (
    n.includes("ci/cd") ||
    n.includes("cicd") ||
    n.includes("kubernetes") ||
    n.includes("gitops") ||
    n.includes("etl") ||
    n.includes("big data") ||
    n.includes("incident") ||
    n.includes("devops")
  ) {
    return "devops-incident";
  }
  if (
    n.includes("auth") ||
    n.includes("2fa") ||
    n.includes("sso") ||
    n.includes("billing") ||
    n.includes("subscription") ||
    n.includes("gateway")
  ) {
    return "auth-sso-billing";
  }
  if (n.includes("rag") || n.includes("copilot")) return "rag-copilot";
  if (n.includes("crm") || n.includes("lead") || n.includes("hdl")) {
    return "crm-lead-flow";
  }
  if (
    n.includes("outbound") ||
    n.includes("campaign") ||
    n.includes("renewal")
  ) {
    return "outbound-campaign";
  }
  if (n.includes("acd") || n.includes("routing") || n.includes("call center")) {
    return "telecom-acd";
  }
  return "human-escalation";
}

/**
 * Returns domain-specific Quick Prompt chips tailored to the active Call CX scenario.
 */
export function getQuickPromptsForScenario(scenarioId: string): string[] {
  if (scenarioId.startsWith("hmc-")) {
    return [
      "VIDA EV info",
      "Harley-Davidson query",
      "Service / Complaint transfer",
      "Pin code 110001 dealers",
      "2-Wheeler Exchange offer",
      "No test ride, confirm visit",
      "Off-hours calling",
    ];
  }
  switch (scenarioId) {
    case "hospital-triage":
      return [
        "Chest pain & low SpO2 emergency",
        "Check EHR allergy records",
        "Stable fever OPD visit",
        "Prepare ICU Trauma Bay",
      ];
    case "ecommerce-support":
      return [
        "Track courier AWB status",
        "UPI payment retry link",
        "Confirm warehouse dispatch",
        "Cancel & refund order",
      ];
    case "banking-kyc":
      return [
        "Check CIBIL score eligibility",
        "Verify DigiLocker eKYC",
        "Download Sanction Letter",
        "IMPS loan disbursement ETA",
      ];
    case "fraud-verification":
      return [
        "Freeze compromised card now",
        "Transaction was unauthorized",
        "Authorize safe payment",
        "Issue virtual replacement card",
      ];
    case "itsm-helpdesk":
      return [
        "Unlock my Okta SSO account",
        "Reset corporate VPN access",
        "Create L2 Jira escalation",
        "Check ticket SLA status",
      ];
    case "devops-incident":
      return [
        "Rollback canary to stable v1",
        "Trigger P1 War Room bridge",
        "Check staging smoke status",
        "Generate post-mortem RCA",
      ];
    case "auth-sso-billing":
      return [
        "Verify 2FA OTP code",
        "Check SAML SSO federation",
        "Download GST Invoice PDF",
        "Retry failed card mandate",
      ];
    case "rag-copilot":
      return [
        "What is our voice uptime SLA?",
        "Show data retention policy",
        "Escalate low-confidence query",
        "Verify PII redaction guard",
      ];
    case "crm-lead-flow":
      return [
        "Request 50-seat commercial quote",
        "Send WhatsApp brochure",
        "Connect Territory RM now",
        "Schedule product callback",
      ];
    default:
      return [
        "Check ticket status",
        "Connect to supervisor",
        "Confirm review appointment",
        "Billing & refund update",
      ];
  }
}
