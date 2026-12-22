# CulinaryRAG corpus, licensing and privacy policy

**Status:** Baseline policy; source-by-source clearance is still required  
**Effective date:** 2026-12-22  
**Applies to:** Kitchen and the proposed `services/culinary-rag/` service

## 1. Purpose and operating principle

CulinaryRAG is local-first. Cookbook PDFs, extracted text, OCR output, page images, embeddings, vector indexes, private exports and personal household data stay on the user's machine by default.

This document defines engineering controls. It is not a legal opinion and does not establish that any particular source may be copied, processed, transformed or redistributed. A purchased or otherwise accessible copy of a book does not, by itself, establish permission to publish its text, scans, images or a substantial substitute for its contents. Review the applicable licence, terms and law for each source before processing or publishing it.

**Default-deny rule:** A source marked `NOT_REVIEWED` must not enter the ingestion pipeline. Do not infer permission from possession, a working PDF, a public search result, or use in an earlier prototype.

## 2. Data classification

| Class | Examples | Default handling |
|---|---|---|
| Public / approved | Project source code, synthetic fixtures, openly licensed data within its licence, explicitly approved public documentation | May be committed after review |
| Public bibliographic metadata | Minimal title/author/edition, source ID, page locator, source URL and rights status | Publish only when the metadata itself is permitted and contains no private path or user detail |
| Restricted source content | Cookbook PDFs, page images, OCR text, extracted recipe prose, ingredients, quantities, instructions, long summaries and substantial excerpts | Local-only; never commit by default |
| Restricted derivatives | Chunks, embeddings, vector indexes, FTS rows, caches, reconstructed recipes and generated exports derived from restricted content | Treat at least as restrictively as the source unless a documented review approves a narrower scope |
| Private user data | Names, contact details, roll numbers, profiles, diet/allergen preferences, pantry state, meal plans, health data and household records | Local-only; do not place in public issues, logs, demos or repository metadata |
| Operational telemetry | Trace IDs, timings, counters, status codes and error categories | Minimize and redact; no source text, personal data, raw prompts or secrets |

A hash, embedding, chunk ID or short summary is not automatically safe to publish. Treat derived material as restricted until reviewed.

## 3. Rights register and allowed actions

