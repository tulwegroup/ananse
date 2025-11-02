# FRIS (Fraud & Revenue Intelligence System) – Production Blueprint v1

## 1. Executive Summary
FRIS is a national-scale analytics and decisioning platform for Nigeria Customs that orchestrates risk detection, automated interventions, and measurable revenue protection across the full shipment lifecycle (pre-arrival → arrival → clearance → post-clearance). This blueprint consolidates the functional brief into an implementable architecture with operational guardrails, data contracts, deployment topology, and rollout plan required to deliver a provably auditable, explainable, and secure production system integrated with UCMS (B'Odogwu) and partner agencies.

## 2. Business & Operational Objectives
- **Detect:** Surface misclassification, undervaluation, false origin, duty exemption abuse, split consignments, identity or agent fraud, and payment leakages using multimodal analytics.
- **Prevent:** Execute automated HOLD/STOP instructions with SLA timers and real-time selectivity recommendations (red/yellow/green) pushed back to UCMS.
- **Recover:** Prioritize Post-Clearance Audit (PCA) using expected recovery modeling; auto-draft case packs with supporting evidence and legal context.
- **Measure:** Provide defensible Money Saved (MS) and Revenue Uplift (RU) KPIs, establishing baselines and counterfactuals for policy validation.
- **Trust:** Guarantee explainability, governance, legal chain-of-custody, and privacy compliance for all automated actions and analytics outputs.

## 3. Target Outcomes & KPIs
- **Money Saved (MS):** Sum of collected uplift from blocked/adjusted declarations plus prevented leakages attributable to FRIS triggers.
- **Revenue Uplift (RU):** Difference between FRIS-era duties collected and baseline, normalized for volume/mix.
- **Hit Rate:** % of red/yellow channel decisions leading to adverse findings.
- **False Positive Rate:** % of holds resolved cleanly.
- **Operational KPIs:** SLA adherence for HOLD/STOP reviews, PCA recovery velocity, reconciliation match rate, model drift indicators.
- **Compliance KPIs:** Audit closure timeliness, override justification completeness, policy change approvals.

## 4. Solution Architecture Overview
```
Data Sources → Streaming/Lakehouse → Core Analytics Services → Decision Orchestrator → UCMS & Partner Interfaces → Operations Consoles & Dashboards
```
### 4.1 Data Ingestion & Integration
- **UCMS Event Bus (Kafka/Redpanda):** Form M, PAAR, SGD, manifests, NII metadata, payments, release events, amendments.
- **External Feeds:** CBN FX, tariff & valuation reference tables, shipping line EDI, bank settlement, terminal TOS, watchlists/sanctions, corporate registry, CRMS intel.
- **Pipelines:** Dual path (streaming with schemas + batch lake loads). Implements schema registry enforcement, dead-letter queues (DLQs), lineage tagging, and GDPR/NDPR-compliant PII minimization.

### 4.2 Core Services (Microservice Mesh)
- **Entity Resolution & Graph Service:** Deduplicates parties and builds risk graph (Neo4j/JanusGraph/Neptune) with streaming updates and watchlist overlays.
- **Risk Scoring Service:** Ensembles ML models, business rules, and price-band lookups to output risk.score.v1 events with reason codes.
- **Document Forensics:** OCR/NLP extraction, metadata validation, tamper heuristics, signature integrity checks, template reuse detection.
- **NII Triage:** Embedding-based anomaly detection for X-ray imagery, with heatmap guidance for inspectors.
- **Revenue Reconciliation:** Compares UCMS assessments vs. bank settlements vs. CBN FX conversions, highlighting SHORT/OVER/DELAYED statuses.
- **Decisioning Orchestrator:** Policy engine evaluating holds/stops/escalations, managing TTLs, notifications, and auto-lift logic.
- **Case Management & PCA Optimizer:** Orchestrates case lifecycle, expected recovery prioritization, evidence packaging, and workflow integration with PCA teams.

### 4.3 Storage & Data Platforms
- **Data Lakehouse:** Parquet/Delta/Iceberg on object storage for raw/staged/curated zones plus feature persistence.
- **Online Feature Store:** Low-latency retrieval for risk scoring; offline store for training parity.
- **Graph Database:** Captures network relationships and ring detection outputs.
- **Immutable Audit Log:** WORM storage with object lock (e.g., S3 Object Lock) capturing hashed signed events.
- **Operational Datastores:** PostgreSQL for transactional entities (actions, cases, reconciliation snapshots).

### 4.4 Experience Layer
- **Operations Console:** Unified risk queue, case files, release/override workflow, investigation toolkit.
- **Executive Dashboard:** High-level KPIs, risk heatmaps, reconciliation status, policy performance.
- **APIs & Webhooks:** REST/gRPC endpoints for UCMS integration, partner notifications, and third-party insights.

### 4.5 Security & Compliance Controls
- **Zero-Trust:** mTLS across services, OIDC federation, ABAC/RBAC aligned with agency roles (Valuation, PCA, Enforcement, Release Authority).
- **Policy Integrity:** Hardware-backed signing for policy updates; append-only ledger with event hashing.
- **Data Governance:** Column-level encryption, tokenization for PII, retention schedules, DPAs with banks/terminals.
- **Monitoring:** Continuous compliance checks, access audits, anomaly alerts on privileged actions.

### 4.6 Observability & Resilience
- **Telemetry Stack:** Structured logs, distributed tracing, metrics (Prometheus/OpenTelemetry) with per-policy hit rates.
- **Reliability Patterns:** Active-active deployment (Lagos ↔ Abuja), circuit breakers, fallback rules, queue replay, chaos drills, 99.9% SLO with P99 < 300 ms for scoring API.

## 5. Data Contracts & Schema Governance
- **Canonical Schemas:** declaration.v1, risk.score.v1, nii.finding.v1, recon.payment.v1 (JSON/Avro).
- **Schema Registry:** Enforces backward/forward compatibility with automated linting in CI; producers register versions with metadata (owner, rollout plan).
- **Contracts:** UCMS producers write `ucms-*`; FRIS consumers enforce schema validation and dead-letter invalid messages. DLQ envelope captures source topic, offset, error type, raw payload (base64).
- **Data Quality Gates:** Field-level validations (e.g., item weight vs. container capacity), code tables (HS, Incoterms), temporal sanity checks (ETA vs. lodgement).

## 6. Risk Scoring, Decisioning & Price Bands
- **Feature Families:** Valuation, HS misclassification, origin/route anomalies, graph/network risk, behavioral signals, document integrity, NII embeddings, payment leakage.
- **Price Band Service:** Maintains HS6 × origin × Incoterm 18-month rolling bands (P10–P90), brand/year exceptions, synthetic QA flags.
- **Policy Engine:** Declarative YAML (versioned) mixing deterministic logic with threshold-based actions. Supports escalate routing, TTL, and SLA timers.
- **Explainability:** SHAP-based reason codes, narrative explanations, evidence links (historical comparables, graph slices) surfaced in console and audit logs.
- **Human-in-the-loop:** Officers override with justification; overrides feedback into labeling for model retraining.

## 7. Release Control Mechanics
- **HOLD:** Blocks UCMS release, starts SLA countdown (e.g., 48 hours), mandates review tasks (valuation/NII/inspection). Auto-lifts when SLA expires and no adverse findings.
- **STOP:** Hard block requiring senior authorization. Triggered by high-confidence signals (forgeries, watchlist hits). Release only via documented override with second-factor authentication.
- **Chain-of-Custody:** All hold/stop actions hashed, signed, and written to immutable audit ledger; UCMS notified asynchronously with receipt acknowledgement.

## 8. Case Management & PCA Optimization
- **Auto-Drafted Case Files:** Consolidate valuation deltas, evidence, legal citations, precedent cases, recommended assessments, and expected recovery.
- **Tasking Workflow:** Assign cases to teams with due dates, checklists, attachment management, and communication logs.
- **Recovery Tracking:** Tracks assessed vs. collected vs. appealed with interest/penalty accruals and dispute outcomes.
- **Uplift Modeling:** Expected Recovery = P(adverse) × value delta × tariff rate; supports queue prioritization.

## 9. Document Forensics
- **OCR Pipeline:** Ingests attachments, normalizes, extracts entities, and compares hashed segments.
- **Tamper Detection:** EXIF analysis, font/spacing anomalies, signature image tampering (copy-move, resampling), template reuse across declarations.
- **Feedback Loop:** Flagged documents feed training datasets; integration with oversight teams for prosecution-ready evidence.

## 10. NII (X-ray) Triage
- **Modeling:** CNN/ViT embeddings trained on labeled NII dataset; anomaly scoring vs. declared commodity class.
- **Inspection Guidance:** Heatmap overlays pinpoint suspect regions; red-channel prioritization.
- **Integration:** NII findings routed to decision engine and inspection tasking; cross-validated with declaration attributes and manifest data.

## 11. Revenue Reconciliation & Leakage Radar
- **Payment Matching:** Align assessed vs. bank settlement vs. FX rate; track SHORT/OVER/DELAYED cases with interest computations.
- **Terminal Correlation:** Compare terminal gate timestamps with UCMS release to detect ghost releases/off-system exits.
- **Alerting:** Reconciliation anomalies generate cases or operations alerts with severity tiers.

## 12. Analytics & Dashboards
- **Executive Views:** Today/MTD/YTD Money Saved, Revenue Uplift, recovery pipeline, risk heatmaps, top rings, hold aging, price band drift, bank reconciliation status, NII hit rate.
- **Valuation Page:** Interactive HS6 selector, band vs. declared charting, severe undervaluation table.
- **PCA Page:** Queue prioritized by expected recovery, recoveries by command.
- **Self-Service:** Export APIs with OAuth2 scopes (`fris.read`, `fris.write`).

## 13. Data Model (Simplified PostgreSQL)
Tables: `declarations`, `items`, `risk_scores`, `actions`, `payments`, `cases`, `audit`. Indexed for high-volume queries. Materialized view `kpi_money_saved` aggregates per-declaration uplift (populated with valuation pipeline outputs).

## 14. API Surface (Selected Endpoints)
- `POST /risk/score` — synchronous risk scoring (returns `risk.score.v1`).
- `POST /decision/ingest` — ingestion from UCMS topics, triggers policy evaluation.
- `POST /decision/override` — human override with role-based authorization and justification.
- `POST /cases/open`, `GET /cases/:id`, `POST /cases/:id/close` — case lifecycle.
- `POST /recon/payment` — bank webhook ingestion.
- `GET /recon/summary`, `GET /kpi/money_saved` — KPI & reconciliation retrieval.
- Swagger/OpenAPI 3.0.3 with OAuth2 scopes, example payloads, and schema references.

## 15. Streaming Topology (Kafka Topic Map)
Topics (kebab-case) with Avro payloads, idempotent producers, DLQs, 12–180 day retention:
- `ucms-declarations.v1`, `ucms-paar.v1`, `ucms-payments.v1`, `ucms-release.v1`, `nii-images.meta.v1`
- `fris-risk-scores.v1`, `fris-decisions.v1`, `fris-actions.v1`, `fris-cases.v1`, `fris-recon.v1`, `fris-price-bands.v1`, `fris-alerts.v1`
- Mirrored across Lagos/Abuja clusters via MirrorMaker2; headers include `trace_id`, `schema_id`, `policy_version`, `producer_service`, `signed_at`.

## 16. ML Pipeline & Operations
- **Offline Loop:** Data labeling from adverse findings and PCA outcomes, feature engineering, model training (HS NLP classifier, price band estimator, graph link prediction, anomaly detectors), validation, fairness checks.
- **Online Loop:** Feature service, real-time scoring, canary rollouts, shadow comparisons, performance and drift monitoring, fallback to rules on degradation.
- **Model Registry:** Versioning, approval workflows, lineage tracking, auto-documentation of SHAP features and training datasets.

## 17. Governance, Legal, and Ethics
- **Policy Board:** Approves rule & threshold changes; changes hashed, versioned, and logged with sign-off metadata.
- **Explainability Mandate:** All HOLD/STOP decisions require reason codes and linked evidence.
- **Data Protection:** PII minimization, encryption at rest/in transit, retention limits, NDPR compliance.
- **Appeals & Redress:** Workflow within case management with SLA tracking and actor accountability.

## 18. Deployment & SRE
- **Topology:** Active-active regions, autoscaling microservices via Kubernetes, managed Kafka (with cross-region replication), API Gateway with WAF.
- **SRE Practices:** Runbooks, incident response, chaos testing, synthetic probes, config drift detection.
- **Failover Strategy:** Automated region failover, warm standbys, periodic disaster recovery drills.

## 19. Rollout Plan (90-day PoV → National Scale)
1. **Day 0–15:** Integrate UCMS topics, bank webhooks; ingest 18-month history; seed price bands for priority HS chapters (87, 84, 85).
2. **Day 16–45:** Shadow mode (no holds) to validate scores, calibrate thresholds, train officers, refine dashboards.
3. **Day 46–75:** Soft enforcement on top 5% risk tail; staffed valuation desk; launch PCA optimizer.
4. **Day 76–90:** Expand enforcement coverage to 15–20% high-risk declarations; activate executive dashboards; publish MTD Money Saved; run go/no-go review.

## 20. Risks & Mitigations
- **False Positive Spike:** Phased rollout, rapid override tooling, continuous calibration, sensitivity analysis.
- **Data Quality Issues:** Schema validation, automated QA rules, source reconciliation, lineage tracking.
- **Change Resistance:** Co-design sessions with commands, training, transparent explanations, quick feedback loops.
- **Security Breach:** Zero-trust enforcement, continuous monitoring, least-privilege RBAC, hardware key management.
- **Operational Overload:** SLA dashboards, staffing models, automation of case drafting, triage prioritization.

## 21. Next Build Artifacts
- OpenAPI spec (YAML), database DDL scripts, Kafka topic ACL matrix, RBAC policy definitions, dashboard wireframes, operational runbooks, CI schema compatibility checks, price band pipeline notebook, policy packs with default thresholds, drift monitoring playbooks.

## 22. Integration Requirements (UCMS & Partners)
- Streaming access to declarations, PAAR, payments, releases.
- Write-back hooks for HOLD/STOP decisions and channel recommendations.
- Bank settlement APIs with unique declaration references and reconciliation acknowledgments.
- Terminal gate/exit events, NII image feeds, watchlist updates, and sanctions feeds.

---
This blueprint operationalizes the FRIS vision into a deployable, auditable platform capable of delivering measurable revenue protection outcomes while maintaining transparency, legal defensibility, and joint operations readiness.
