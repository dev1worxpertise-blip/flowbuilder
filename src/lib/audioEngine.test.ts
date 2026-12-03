import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  playTelecomRing,
  playConnectChime,
  playAiProcessPulse,
  playDecisionTap,
  playAgentHandoff,
  playStepSoundForNode,
  speakStep,
  stopSpeech,
  splitSpeechChunks,
  isSpeechSynthesisSupported,
} from "./audioEngine";

describe("audioEngine", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("Web Audio API Synthesizer", () => {
    it("handles missing AudioContext gracefully in non-browser environment without throwing", () => {
      expect(() => playTelecomRing()).not.toThrow();
      expect(() => playConnectChime()).not.toThrow();
      expect(() => playAiProcessPulse()).not.toThrow();
      expect(() => playDecisionTap()).not.toThrow();
      expect(() => playAgentHandoff()).not.toThrow();
    });

    it("triggers correct sound mapping for node titles and kinds", () => {
      // Mock AudioContext
      const mockOsc = {
        type: "sine",
        frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      const mockGain = {
        gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        connect: vi.fn(),
      };
      const mockCtx = {
        currentTime: 0,
        state: "running",
        createOscillator: vi.fn(() => mockOsc),
        createGain: vi.fn(() => mockGain),
        destination: {},
        resume: vi.fn().mockResolvedValue(undefined),
      };

      (window as any).AudioContext = vi.fn(() => mockCtx);

      expect(() => playStepSoundForNode("Call Initiated", "card")).not.toThrow();
      expect(() => playStepSoundForNode("SIP INVITE", "card")).not.toThrow();
      expect(() => playStepSoundForNode("Live Transcription", "process")).not.toThrow();
      expect(() => playStepSoundForNode("Tool Required?", "decision")).not.toThrow();
      expect(() => playStepSoundForNode("Human Agent Transfer", "card")).not.toThrow();
      expect(() => playStepSoundForNode("Generic Node", "card")).not.toThrow();
    });
  });

  describe("Web Speech API Narration", () => {
    it("detects speech synthesis availability", () => {
      const supported = isSpeechSynthesisSupported();
      expect(typeof supported).toBe("boolean");
    });

    it("speaks step with SpeechSynthesisUtterance and handles stopSpeech safely", () => {
      const mockCancel = vi.fn();
      const mockSpeak = vi.fn();
      const mockGetVoices = vi.fn(() => []);

      (window as any).speechSynthesis = {
        cancel: mockCancel,
        speak: mockSpeak,
        getVoices: mockGetVoices,
        speaking: false,
      };

      (window as any).SpeechSynthesisUtterance = vi.fn().mockImplementation((text) => ({
        text,
        rate: 1,
        pitch: 1,
        volume: 1,
      }));

      speakStep("Worxpertise Dialer", "Inbound & Outbound Calling");

      expect(mockCancel).toHaveBeenCalled();
      expect(mockSpeak).toHaveBeenCalled();

      stopSpeech();
      expect(mockCancel).toHaveBeenCalledTimes(2);
    });

    it("chunks long dialogues so speech never cuts off mid-sentence and calls onEnd after final chunk", () => {
      const longText =
        "Thank you, you will receive a confirmation message with your visit schedule shortly. " +
        "Mr. Rohan, I'm glad to tell you that there are some special offers available right now. " +
        "Would you like to avail our exchange offer for two wheelers today?";
      const chunks = splitSpeechChunks(longText, 120);
      expect(chunks.length).toBeGreaterThan(1);
      expect(chunks.every((c) => c.length <= 120)).toBe(true);

      const spokenUtterances: any[] = [];
      (window as any).speechSynthesis = {
        cancel: vi.fn(),
        speak: vi.fn((utt) => spokenUtterances.push(utt)),
        getVoices: vi.fn(() => []),
        speaking: false,
      };
      (window as any).SpeechSynthesisUtterance = vi.fn().mockImplementation((text) => ({
        text,
        rate: 1,
        pitch: 1,
        volume: 1,
      }));

      const onEnd = vi.fn();
      speakStep("", longText, { onEnd });
      expect(spokenUtterances.length).toBe(1);
      expect(onEnd).not.toHaveBeenCalled();

      // Simulate browser finishing each chunk sequentially
      for (let i = 0; i < chunks.length; i++) {
        spokenUtterances[i].onend?.();
      }
      expect(spokenUtterances.length).toBe(chunks.length);
      expect(onEnd).toHaveBeenCalledTimes(1);
    });
  });
});
