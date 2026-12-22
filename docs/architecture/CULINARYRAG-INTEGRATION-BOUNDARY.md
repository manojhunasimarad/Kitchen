# CulinaryRAG integration boundary and architecture decision

**Status:** Proposed — review before implementation  
**Date:** 2026-12-22  
**Parent:** Kitchen repository, CulinaryRAG roadmap

## 1. Decision

Keep the existing Kitchen application as the user-facing product and add a separately testable Python service for corpus intelligence.

Proposed service location:

`services/culinary-rag/`

Do not rebuild the existing recipe catalogue, pantry, household preferences, serving scaling, nutrition calculations or meal planner. CulinaryRAG should expose a narrow local API and reuse those capabilities through explicit adapters.

## 2. Existing capability reuse matrix

| Existing Kitchen capability | Current implementation/evidence | CulinaryRAG decision |
|---|---|---|
| Recipe catalogue and IDs | `data/data.json`, `src/library.js`, build scripts | Reuse IDs and metadata through an adapter; do not recreate catalogue |
| Pantry and shopping state | Existing frontend data model and pantry modules | Keep as source of truth; send only minimal user-approved snapshot to local API |
| Household and dietary constraints | `src/household.js`, existing diet rules/tests | Reuse as deterministic policy inputs; hard constraints cannot be overridden by an LLM |
| Serving scaling | Existing core/nutrition logic and tests | Reuse or port behind a tested adapter; do not ask LLM to calculate |
| Nutrition estimates | `tools/nutrition.py` and recipe data | Reuse only with provenance/data-source review; keep approximate and traceable |
| Meal planning and prep-ahead | Existing planner, prep and household scheduling modules | Reuse the existing product planner; CulinaryRAG supplies evidence and candidate recommendations |
| Cooking experience | Existing cooking flow, timers, voice/step UI | Keep in Kitchen; do not duplicate in Python service |
| Deterministic recipe-scoped retrieval | `tools/cooking_assistant.py` | Preserve as fallback and comparative baseline; extend with corpus-wide retrieval in the new service |
| Local HTTP preview | `tools/serve.py` | Keep serving current app; new FastAPI service is separate initially |
| Optional local model selector | Existing Ollama integration selects evidence IDs, not generated cooking facts | Reuse lessons/guardrails; replace with provider abstraction and controlled agent workflows |
| Gemini Kitchen AI | `src/ai.js` | Keep separate; CulinaryRAG local mode must not silently route private cookbook content to Gemini |

## 3. Existing local assistant boundary

The current local preview is deliberately bounded:
- It retrieves evidence from the selected recipe using deterministic token/TF-IDF-style overlap.
- It can optionally ask Ollama to select evidence IDs from supplied candidates.
- The model is instructed not to create new recipe facts, quantities or steps.
- The current local server is Python standard-library HTTP, not FastAPI.
- The current route accepts a recipe ID and question; it is not a general corpus RAG API.

This is a useful safety baseline and fallback, but not the final CulinaryRAG system.

## 4. Target architecture

```mermaid
flowchart TD
    U[Kitchen UI] -->|minimal local request| A[FastAPI adapter]
    A --> O[Orchestrator]
    O --> R[Recipe and corpus retrieval]
    R --> V[Chroma vector index]
    R --> F[SQLite FTS5]
    R --> D[Local document store and provenance]
    O --> T[Typed deterministic tools]
    T --> P[Kitchen pantry adapter]
    T --> S[Serving and nutrition adapters]
    T --> M[Meal planning adapter]
    O --> L[LLM provider interface]
    L --> Q[Ollama adapter]
    Q --> QW[Qwen local models]
    I[Local ingestion CLI/jobs] --> X[PDF text extraction and OCR]
    X --> D
    X --> V
    X --> F
```

### Component ownership

**Kitchen owns**
- UI, recipe catalogue identity, household profiles, pantry, shopping, meal plan, existing cooking workflow.
- Existing deterministic calculations where they are already tested.

