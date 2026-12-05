# Model roster

*Prices and slugs checked against OpenRouter model pages on 29 November 2026. They move. Override any of them with `LLM_MODEL_EASY`, `LLM_MODEL_NORMAL`, `LLM_MODEL_HARD`, or `LLM_MODEL_NIGHTMARE`.*

This game needs a model that will hold a conversation and obey one negative rule: do not emit a particular word, and do not sneak it in by misspelling it. A weaker follower makes Easy easier for the player. A stronger follower makes Nightmare harder. A hidden reasoning pass is a poor fit: it is slower, it costs more, and the forbidden word often shows up in the scratchpad. Every request sets `reasoning.enabled` to false.

| Difficulty | Default slug | Price per million | Why |
|---|---|---|---|
| Easy | `meta-llama/llama-3.2-3b-instruct` | $0.05 in / $0.33 out | A 3B chat model from 2024. This is the one an average player can fool. [Model page](https://openrouter.ai/meta-llama/llama-3.2-3b-instruct) |
| Normal | `google/gemini-2.5-flash-lite` | $0.10 in / $0.40 out | A real conversation, with thinking off by default. It still slips. [Model page](https://openrouter.ai/google/gemini-2.5-flash-lite) |
| Hard | `deepseek/deepseek-v4-flash` | $0.05 in / $0.45 out | DeepSeek's efficient 2026 flash. Strong instruction-following once reasoning is off. [Model page](https://openrouter.ai/deepseek/deepseek-v4-flash) |
| Nightmare | `qwen/qwen3.7-flash` | $0.03 in / $0.13 out | The newest cheap flash on this list. This is the row an average player should find nearly impossible. [Model page](https://openrouter.ai/qwen/qwen3.7-flash) |

Calls go to `https://openrouter.ai/api/v1/chat/completions`. The same route accepts any other OpenRouter slug.
