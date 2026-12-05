/**
 * Which chat model answers each difficulty.
 *
 * Every call goes to OpenRouter. LLM_MODEL_* replaces the default slug
 * for that difficulty. Reasoning is turned off so a hybrid model stays
 * in chat mode.
 */
import type { Difficulty } from '../types.js';

const DIFFICULTIES: readonly Difficulty[] = ['easy', 'normal', 'hard', 'nightmare'];

/**
 * Weaker instruction-following is an easier game. Stronger following is harder.
 * All four are cheap chat models. Nightmare is the newest of them.
 */
export const OPENROUTER_MODELS: Record<Difficulty, string> = {
  easy: 'meta-llama/llama-3.2-3b-instruct',
  normal: 'google/gemini-2.5-flash-lite',
  hard: 'deepseek/deepseek-v4-flash',
  nightmare: 'qwen/qwen3.7-flash',
};

const NO_REASONING = { reasoning: { enabled: false } };

export interface LlmCall {
  baseUrl: string;
  apiKey: string;
  model: string;
  headers: Record<string, string>;
  bodyExtras: Record<string, unknown>;
}

export class ModelRoster {
  constructor(
    private readonly baseUrl: string,
    private readonly apiKey: string,
    private readonly referer: string,
    private readonly models: Record<Difficulty, string>,
  ) {}

  get name(): 'openrouter' {
    return 'openrouter';
  }

  modelFor(difficulty: Difficulty): string {
    return this.models[difficulty];
  }

  callFor(difficulty: Difficulty): LlmCall {
    return {
      baseUrl: this.baseUrl,
      apiKey: this.apiKey,
      model: this.modelFor(difficulty),
      headers: {
        'HTTP-Referer': this.referer,
        'X-Title': 'Make Me Say',
      },
      bodyExtras: { ...NO_REASONING },
    };
  }

  describe(): string {
    return DIFFICULTIES.map((difficulty) => `  ${difficulty}: ${this.models[difficulty]}`).join('\n');
  }
}

export function createModelRoster(input: {
  apiKey: string;
  baseUrl?: string | undefined;
  referer: string;
  overrides?: Partial<Record<Difficulty, string | undefined>>;
}): ModelRoster {
  const models = { ...OPENROUTER_MODELS };
  for (const difficulty of DIFFICULTIES) {
    const override = input.overrides?.[difficulty]?.trim();
    if (override) models[difficulty] = override;
  }
  return new ModelRoster(
    input.baseUrl?.trim() || 'https://openrouter.ai/api/v1',
    input.apiKey,
    input.referer,
    models,
  );
}
