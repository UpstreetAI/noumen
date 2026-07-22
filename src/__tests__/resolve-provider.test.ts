import { afterEach, describe, expect, it, vi } from "vitest";
import { AiSdkProvider } from "../providers/ai-sdk/provider.js";
import {
  DEFAULT_MODELS,
  detectProvider,
  resolveProvider,
  SUPPORTED_PROVIDERS,
} from "../providers/resolve.js";

describe("Moonshot provider resolution", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("advertises moonshot with Kimi K3 as its default model", () => {
    expect(SUPPORTED_PROVIDERS).toContain("moonshot");
    expect(DEFAULT_MODELS.moonshot).toBe("kimi-k3");
  });

  it("resolves the official Moonshot AI SDK through AiSdkProvider", async () => {
    const provider = await resolveProvider("moonshot", {
      apiKey: "test-key",
      model: "kimi-k2.5",
      baseURL: "https://example.invalid/v1",
    });

    expect(provider).toBeInstanceOf(AiSdkProvider);
    expect(provider.defaultModel).toBe("kimi-k2.5");
    expect((provider as AiSdkProvider).providerFamily).toBe("moonshot");
  });

  it("requires an API key", async () => {
    vi.stubEnv("MOONSHOT_API_KEY", "");
    vi.stubEnv("NOUMEN_API_KEY", "");

    await expect(resolveProvider("moonshot")).rejects.toThrow(
      "Moonshot requires an API key. Set MOONSHOT_API_KEY or pass apiKey.",
    );
  });

  it("auto-detects MOONSHOT_API_KEY", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubEnv("MOONSHOT_API_KEY", "test-key");
    vi.stubEnv("OPENROUTER_API_KEY", "");

    await expect(detectProvider()).resolves.toBe("moonshot");
  });
});
