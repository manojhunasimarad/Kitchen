# CulinaryRAG service

A separate Python service for private document ingestion, page-aware retrieval, recipe reconstruction, deterministic cooking tools and bounded agent workflows. It is designed to integrate with the existing Kitchen application through a local API; it does not replace Kitchen's UI, catalogue, pantry or planner.

## Current status

P1 foundation only:
- typed environment-backed settings;
- loopback-only FastAPI app;
- liveness/readiness endpoints and request IDs;
- privacy-aware structured logs that omit prompts and source text;
- offline configuration/API tests.

PDF ingestion, OCR, databases, embeddings, Ollama calls, retrieval, recipe extraction and agents are **not implemented yet**. Do not point this scaffold at the cookbook library yet.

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

## Local data

The default data directory is `~/.culinaryrag` (on Windows, under the current user's home directory). It is configurable with `CULINARY_RAG_DATA_DIR`. The service does not create this directory until a component needs it.

Source PDFs, OCR text, embeddings, vector stores, local databases, user profiles, pantry snapshots and private traces must remain local and Git-ignored. Use synthetic fixtures in tests. Cloud model calls are not part of local mode.

## Module boundaries

```text
src/culinary_rag/
  api/             HTTP routes and API contracts
  agents/          bounded ReAct and supervisor workflows
  evaluation/      versioned benchmark harnesses
  ingestion/       manifest, PDF extraction, OCR and cache
  recipes/         schemas, reconstruction and normalization
  retrieval/       hybrid search and evidence assembly
  tools/           deterministic cooking and planning tools
```

## Design constraints

- No hardcoded developer-machine paths.
- Importing the package does not connect to Ollama or create local data.
- Model/provider integrations must be behind interfaces and covered by fake-provider tests.
- Cookbook-derived claims require document and page provenance.
- Unknown quantities stay unknown; the model cannot invent missing recipe facts.
- Bind to loopback only until remote-access security is separately reviewed.
