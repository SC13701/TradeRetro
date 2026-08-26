# AI Configuration

Configuration for the AI Copilot is largely self-contained within `python-engine/ai/config.py`. There are no central `Settings` class fields for AI — the `AIConfig` dataclass holds everything. The Gemini fields additionally support environment variable overrides (`GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_BASE_URL`), see [Environment Variable Overrides](#why-hardcoded-defaults-with-env-overrides-for-gemini) below.

## AIConfig

`AIConfig` is a plain `@dataclass` with all defaults:

| Field | Type | Default | Description |
|---|---|---|---|
| `model` | `str` | `"qwen2.5-coder-1.5b-instruct"` | Default model ID sent to the provider |
| `temperature` | `float` | `0.2` | LLM sampling temperature (0.0–2.0); delivered to provider payloads via `AIProviderFactory` |
| `max_tokens` | `int` | `1024` | Maximum tokens in the generated response; delivered to provider payloads via `AIProviderFactory` |
| `timeout_seconds` | `int` | `30` | Reserved; providers use their own internal timeouts (see below) |
| `openai_compatible_base_url` | `str` | `env OPENAI_COMPATIBLE_BASE_URL or host.docker.internal:1234 inside Docker else http://localhost:1234` | Base URL for openai-compatible provider (auto-detects Docker via `/.dockerenv`) |
| `openai_compatible_api_key` | `str` | `"not-needed"` (env `OPENAI_COMPATIBLE_API_KEY`) | API key for openai-compatible provider |
| `gemini_api_key` | `str` | `""` | Google Gemini API key; defaults to the `GEMINI_API_KEY` env var |
| `gemini_model` | `str` | `"gemini-3.6-flash"` | Gemini model ID; defaults to the `GEMINI_MODEL` env var |
| `gemini_base_url` | `str` | `"https://generativelanguage.googleapis.com"` | Gemini API base URL; defaults to the `GEMINI_BASE_URL` env var |

## AIConfigurationManager

`AIConfigurationManager` wraps `AIConfig` with validated setters:

| Method | Description | Validation |
|---|---|---|
| `get_config()` | Returns current `AIConfig` instance | — |
| `set_temperature(value)` | Sets temperature | Raises `ValueError` if not in `[0.0, 2.0]` |
| `set_max_tokens(value)` | Sets max tokens | Raises `ValueError` if ≤ 0 |
| `reset_defaults()` | Restores factory defaults | — |

## Provider Configuration

The provider is selected at runtime by `AIProviderFactory.get_provider()`. The input can be:

1. **A model ID** (e.g., `"qwen2.5-coder-1.5b-instruct"`) — looked up in the registry to find the provider type
2. **A provider name** (e.g., `"mock"`, `"ollama"`) — used directly if not found in the registry

The providers are wired from `AIConfig` by `AIProviderFactory` — the openai-compatible provider receives `model`, `base_url`, `api_key`, `temperature`, and `max_tokens`; the gemini provider receives `model`, `api_key`, `base_url`, `temperature`, and `max_tokens`; the ollama provider receives `temperature` and `max_tokens` (plus the resolved model ID when one is found in the registry). Only the mock and OpenAI-stub providers are instantiated with no arguments (they use their own hardcoded defaults). This keeps connection details and generation settings in one place — Ollama doesn't need an API key, and the mock provider doesn't need a base URL.

## Model Configuration

Model selection is handled by the registry (`ai/registry.py`). The default model `"qwen2.5-coder-1.5b-instruct"` maps to the `"openai-compatible"` provider. This can be overridden per request via the `provider_name` field in `POST /api/ai/generate`.

## LM Studio Configuration

LM Studio is the primary target for the `openai-compatible` provider (live verified 2026-08-25 with Qwen 2.5 Coder 1.5B):

| Setting | Default | Notes |
|---|---|---|
| Base URL | `http://host.docker.internal:1234` inside Docker, else `http://localhost:1234` | LM Studio default port; `host.docker.internal` is required when FastAPI runs in Docker (container `localhost` is not host) |
| API Key | `"not-needed"` | Local servers typically don't require auth |
| Model | `"qwen2.5-coder-1.5b-instruct"` | Must match model loaded in LM Studio (verified via `GET /v1/models` → 4 models) |
| Timeout | 120s backend, 90s frontend | `OpenAICompatibleProvider` 120s, `aiService.js` 90s (increased from 60s after live verification) |

To use LM Studio:
1. Launch LM Studio and load `qwen2.5-coder-1.5b-instruct` (verified) and start server (default port 1234, must allow CORS).
2. When running `docker compose up`, the backend auto-uses `host.docker.internal:1234` (via `/.dockerenv` detection and `docker-compose.yml` `OPENAI_COMPATIBLE_BASE_URL`).
3. Send requests to `POST /api/ai/generate` with `provider_name: "qwen2.5-coder-1.5b-instruct"` — verified live response in 24s for `Explain the standard backtest metrics...`.

## Tradeoffs

### Why hardcoded defaults, with env overrides for Gemini?

The AI module is a self-contained subsystem. Local providers (openai-compatible, ollama, mock) keep hardcoded defaults:
- No additional environment variables needed in `.env` or deployment configs
- The module works out of the box if LM Studio is running on the same machine
- Configuration changes are explicit code changes (traceable in version control)

The trade-off is that changing settings (e.g., pointing to a different LM Studio port) requires a code change rather than an env var override.

The Gemini provider is different — it is a cloud API requiring a secret. Its three fields (`gemini_api_key`, `gemini_model`, `gemini_base_url`) default to the `GEMINI_API_KEY`, `GEMINI_MODEL`, and `GEMINI_BASE_URL` environment variables (optionally defined in `.env`), falling back to built-in defaults when the variables are unset. This keeps the API key out of source control.

### Why separate timeout values?

`AIConfig.timeout_seconds` (30s) is currently **reserved** — no provider reads it.
`OpenAICompatibleProvider` uses 120s because Qwen 1.5B on consumer hardware takes 24-35s for a 19k-token backtest prompt (live verified). `OllamaProvider` uses 60s. Frontend `aiService.js` uses 90s (increased from 60s) to avoid aborting before backend. These are the operative timeouts, not `AIConfig`.

Similarly, `AIConfig.temperature` (0.2) and `AIConfig.max_tokens` (1024) are
**delivered to every provider** by `AIProviderFactory`.

### What's Next

See [AI_FUTURE_ROADMAP.md](AI_FUTURE_ROADMAP.md) for planned broader configuration improvements, including additional environment-variable overrides, per-provider configuration profiles, and a runtime configuration API.