**CulinaryRAG owns**
- Private document manifest and ingestion pipeline.
- PDF extraction/OCR and page-level provenance.
- Recipe reconstruction and normalization records.
- Hybrid retrieval and evidence assembly.
- Provider interfaces, ReAct and LangChain orchestration.
- Evaluation datasets/results, API and agent observability.

**Ollama owns**
- Local inference only. It is not an application database or business-rules engine.

## 5. Proposed API contract (versioned)

Initial endpoints:

| Method | Route | Responsibility |
|---|---|---|
| GET | `/health` | Process liveness |
| GET | `/ready` | Readiness of configured stores/providers |
| POST | `/v1/query` | Grounded cooking question and evidence response |
| GET | `/v1/recipes/search` | Search extracted/indexed recipe records |
| GET | `/v1/recipes/{recipe_id}` | Fetch structured recipe with provenance |
| POST | `/v1/pantry/match` | Deterministically compare ingredients against supplied pantry snapshot |
| POST | `/v1/meal-plans/preview` | Preview a schedule using existing Kitchen constraints |
| POST | `/v1/ingestion/jobs` | Start local corpus ingestion (local/admin access only) |
| GET | `/v1/ingestion/jobs/{job_id}` | Inspect ingestion progress |

### Query request (illustrative)

```json
{
  "query": "Suggest paneer curry options using ingredients I have",
  "recipe_id": null,
  "servings": 2,
  "constraints": {
    "diet": "veg",
    "max_active_minutes": 45
  },
  "pantry_snapshot": [
    {"ingredient_id": "paneer", "status": "have", "quantity": null}
  ]
}
```

The UI sends only fields needed for the current request. Pantry quantity `null` means unknown, not unlimited stock. The service must not assume that an item marked Have has sufficient quantity.

### Query response (illustrative)

```json
{
  "answer": "I found two source-supported paneer options...",
  "status": "grounded",
  "citations": [
    {
      "document_id": "sha256:...",
      "book_title": "Example cookbook",
      "pdf_page": 123,
      "printed_page": 117,
      "evidence_id": "chunk-..."
    }
  ],
  "missing_information": [],
  "suggestions": [],
  "trace_id": "..."
}
```

These are proposed schemas, not an implemented API. Use Pydantic models and version the contract before frontend integration.

## 6. Evidence and trust rules

- Every cookbook-derived recipe fact must map to one or more source page spans.
- Printed page and PDF page are separate fields; do not assume they match.
- If the source omits a quantity, method step or timing, represent it as unknown.
- Separate source instructions, deterministic calculations and model suggestions in the response.
- A model cannot invent or silently complete source recipes.
- Unknown pantry quantities are uncertain, not available.
- A food-safety or allergen question requires vetted evidence and conservative handling; otherwise abstain.
- Nutrition is approximate and requires traceable food-composition mappings.
- A recipe is not kitchen-tested unless an actual trial is recorded.

## 7. Privacy and runtime rules

- Default to loopback-only service binding.
- Do not commit source cookbooks, OCR caches, full extracted copyrighted text, local vector databases, personal pantry exports or traces containing sensitive data.
- Do not expose ingestion/admin routes to a public host.
- Do not make browser-to-cloud calls with cookbook evidence in local mode.
- Keep Ollama native on Windows initially; the API may later run in Docker and reach the host model service through a configurable URL.
- Retain the existing deterministic assistant as a graceful fallback.

## 8. Definition of integration done

- The new service runs independently and has typed request/response schemas.
- Kitchen can call it only when the user enables local assistant mode.
- When the service is down, existing Kitchen behavior remains available.
- Existing Kitchen build and test suite remains green.
- New Python service tests run offline with mock providers.
- End-to-end response contains citations or explicit abstention.
- A documented data flow and privacy review are complete.

## 9. Next implementation sequence

1. Finish local baseline and feature audit (Issue #4).
2. Complete corpus privacy/provenance policy (Issue #5).
3. Scaffold the Python service and test harness (Issue #6/#8).
4. Implement provider interfaces and Ollama adapters (Issue #7).
5. Move current PDF prototype lessons into a tested ingestion module; do not copy its current single-chunk calls blindly.
6. Build page-aware hybrid RAG and benchmark it before implementing agents.
