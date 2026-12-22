# CulinaryRAG — Engineering Roadmap

> Local-first agentic cooking intelligence, built as a new intelligence service for the existing Kitchen product.

## Product strategy

Kitchen remains the product experience and source of existing recipe catalogue, pantry, nutrition and planning behavior. CulinaryRAG adds a modular Python intelligence service for private cookbook ingestion, evidence-grounded retrieval, structured recipe extraction, deterministic cooking tools, bounded agents, APIs and evaluation.

The service is proposed at `services/culinary-rag/`. Exact placement is confirmed in P0 after repository audit.

## Architecture principles

1. **Local-first:** Ollama runs locally; cookbook PDFs, OCR text, vector indexes, personal pantry/profile data and traces remain on the user's machine by default.
2. **Evidence before generation:** retrieved content must retain document and page provenance; missing recipe facts are reported as missing, not guessed.
3. **Deterministic tools for arithmetic and constraints:** serving scaling, unit conversion, pantry matching, nutrition aggregation and schedule constraints are not delegated to free-form LLM arithmetic.
4. **Provider independence:** agents depend on chat/embedding interfaces; Ollama is the first adapter and test doubles keep CI offline.
5. **Reuse Kitchen:** do not recreate recipe catalogue, pantry, nutrition or planner behavior already present in Kitchen.
6. **Measurable claims:** resume metrics must link to a versioned benchmark, code and reproducible run.
7. **Private corpus hygiene:** do not commit copyrighted PDFs, extracted full text, OCR caches, vector DBs or personal data. Confirm rights before ingestion or redistribution.

## Delivery phases and GitHub issues

| Phase | Outcome | Issues |
|---|---|---|
| P0 — Discovery and governance | Product audit, boundary, corpus provenance and privacy | #3, #4, #5 |
| P1 — Engineering foundation | Python service, provider interfaces, tests/CI, notebook workflow | #6, #7, #8, #37 |
| P2 — Document intelligence | Manifest, duplicates, text/OCR extraction, cache and restart | #9, #10, #11 |
| P3 — Recipe intelligence | Validated schemas, multi-page reconstruction, ingredient normalization | #12, #13, #14 |
| P4 — RAG and retrieval evaluation | Chunking experiments, hybrid retrieval, citations, retrieval benchmark and ANN comparison | #15, #16, #17, #18 |
| P5 — Deterministic cooking tools | Pantry integration, scaling, nutrition, substitutions, multi-dish scheduling | #19, #20, #21, #22, #23 |
| P6 — Agentic workflows | Tool contracts, custom ReAct, LangChain agent, Head Chef supervisor | #24, #25, #26, #27 |
| P7 — Service/product integration | FastAPI and Kitchen local assistant integration | #28, #29 |
| P8 — Evaluation and optimization | Grounding/agent evaluation and model/latency/memory trade-offs | #30, #31 |
| P9 — Deployment and operations | Docker Compose, observability, CI/CD | #32, #33, #34 |
| P10 — Validation and portfolio | Human recipe checks/cooking trials, documentation and demo | #35, #36 |

## Kanban workflow

- **Todo:** accepted, actionable work not yet started.
- **In Progress:** active work; keep WIP low (1–2 major issues).
- **In Review:** implementation complete, awaiting tests/review/evidence.
- **Blocked:** dependency, access or data issue prevents progress.
- **Done:** acceptance criteria, tests and evidence all satisfied.

Recommended custom fields: Phase, Priority, Area, Work type, Effort. Keep GitHub Issues as the durable task records and use this Project for status and roadmap views.

## Definition of done for every implementation issue

- Acceptance criteria are checked.
- Unit/integration tests cover relevant behavior.
- Documentation or notebook explains important design decisions.
- No private corpus or secrets were added.
- Existing Kitchen tests still pass where applicable.
- Results and limitations are recorded; no unsupported metric claims.

## Portfolio evidence map

| Resume claim | Evidence expected |
|---|---|
| End-to-end RAG | ingestion pipeline, chunking experiments, retriever, grounded answer path |
| Citation-grounded generation | valid source/page references and citation evaluation |
| Custom ReAct | bounded loop, typed tools, traces and task benchmark |
| LangChain tool calling | second orchestration implementation using the same tools and comparison report |
| Provider-agnostic interfaces | interfaces, Ollama adapters and offline fake-provider tests |
| FastAPI backend | OpenAPI, routes, Pydantic models and API tests |
| Retrieval evaluation | versioned gold queries, Hit Rate@K, Recall@K, MRR@K and nDCG |
| ANN vs exact search | controlled comparison on identical embeddings and corpus |
| Docker/CI | reproducible Compose launch and GitHub Actions checks |
| Performance analysis | measured OCR/indexing/retrieval/generation latency, memory and hardware configuration |

## Initial end-to-end demo scenario

User asks: “I have paneer, carrots, wheat flour and milk. Help me plan paneer curry, chapati and carrot halwa for two people.”

Expected workflow:
1. Parse intent and constraints.
2. Retrieve relevant recipe evidence from local cookbooks.
3. Reconstruct complete recipes and attach book/page citations.
4. Compare alternatives and surface uncertain/missing details.
5. Match ingredients against Kitchen pantry state.
6. Scale quantities with deterministic calculations.
7. Calculate approximate nutrition only from traceable food-composition mappings.
8. Create a feasible multi-dish schedule respecting equipment and dependencies.
9. Return shopping gaps, preparation sequence and citations.
10. Record evaluation trace/latency without leaking private source text.

## Guardrails

- Cookbook facts are distinct from model suggestions.
- Do not invent quantities, timings, sources or nutrition values.
- Unknown stock quantity is not “available.”
- Hard dietary/allergen constraints cannot be overridden by ranking.
- Never label a recipe kitchen-tested without a documented physical trial.
- Public demos use permitted or synthetic content.
