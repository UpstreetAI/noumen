import type { ChatMessage } from "../session/types.js";
import type { ThinkingConfig } from "../thinking/types.js";

export interface ToolParameterProperty {
  type: string;
  description?: string;
  enum?: string[];
  default?: unknown;
  minimum?: number;
  maximum?: number;
}

export interface ToolDefinition {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: {
      type: "object";
      properties: Record<string, ToolParameterProperty>;
      required?: string[];
    };
  };
}

// Streaming chunk types (OpenAI-compatible)

export interface ChatStreamDelta {
  role?: "assistant";
  content?: string | null;
  thinking_content?: string | null;
  thinking_signature?: string | null;
  /** Opaque data payload for Anthropic redacted_thinking blocks. */
  redacted_thinking_data?: string | null;
  tool_calls?: Array<{
    index: number;
    id?: string;
    type?: "function";
    function?: {
      name?: string;
      arguments?: string;
    };
  }>;
}

export interface ChatStreamChoice {
  index: number;
  delta: ChatStreamDelta;
  finish_reason: string | null;
}

export interface ChatStreamChunk {
  id: string;
  choices: ChatStreamChoice[];
  model: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    cache_read_tokens?: number;
    cache_creation_tokens?: number;
    thinking_tokens?: number;
  };
}

export interface ChatCompletionUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  cache_read_tokens?: number;
  cache_creation_tokens?: number;
  thinking_tokens?: number;
}

/**
 * Structured output format. When provided, the model is constrained to
 * produce a response matching the given JSON schema.
 *
 * - `json_schema`: the model must produce JSON conforming to the given schema.
 * - `json_object`: the model must produce valid JSON (no specific schema).
 */
export type OutputFormat = JsonSchemaOutputFormat | JsonObjectOutputFormat;

export interface JsonSchemaOutputFormat {
  type: "json_schema";
  /** JSON Schema object describing the expected output shape. */
  schema: Record<string, unknown>;
  /** Optional name for the schema (required by some providers). */
  name?: string;
  /** When true, the provider enforces strict schema adherence. */
  strict?: boolean;
}

export interface JsonObjectOutputFormat {
  type: "json_object";
}

export interface ChatParams {
  model: string;
  messages: ChatMessage[];
  tools?: ToolDefinition[];
  max_tokens?: number;
  system?: string;
  temperature?: number;
  thinking?: ThinkingConfig;
  /**
   * Fine-grained reasoning effort hint. Honored by providers whose
   * reasoning-capable models expose an explicit effort knob (such as
   * OpenAI GPT-5 / o-series and Moonshot Kimi K3). Providers that don't
   * recognise the knob ignore it. Use `"minimal"` for cheap structural calls (e.g.
   * auto-title, classification) so the model doesn't burn the whole
   * `max_tokens` budget on internal reasoning before emitting output.
   */
  reasoningEffort?: "minimal" | "low" | "medium" | "high" | "max";
  /** Constrain the model to produce structured output matching this schema. */
  outputFormat?: OutputFormat;
  /**
   * When true, the provider should place the cache breakpoint on the
   * second-to-last message instead of the last. Used by subagent forks
   * to avoid writing fork-only tails into the shared prompt cache.
   */
  skipCacheWrite?: boolean;
  /** Abort signal — providers should forward this to cancel in-flight HTTP requests. */
  signal?: AbortSignal;
}

export interface AIProvider {
  chat(params: ChatParams): AsyncIterable<ChatStreamChunk>;
  /**
   * Optional fallback model name, used when no `model` is provided at the
   * Thread / Agent level. Consumers should pass explicit models when they
   * can, but this lets each provider ship a sensible default without
   * forcing Thread to hardcode provider-specific strings.
   */
  readonly defaultModel?: string;
}

/**
 * Extended error type that providers can throw to convey retry-relevant metadata.
 * Consumers (like the retry engine) can inspect these fields without knowing
 * provider-specific SDK error types.
 */
export class ChatStreamError extends Error {
  status?: number;
  retryAfter?: string;

  constructor(
    message: string,
    opts?: { status?: number; retryAfter?: string; cause?: unknown },
  ) {
    super(message, { cause: opts?.cause });
    this.name = "ChatStreamError";
    this.status = opts?.status;
    this.retryAfter = opts?.retryAfter;
  }
}
