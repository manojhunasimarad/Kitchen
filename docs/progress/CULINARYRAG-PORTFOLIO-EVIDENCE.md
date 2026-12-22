# CulinaryRAG — Portfolio Evidence Ledger

Use this file to track claims that may eventually appear on the resume. Do not describe a target capability as completed before evidence exists.

| Resume claim | Required artifact | Status |
|---|---|---|
| End-to-end RAG pipeline | ingestion, retrieval and grounded answer code | Planned |
| OCR and incremental ingestion | OCR module, page cache and recovery tests | In progress locally; not yet validated as product code |
| Page-level citations | provenance schema and citation tests | Planned |
| Custom ReAct agent | loop, typed tools and task tests | Planned |
| LangChain tool-calling agent | implementation and controlled comparison | Planned |
| Provider-agnostic interfaces | protocols, Ollama adapter, fakes and tests | Planned |
| FastAPI backend | route schemas, OpenAPI and TestClient suite | Planned |
| Retrieval benchmark | versioned gold set and metrics report | Planned |
| ANN vs exact search | controlled benchmark report | Planned |
| CI/CD | GitHub Actions checks and artifacts | Planned |
| Docker deployment | Compose launch and persistence verification | Planned |
| Human recipe validation | source review records and actual cooking trials | Planned |

## Experiment record template

- Run ID:
- Git commit:
- Corpus manifest version/hash:
- Benchmark version:
- Chat model and version:
- Embedding model and dimension:
- OCR configuration:
- Chunking configuration:
- Retriever configuration:
- Parameters:
- Hit Rate@K:
- Recall@K:
- MRR@K:
- nDCG:
- Citation validity:
- Unsupported-claim rate:
- Tool-selection accuracy:
- Task completion:
- Indexing time:
- Retrieval latency:
- Generation latency:
- Peak memory / hardware:
- Failure analysis:
- Decision / next experiment:

## Reporting rule

Only publish measured figures with their dataset size, benchmark version, hardware, configuration and date. A result from the existing auto-rag-assistant project must not be copied into CulinaryRAG.