Every source must have an entry in `docs/privacy/corpus-register.template.csv` (copy it to a private local register for actual sources; do not commit the populated register if it reveals the user's library).

Use one of these explicit states:

- `NOT_REVIEWED`: ingestion prohibited.
- `LOCAL_PROCESSING_CONFIRMED`: the maintainer has recorded the basis and scope for local processing; public redistribution is not permitted by this status.
- `PUBLIC_METADATA_ONLY`: only the reviewed minimal metadata fields may be published.
- `PUBLIC_DERIVATIVES_APPROVED`: only the specifically described derivative fields and uses may be published.
- `REDISTRIBUTION_APPROVED`: source redistribution is permitted only within the recorded licence/permission scope.
- `REVOKED`: stop new processing and run the deletion procedure.

Record the evidence or basis, applicable terms/URL, permitted purpose, permitted outputs, restrictions, reviewer and review date. A status is a project control, not a legal certification. When the permission scope is unclear, keep the source at `NOT_REVIEWED` and seek appropriate advice.

## 4. Current repository review — unresolved release risk

The repository is public. The current tree contains source-linked, book-derived data, not only generic bibliographic metadata:

- `data/b1_masters.json` and `data/b2_cards.json` contain detailed recipe records, including introductions, ingredients, quantities and other recipe content.
- `data/jaffrey_index.json` contains structured recipe records associated with *Indian Cookery* by Madhur Jaffrey.
- `data/library_index.json` contains a catalogue of cookbook sources and recipe-level metadata.
- `data/data.json` is a generated application data bundle and may include content from the source data above.

The maintainer has confirmed that the two books represented by `data/b1_masters.json` and `data/b2_cards.json` are written by the maintainer. For the maintainer-authored prose and recipe records in those two works, the maintainer can authorize project use and publication. This is recorded as an owner attestation dated 2026-12-22, not as an independent legal audit.

That confirmation does not automatically clear third-party photographs, illustrations, quotations, trademarks, source material, or other embedded content that may appear in the PDFs or exported assets. Keep the actual PDF files and page images private unless their complete contents are separately cleared. `data/data.json` is a generated combined bundle and must be reviewed as a mixed-content artifact before its contents are treated as wholly project-authored.

The remaining book-derived records are separate:
- `data/jaffrey_index.json` contains structured records associated with *Indian Cookery* by Madhur Jaffrey.
- `data/library_index.json` contains a catalogue of additional cookbook sources and recipe-level metadata.

Their rights and permitted processing/publication scope remain `NOT_REVIEWED` unless and until a source-specific register entry records a supported basis.

**Required follow-up before claiming corpus clearance:** review third-party source records and any embedded third-party material in the maintainer-authored books; review the generated mixed-content bundle; and record the public scope for each source. If a file contains uncleared material, replace or remove only the affected material and assess whether repository-history remediation is necessary. Deleting a file in a later commit does not erase earlier Git history, clones or forks.

Until this review is complete:
- do not add more cookbook-derived text, OCR output, page images or embeddings to the public repository;
- do not use the existing records as proof that the wider PDF library is cleared;
- use synthetic or explicitly permitted sample content in public demos;
- do not silently delete existing user-facing recipe data as part of this policy commit.

## 5. Local storage and Git boundary

The following remain local-only by default:

- source PDFs and extracted page images;
- OCR text, OCR page cache and extraction intermediates;
- full extracted or reconstructed cookbook text;
- Chroma/vector stores, SQLite/FTS databases, DuckDB files and ANN indexes;
- ingestion manifests that reveal the user's private library or local filesystem paths;
- private corpus exports, debug dumps, prompts, traces and logs;
- household profiles, pantry snapshots, meal plans and health-related inputs.

Use the repository's `.gitignore` rules as a safety net, not as the only control. Before every commit, inspect `git status --short` and `git diff --cached --stat`; do not stage an entire data, cache, export or home directory. Do not place source PDFs inside tracked folders.

The service must bind to loopback by default. In local mode, no cookbook evidence, raw prompt or household profile may be sent to a cloud model or remote observability service. Remote access must be an explicit, separately reviewed feature with user consent and a documented data flow.

## 6. Provenance requirements

Every extracted or reconstructed record must retain enough provenance to trace a claim back to the source without exposing the user's absolute file path.

Minimum fields for an indexed evidence record:

- `document_id`: stable identifier derived from the source SHA-256 (for example, `sha256:<hex>`);
- `source_title`, `author`, `edition` and `rights_status`;
- `pdf_page`: one-based page number in the actual PDF;
- `printed_page`: printed page number when visible, otherwise null;
- `page_start` / `page_end` or a stable page-span locator;
- `extraction_method`: native text, OCR or manual correction;
- `ocr_engine_version` and `pipeline_version` when applicable;
- `content_kind`: source quotation, structured extraction, human correction or model-generated suggestion;
- `ingested_at` and source fingerprint.

Keep the original source wording distinct from normalized ingredients, deterministic calculations and model suggestions. Never present an inferred or generated completion as a cookbook fact. Store source paths only in a private local manifest. Deduplicate by content hash while retaining source identity and page-level provenance.

## 7. Logging, traces and errors

Default telemetry is metadata-only. Allowed examples include a random trace ID, route name, provider/model identifier, elapsed time, token counts, result status, retrieved evidence IDs and counts.

Do not log:
- raw PDFs, OCR text, retrieved passages or generated source excerpts;
- raw user prompts or full model responses;
- names, phone numbers, email addresses, roll numbers, home paths or household/health details;
- API keys, access tokens, cookies or environment variables.

Errors must be sanitized before returning or persisting them. Debug-content capture, when ever needed, must be opt-in, local-only, time-bounded and redacted. Tests and fixtures must use synthetic values.

## 8. Retention and deletion

Keep local source data only while the user intends to use it and its recorded processing basis remains valid. Re-review a source when its licence/terms change, when the purpose changes, or at least once a year.

When a source is removed, its permission is revoked, or the user requests deletion:
1. stop new ingestion and retrieval for that source;
2. delete its extracted text, page images, OCR cache, chunks and embeddings;
3. delete corresponding vector-store and FTS/database records;
4. remove derived exports and temporary files;
5. invalidate caches and record stores that can regenerate the deleted material;
6. verify that searches no longer return the source;
7. record a deletion receipt containing identifiers and counts only, not source content.

If backups are introduced, document their expiry schedule and do not claim immediate complete erasure while a backup still contains the source. For material already pushed to a public Git repository, assess history rewriting and downstream copies; a normal deletion commit is insufficient to guarantee removal.

## 9. Nutrition data and attribution

The current `tools/nutrition.py` module states that its approximate values are based on USDA FoodData Central and the Indian Food Composition Tables (IFCT 2017), rounded. Its present top-level description is not a complete per-entry citation or licence register.

Before expanding or redistributing nutrition data:
- record the exact dataset/table, release or edition, access date and source URL for each mapping;
- verify the applicable reuse, attribution and redistribution terms for that dataset and each extracted field;
- preserve required attribution and disclaimers;
- distinguish measured/source values from estimates, conversions and project calculations;
- do not imply that approximate recipe nutrition is clinical or laboratory measurement.

Do not assume that one dataset's terms automatically apply to another dataset or third-party compilation. A future nutrition-source registry should map each ingredient key to one or more traceable source records.

## 10. Public demos and release checklist

Public demos must use synthetic fixtures, project-authored content, or content whose public use is explicitly approved. A demo must not expose the private PDF collection, extracted text, embeddings, local paths, private user state or raw traces.

Before a release, verify:
- [ ] Every ingested source has an explicit rights-register status and recorded basis.
- [ ] Public files and generated bundles have been reviewed for source-derived content.
- [ ] PDFs, OCR caches, local databases, vector stores, private exports and logs are ignored by Git.
- [ ] Provenance preserves document and page identifiers.
- [ ] Logs and traces contain no source text, prompts, secrets or personal data.
- [ ] Nutrition sources and attribution have been reviewed.
- [ ] Public examples are permitted or synthetic.
- [ ] No personal phone number, roll number, private email, home path or household record appears in public metadata.
- [ ] Existing Kitchen tests and the data-hygiene test pass.

## 11. Open governance items

This policy establishes the required controls, but it does not close the following work:
1. Complete the source-by-source rights register for the user's PDF library.
2. Review third-party records and embedded material in the two maintainer-authored books; review the generated mixed-content bundle and decide whether any redaction/replacement or Git-history remediation is needed.
3. Add per-entry provenance for existing and future nutrition mappings.
4. Implement source-scoped deletion and verify removal across all stores once the CulinaryRAG service exists.

These remain explicit acceptance items for Issue #5.
