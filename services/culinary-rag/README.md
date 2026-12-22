# CulinaryRAG service

A separate Python service for private document ingestion, page-aware retrieval, recipe reconstruction, deterministic cooking tools and bounded agent workflows. It is designed to integrate with the existing Kitchen application through a local API; it does not replace Kitchen's UI, catalogue, pantry or planner.

## Current status

P1 foundation and provider abstraction:
- typed environment-backed settings;
- loopback-only FastAPI app, liveness/readiness endpoints and request IDs;
- privacy-aware structured logs that omit prompts and source text;
- provider-neutral `ChatModel` and `EmbeddingModel` protocols;
- Ollama chat and batch embedding adapters;
- deterministic fake providers for offline tests;
- configurable local model names, request timeout, bounded retries and embedding batch size.

PDF ingestion, OCR, databases, retrieval, recipe extraction and agents are **not implemented yet**. Do not point this service at the cookbook library yet.

## Windows PowerShell development

From the repository root:

```powershell
cd D:\Kitchen\services\culinary-rag
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -e ".[dev]"
pytest -q
ruff check .
culinary-rag
```

The service defaults to `127.0.0.1:8110`. Open:
- `http://127.0.0.1:8110/health`
- `http://127.0.0.1:8110/ready`
- `http://127.0.0.1:8110/docs` (development/test only)

Copy `.env.example` to `.env` only when local overrides are needed. Never commit `.env`.

## Model providers

The production-facing code depends on protocols in `culinary_rag.providers.base`, not Ollama-specific classes. The first adapter uses the local Ollama HTTP API and Python's standard library, so no Ollama SDK or cloud API key is required.

Default model configuration:
- Chat: `qwen3.5:4b-q4_K_M`
- Embeddings: `qwen3-embedding:0.6b`
- Ollama: `http://127.0.0.1:11434`

Change the model names through `CULINARY_RAG_CHAT_MODEL` and `CULINARY_RAG_EMBEDDING_MODEL`, or use a local `.env` file. The endpoint validator rejects non-loopback hosts. Timeout, retry count, temperature and batch size are also configurable. Provider construction does not call Ollama; the first model request does.

Example from the service directory:

```powershell
@'
from culinary_rag.config import get_settings
from culinary_rag.providers import ChatMessage, create_providers

providers = create_providers(get_settings())
answer = providers.chat.complete([
    ChatMessage(role="system", content="You are a careful cooking assistant."),
    ChatMessage(role="user", content="Explain why dal is simmered after pressure cooking."),
])
print(answer.content, answer.model)
'@ | .\.venv\Scripts\python.exe -
```

Run that example only after Ollama is running and the configured chat model is available. The embedding adapter batches inputs and returns the model identity and vector dimension alongside vectors. The fake embedding provider creates deterministic hash vectors solely for tests; those vectors have no semantic meaning and must never be used for real retrieval.

## Local data

The default data directory is `~/.culinaryrag` (on Windows, under the current user's home directory). It is configurable with `CULINARY_RAG_DATA_DIR`. The service does not create this directory until a component needs it.

Source PDFs, OCR text, embeddings, vector stores, local databases, user profiles, pantry snapshots and private traces must remain local and Git-ignored. Use synthetic fixtures in tests. Cloud model calls are not part of local mode.

## Module boundaries

```text
src/culinary_rag/
  api/             HTTP routes and API contracts
  agents/          bounded ReAct and supervisor workflows
  evaluation/      versioned retrieval and agent benchmarks
  ingestion/       manifest, PDF extraction, OCR and cache
  providers/       provider protocols, Ollama adapters and fakes
  recipes/         schemas, reconstruction and normalization
  retrieval/       hybrid search and evidence assembly
  tools/           deterministic cooking and planning tools
```

## Design constraints

- No hardcoded developer-machine paths.
- Importing the package does not connect to Ollama or create local data.
- Model integrations are behind interfaces and tested with fake providers.
- Provider and vector metadata must record model identity and embedding dimension.
- Cookbook-derived claims require document and page provenance.
- Unknown quantities stay unknown; the model cannot invent missing recipe facts.
- Bind to loopback only until remote-access security is separately reviewed.
