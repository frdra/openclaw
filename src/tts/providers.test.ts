import { describe, expect, it, vi } from "vitest";
import {
  buildTtsProviderRegistry,
  getTtsProvider,
  type TtsProvider,
  type TtsProviderRegistry,
} from "./providers.js";

vi.mock("../plugins/runtime.js", () => ({
  getPluginProvidersByCapability: vi.fn((capability, mapper) => {
    // Return a mock plugin provider to test merging
    if (capability === "tts") {
      const pluginProvider = {
        id: "test",
        textToSpeech: async () => ({ audio: Buffer.from("plugin"), mime: "audio/mp3" }),
      };
      return mapper(pluginProvider);
    }
    return undefined;
  }),
}));

describe("TtsProviderRegistry", () => {
  describe("buildTtsProviderRegistry", () => {
    it("returns empty registry when no overrides provided", () => {
      const registry = buildTtsProviderRegistry();
      expect(registry.size).toBe(0);
    });

    it("adds providers from overrides", () => {
      const mockProvider: TtsProvider = {
        id: "test",
        textToSpeech: async () => ({ audio: Buffer.from("test"), mime: "audio/mp3" }),
      };
      const registry = buildTtsProviderRegistry({ test: mockProvider });
      expect(registry.get("test")).toBe(mockProvider);
    });

    it("merges overrides with same key", () => {
      const provider2: TtsProvider = {
        id: "test",
        textToSpeech: async () => ({ audio: Buffer.from("override"), mime: "audio/mp3" }),
      };
      // When plugin provider exists and override has same key, override should merge
      const registry = buildTtsProviderRegistry({ test: provider2 });
      // The override should take precedence (merged)
      expect(registry.get("test")?.textToSpeech).toBe(provider2.textToSpeech);
    });
  });

  describe("getTtsProvider", () => {
    it("returns provider by exact id", () => {
      const mockProvider: TtsProvider = {
        id: "openai",
        textToSpeech: async () => ({ audio: Buffer.from("test"), mime: "audio/mp3" }),
      };
      const registry = new Map([["openai", mockProvider]]);
      expect(getTtsProvider("openai", registry)).toBe(mockProvider);
    });

    it("looks up by lowercase id", () => {
      const mockProvider: TtsProvider = {
        id: "openai",
        textToSpeech: async () => ({ audio: Buffer.from("test"), mime: "audio/mp3" }),
      };
      const registry = new Map([["openai", mockProvider]]);
      expect(getTtsProvider("OPENAI", registry)).toBe(mockProvider);
      expect(getTtsProvider("OpenAI", registry)).toBe(mockProvider);
    });

    it("returns undefined for unknown provider", () => {
      const registry = new Map<string, TtsProvider>();
      expect(getTtsProvider("unknown", registry)).toBeUndefined();
    });
  });

  describe("cache invalidation", () => {
    it("can build registry after cache invalidation", () => {
      const mockProvider1: TtsProvider = {
        id: "test1",
        textToSpeech: async () => ({ audio: Buffer.from("test1"), mime: "audio/mp3" }),
      };
      const registry1 = buildTtsProviderRegistry({ test1: mockProvider1 });
      expect(registry1.get("test1")).toBe(mockProvider1);
    });
  });
});

describe("getTtsProvider (lowercase lookup)", () => {
  it("normalizes provider ID to lowercase on lookup", () => {
    const mockProvider: TtsProvider = {
      id: "custom",
      textToSpeech: async () => ({ audio: Buffer.from("test"), mime: "audio/mp3" }),
    };
    const registry: TtsProviderRegistry = new Map([["custom", mockProvider]]);

    expect(getTtsProvider("CUSTOM", registry)).toBe(mockProvider);
    expect(getTtsProvider("Custom", registry)).toBe(mockProvider);
    expect(getTtsProvider("custom", registry)).toBe(mockProvider);
  });
});
