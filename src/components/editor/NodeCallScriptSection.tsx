import { useState } from "react";
import { useTranscriptStore } from "../../store/transcriptStore";
import { speakStep } from "../../lib/audioEngine";
import type { FlowNode, TranscriptMessage } from "../../types";

interface NodeCallScriptSectionProps {
  node: FlowNode;
  isDark: boolean;
}

const SENDER_OPTIONS: { value: TranscriptMessage["sender"]; label: string }[] = [
  { value: "bot", label: "🤖 Advisor / Bot" },
  { value: "customer", label: "👤 Customer" },
  { value: "system", label: "⚡ System / API" },
  { value: "agent", label: "🎧 Human Agent" },
];

export function NodeCallScriptSection({ node, isDark }: NodeCallScriptSectionProps) {
  // Subscribe to store slices so component updates live on scenario/script edits
  useTranscriptStore((s) => s.selectedScenarioId);
  useTranscriptStore((s) => s.diagramCustomScenarios);
  useTranscriptStore((s) => s.customScenarios);
  useTranscriptStore((s) => s.activeDiagramId);

  const getActiveScenario = useTranscriptStore((s) => s.getActiveScenario);
  const addNodeBoundMessage = useTranscriptStore((s) => s.addNodeBoundMessage);
  const updateMessageBinding = useTranscriptStore((s) => s.updateMessageBinding);
  const moveMessage = useTranscriptStore((s) => s.moveMessage);
  const deleteMessage = useTranscriptStore((s) => s.deleteMessage);
  const setIsOpen = useTranscriptStore((s) => s.setIsOpen);
  const setViewMode = useTranscriptStore((s) => s.setViewMode);

  const [newSender, setNewSender] = useState<TranscriptMessage["sender"]>("bot");
  const [newText, setNewText] = useState("");
  const [newSubtext, setNewSubtext] = useState("");
  const [bindMsgId, setBindMsgId] = useState("");

  const scenario = getActiveScenario();
  const boundMessages = scenario.messages
    .map((m, idx) => ({ msg: m, idx }))
    .filter(({ msg }) => msg.targetNodeId === node.id);

  const unboundMessages = scenario.messages
    .map((m, idx) => ({ msg: m, idx }))
    .filter(({ msg }) => msg.targetNodeId !== node.id);

  const handleAddBound = () => {
    const trimmed = newText.trim();
    if (!trimmed) return;
    addNodeBoundMessage(node.id, newSender, trimmed, newSubtext.trim() || undefined);
    setNewText("");
    setNewSubtext("");
  };

  const handleBindExisting = (msgId: string) => {
    setBindMsgId("");
    if (!msgId) return;
    updateMessageBinding(msgId, { targetNodeId: node.id });
  };

  return (
    <div className={`pt-3 border-t space-y-2.5 ${isDark ? "border-gray-800" : "border-slate-200"}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs uppercase tracking-wide text-[#c00000] font-semibold flex items-center gap-1.5">
          <span>🎧</span>
          <span>Call CX Script Binding ({boundMessages.length})</span>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsOpen(true);
            setViewMode("full");
          }}
          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold border transition cursor-pointer ${
            isDark
              ? "border-gray-700 bg-gray-800 text-sky-300 hover:bg-gray-700"
              : "border-slate-300 bg-slate-100 text-sky-700 hover:bg-slate-200"
          }`}
          title="Open Call CX Drawer"
        >
          Open CX ↗
        </button>
      </div>

      <div
        className={`rounded-lg border px-2 py-1 text-[10px] flex items-center justify-between ${
          isDark
            ? "border-gray-800 bg-gray-900/60 text-gray-400"
            : "border-slate-200 bg-slate-50 text-slate-600"
        }`}
      >
        <span className="truncate">
          Active Script: <strong className={isDark ? "text-gray-200" : "text-slate-900"}>{scenario.icon} {scenario.shortLabel}</strong>
        </span>
      </div>

      {/* Currently bound dialog steps for this node */}
      {boundMessages.length > 0 ? (
        <div className="space-y-2">
          {boundMessages.map(({ msg, idx }) => (
            <div
              key={msg.id}
              className={`rounded-lg border p-2 space-y-1.5 ${
                isDark ? "border-gray-800 bg-gray-900/80" : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <select
                  aria-label="Bound message sender"
                  value={msg.sender}
                  onChange={(e) =>
                    updateMessageBinding(msg.id, {
                      sender: e.target.value as TranscriptMessage["sender"],
                    })
                  }
                  className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold focus:outline-none ${
                    isDark
                      ? "bg-gray-950 border-gray-700 text-gray-200"
                      : "bg-slate-50 border-slate-300 text-slate-800"
                  }`}
                >
                  {SENDER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1">
                  <input
                    aria-label="Message timestamp"
                    value={msg.timeOffset}
                    onChange={(e) => updateMessageBinding(msg.id, { timeOffset: e.target.value })}
                    className={`w-12 rounded border px-1 py-0.5 text-[10px] font-mono text-center ${
                      isDark
                        ? "bg-gray-950 border-gray-700 text-gray-300"
                        : "bg-slate-50 border-slate-300 text-slate-700"
                    }`}
                    title="Timestamp offset (MM:SS)"
                  />
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveMessage(msg.id, "up")}
                    className="px-1 text-[10px] text-gray-400 hover:text-white disabled:opacity-30 cursor-pointer"
                    title="Move step earlier"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={idx === scenario.messages.length - 1}
                    onClick={() => moveMessage(msg.id, "down")}
                    className="px-1 text-[10px] text-gray-400 hover:text-white disabled:opacity-30 cursor-pointer"
                    title="Move step later"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => speakStep("", msg.text, { rate: 1.04 })}
                    className="px-1 text-[11px] text-sky-400 hover:text-sky-300 cursor-pointer"
                    title="Preview spoken audio"
                  >
                    🔊
                  </button>
                  <button
                    type="button"
                    onClick={() => updateMessageBinding(msg.id, { targetNodeId: undefined })}
                    className="px-1 text-[10px] text-amber-400 hover:text-amber-300 cursor-pointer"
                    title="Unbind from this block"
                    aria-label="Unbind step"
                  >
                    Unlink
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMessage(msg.id)}
                    className="px-1 text-[10px] text-gray-500 hover:text-rose-400 cursor-pointer"
                    title="Delete dialog line"
                    aria-label="Delete bound step"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <textarea
                aria-label="Bound dialog text"
                rows={2}
                value={msg.text}
                onChange={(e) => updateMessageBinding(msg.id, { text: e.target.value })}
                className={`w-full rounded border px-2 py-1 text-[11px] leading-snug focus:border-[#c00000] focus:outline-none ${
                  isDark
                    ? "bg-gray-950 border-gray-700 text-gray-100"
                    : "bg-slate-50 border-slate-300 text-slate-900"
                }`}
              />

              <input
                aria-label="API or condition note"
                placeholder="Optional note / API condition..."
                value={msg.subtext ?? ""}
                onChange={(e) =>
                  updateMessageBinding(msg.id, {
                    subtext: e.target.value || undefined,
                  })
                }
                className={`w-full rounded border px-2 py-0.5 text-[10px] font-mono focus:outline-none ${
                  isDark
                    ? "bg-gray-950/60 border-gray-800 text-emerald-300 placeholder-gray-600"
                    : "bg-slate-50 border-slate-200 text-emerald-700 placeholder-slate-400"
                }`}
              />
            </div>
          ))}
        </div>
      ) : (
        <div
          className={`rounded-lg border border-dashed p-2 text-[10.5px] text-center ${
            isDark
              ? "border-gray-800 bg-gray-900/30 text-gray-400"
              : "border-slate-300 bg-slate-50 text-slate-500"
          }`}
        >
          No Call CX line bound directly to <strong>{node.data.title}</strong> yet.
        </div>
      )}

      {/* Bind an existing step from active scenario */}
      {unboundMessages.length > 0 && (
        <select
          aria-label="Bind existing script step"
          value={bindMsgId}
          onChange={(e) => handleBindExisting(e.target.value)}
          className={`w-full rounded border px-2 py-1 text-[10.5px] focus:outline-none ${
            isDark
              ? "bg-gray-900 border-gray-700 text-gray-300"
              : "bg-white border-slate-300 text-slate-700"
          }`}
        >
          <option value="">🔗 Link an existing Call CX step to this block...</option>
          {unboundMessages.map(({ msg, idx }) => (
            <option key={msg.id} value={msg.id}>
              #{idx + 1} [{msg.sender}] {msg.text.slice(0, 48)}
              {msg.text.length > 48 ? "..." : ""}
            </option>
          ))}
        </select>
      )}

      {/* Add new Call CX line bound directly to this node */}
      <div
        className={`rounded-lg border p-2 space-y-1.5 ${
          isDark ? "border-gray-800 bg-gray-950/50" : "border-slate-200 bg-slate-50"
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
            + New Dialog for Block
          </span>
          <select
            aria-label="New dialog speaker"
            value={newSender}
            onChange={(e) => setNewSender(e.target.value as TranscriptMessage["sender"])}
            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
              isDark
                ? "bg-gray-900 border-gray-700 text-gray-200"
                : "bg-white border-slate-300 text-slate-800"
            }`}
          >
            {SENDER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <textarea
          aria-label="New node dialog text"
          rows={2}
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder={`Write what ${newSender === "customer" ? "caller says" : "advisor speaks"} at "${node.data.title}"...`}
          className={`w-full rounded border px-2 py-1 text-[11px] focus:border-[#c00000] focus:outline-none ${
            isDark
              ? "bg-gray-900 border-gray-700 text-gray-100 placeholder-gray-500"
              : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
          }`}
        />

        <input
          aria-label="New dialog note"
          value={newSubtext}
          onChange={(e) => setNewSubtext(e.target.value)}
          placeholder="Optional branch / API note (e.g. Pin Code API)"
          className={`w-full rounded border px-2 py-0.5 text-[10px] ${
            isDark
              ? "bg-gray-900 border-gray-700 text-gray-300 placeholder-gray-600"
              : "bg-white border-slate-300 text-slate-700 placeholder-slate-400"
          }`}
        />

        <button
          type="button"
          onClick={handleAddBound}
          disabled={!newText.trim()}
          className="w-full rounded-md bg-[#c00000] hover:bg-[#a00000] disabled:opacity-40 text-white py-1 text-[11px] font-bold transition cursor-pointer"
        >
          + Bind Dialog to "{node.data.title}"
        </button>
      </div>
    </div>
  );
}
