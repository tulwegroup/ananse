/**
 * FRIS (Fraud & Revenue Intelligence System) - Event Schemas
 * 
 * Type-safe schemas for all FRIS event contracts using Zod.
 * These schemas match the canonical event definitions from the FRIS spec.
 */

import { z } from "zod";

// ============================================================================
// Common Types
// ============================================================================

export const IncotermEnum = z.enum(["CIF", "FOB", "CFR", "EXW", "DDP"]);
export const ChannelEnum = z.enum(["GREEN", "YELLOW", "RED"]);
export const DeclarationStatusEnum = z.enum([
  "FILED",
  "SELECTED",
  "HELD",
  "STOPPED",
  "RELEASED",
  "AMENDED",
  "CANCELLED",
]);
export const FrisActionTypeEnum = z.enum(["ALLOW", "HOLD", "STOP", "ESCALATE"]);
export const PaymentStatusEnum = z.enum(["PENDING", "MATCH", "SHORT", "OVER", "DELAYED"]);
export const VerdictEnum = z.enum(["RELEASE", "INSPECT", "BLOCKED", "FROZEN"]);

// ============================================================================
// Declaration Schema (declaration.v1)
// ============================================================================

export const ConsigneeSchema = z.object({
  tin: z.string().optional(),
  name: z.string().optional(),
  addr: z.string().optional(),
  phones: z.array(z.string()).default([]),
  emails: z.array(z.string()).default([]),
});

export const DeclarantSchema = z.object({
  license_id: z.string().optional(),
  name: z.string().optional(),
});

export const VoyageSchema = z.object({
  bl: z.string().optional(),
  vessel: z.string().optional(),
  eta: z.string().optional(), // ISO 8601 datetime
  origin: z.string().optional(),
  transshipment_ports: z.array(z.string()).default([]),
});

export const DeclarationItemSchema = z.object({
  line_no: z.number().int().positive(),
  declared_hs: z.string(),
  declared_desc: z.string(),
  qty: z.number().positive(),
  uom: z.string(),
  gross_weight_kg: z.number().optional(),
  net_weight_kg: z.number().optional(),
  invoice_value_usd: z.number(),
  incoterm: IncotermEnum.optional(),
  country_origin: z.string().optional(),
  brand: z.string().optional(),
  model: z.string().optional(),
  year: z.number().int().optional(),
});

export const DutiesSchema = z.object({
  duty: z.number().default(0),
  vat: z.number().default(0),
  levies: z.number().default(0),
  total: z.number().default(0),
});

export const DeclarationV1Schema = z.object({
  declaration_id: z.string(),
  ucms_ref: z.string().optional(),
  arrival_port: z.string(),
  lodgement_ts: z.string(), // ISO 8601 datetime
  consignee: ConsigneeSchema,
  declarant: DeclarantSchema,
  voyage: VoyageSchema,
  items: z.array(DeclarationItemSchema).min(1),
  duties: DutiesSchema,
  channel: ChannelEnum.optional(),
  attachments: z.array(z.string()).default([]),
  status: DeclarationStatusEnum.default("FILED"),
});

export type DeclarationV1 = z.infer<typeof DeclarationV1Schema>;
export type DeclarationItem = z.infer<typeof DeclarationItemSchema>;
export type Consignee = z.infer<typeof ConsigneeSchema>;
export type Declarant = z.infer<typeof DeclarantSchema>;
export type Voyage = z.infer<typeof VoyageSchema>;

// ============================================================================
// Risk Score Schema (risk.score.v1)
// ============================================================================

export const ScoresSchema = z.object({
  overall: z.number().min(0).max(1),
  undervaluation: z.number().min(0).max(1),
  misclassification: z.number().min(0).max(1),
  origin_fraud: z.number().min(0).max(1),
  doc_forgery: z.number().min(0).max(1),
  network_risk: z.number().min(0).max(1),
  payment_leakage: z.number().min(0).max(1),
});

export const DecisionSchema = z.object({
  action: FrisActionTypeEnum,
  ttl_minutes: z.number().int().positive().optional(),
});

export const RiskScoreV1Schema = z.object({
  declaration_id: z.string(),
  ts: z.string(), // ISO 8601 datetime
  scores: ScoresSchema,
  reason_codes: z.array(z.string()),
  decision: DecisionSchema,
  policy_version: z.string(),
});

export type RiskScoreV1 = z.infer<typeof RiskScoreV1Schema>;
export type Scores = z.infer<typeof ScoresSchema>;
export type Decision = z.infer<typeof DecisionSchema>;

// ============================================================================
// NII/X-ray Finding Schema (nii.finding.v1)
// ============================================================================

export const NiiFindingV1Schema = z.object({
  declaration_id: z.string(),
  container: z.string(),
  anomaly_score: z.number().min(0).max(1),
  suspected_items: z.array(z.string()),
  explanations: z.array(z.string()),
});

export type NiiFindingV1 = z.infer<typeof NiiFindingV1Schema>;

// ============================================================================
// Payment Reconciliation Schema (recon.payment.v1)
// ============================================================================

export const PaymentReconV1Schema = z.object({
  declaration_id: z.string(),
  bank_ref: z.string().optional(),
  assessed: z.number(),
  paid: z.number(),
  delta: z.number(),
  fx_rate: z.number().optional(),
  status: PaymentStatusEnum,
  currency: z.string().default("NGN"),
  assessed_at: z.string().optional(), // ISO 8601 datetime
  paid_at: z.string().optional(), // ISO 8601 datetime
});

export type PaymentReconV1 = z.infer<typeof PaymentReconV1Schema>;

// ============================================================================
// FRIS Action Schema (fris.action.v1)
// ============================================================================

export const FrisActionV1Schema = z.object({
  declaration_id: z.string(),
  ts: z.string(), // ISO 8601 datetime
  action: FrisActionTypeEnum,
  reason: z.string().optional(),
  actor_id: z.string().optional(),
  actor_name: z.string().optional(),
  policy_version: z.string(),
  ttl_minutes: z.number().int().positive().optional(),
  is_override: z.boolean().default(false),
  override_justification: z.string().optional(),
});

export type FrisActionV1 = z.infer<typeof FrisActionV1Schema>;

// ============================================================================
// Case Schema (fris.case.v1)
// ============================================================================

export const FrisCaseTypeEnum = z.enum([
  "PCA",
  "INVESTIGATION",
  "VALUATION_REVIEW",
  "FRAUD_INVESTIGATION",
]);

export const FrisCaseStatusEnum = z.enum(["OPEN", "IN_PROGRESS", "CLOSED", "ESCALATED"]);

export const FrisCaseOutcomeEnum = z.enum(["ADVERSE", "CLEAN", "SETTLED", "APPEALED"]);

export const FrisCaseV1Schema = z.object({
  case_id: z.string(),
  declaration_id: z.string().optional(),
  type: FrisCaseTypeEnum,
  title: z.string(),
  description: z.string().optional(),
  expected_recovery: z.number().optional(),
  actual_recovery: z.number().optional(),
  assigned_to: z.string().optional(),
  assigned_to_name: z.string().optional(),
  status: FrisCaseStatusEnum.default("OPEN"),
  outcome: FrisCaseOutcomeEnum.optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM"),
  opened_at: z.string(), // ISO 8601 datetime
  closed_at: z.string().optional(), // ISO 8601 datetime
  due_date: z.string().optional(), // ISO 8601 datetime
  evidence_id: z.string().optional(),
});

export type FrisCaseV1 = z.infer<typeof FrisCaseV1Schema>;

// ============================================================================
// Price Band Schema (price.band.v1)
// ============================================================================

export const PriceBandV1Schema = z.object({
  hs6: z.string().length(6),
  origin: z.string(),
  incoterm: IncotermEnum,
  p10: z.number(),
  p50: z.number(), // Median
  p90: z.number(),
  sample_count: z.number().int().positive(),
  valid_from: z.string(), // ISO 8601 datetime
  valid_to: z.string(), // ISO 8601 datetime
  quality_score: z.number().min(0).max(1).optional(),
});

export type PriceBandV1 = z.infer<typeof PriceBandV1Schema>;

// ============================================================================
// Audit Log Schema (audit.log.v1)
// ============================================================================

export const AuditLogV1Schema = z.object({
  event_id: z.string(),
  declaration_id: z.string().optional(),
  event_type: z.string(),
  actor: z.string().optional(),
  action: z.string(),
  payload: z.record(z.any()),
  payload_hash: z.string(),
  ts: z.string(), // ISO 8601 datetime
});

export type AuditLogV1 = z.infer<typeof AuditLogV1Schema>;

// ============================================================================
// KPI Metrics Schema (kpi.metrics.v1)
// ============================================================================

export const KpiMetricsV1Schema = z.object({
  period: z.enum(["TODAY", "MTD", "YTD", "CUSTOM"]),
  period_start: z.string(), // ISO 8601 datetime
  period_end: z.string(), // ISO 8601 datetime
  money_saved: z.number(),
  revenue_uplift: z.number(),
  total_declarations: z.number().int(),
  holds_issued: z.number().int(),
  stops_issued: z.number().int(),
  hit_rate: z.number().min(0).max(1),
  false_positive_rate: z.number().min(0).max(1),
  expected_recovery: z.number(),
  actual_recovery: z.number(),
});

export type KpiMetricsV1 = z.infer<typeof KpiMetricsV1Schema>;

// ============================================================================
// Policy Rule Schema (policy.rule.v1)
// ============================================================================

export const PolicyConditionSchema = z.object({
  field: z.string(),
  operator: z.enum(["gt", "lt", "gte", "lte", "eq", "neq", "in", "contains", "ilike"]),
  value: z.any(),
});

export const PolicyActionSchema = z.object({
  action: FrisActionTypeEnum,
  reason: z.string(),
  ttl_minutes: z.number().int().positive().optional(),
  escalate_to: z.string().optional(),
});

export const PolicyRuleSchema = z.object({
  rule_id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  conditions: z.array(PolicyConditionSchema),
  logic: z.enum(["AND", "OR"]).default("AND"),
  then: PolicyActionSchema,
  priority: z.number().int().default(100),
  enabled: z.boolean().default(true),
});

export const PolicyRuleSetV1Schema = z.object({
  version: z.string(),
  description: z.string().optional(),
  rules: z.array(PolicyRuleSchema),
  approved_by: z.string().optional(),
  approved_at: z.string().optional(), // ISO 8601 datetime
});

export type PolicyRule = z.infer<typeof PolicyRuleSchema>;
export type PolicyRuleSetV1 = z.infer<typeof PolicyRuleSetV1Schema>;
export type PolicyCondition = z.infer<typeof PolicyConditionSchema>;
export type PolicyAction = z.infer<typeof PolicyActionSchema>;

// ============================================================================
// Network Entity Schema (network.entity.v1)
// ============================================================================

export const NetworkEntityTypeEnum = z.enum([
  "PHONE",
  "EMAIL",
  "ADDRESS",
  "TIN",
  "AGENT",
  "BANK_ACCOUNT",
]);

export const NetworkEntityV1Schema = z.object({
  entity_type: NetworkEntityTypeEnum,
  entity_value: z.string(),
  risk_score: z.number().min(0).max(1).default(0),
  is_watchlisted: z.boolean().default(false),
  is_sanctioned: z.boolean().default(false),
  first_seen: z.string(), // ISO 8601 datetime
  last_seen: z.string(), // ISO 8601 datetime
});

export type NetworkEntityV1 = z.infer<typeof NetworkEntityV1Schema>;

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Validates and parses a declaration event
 */
export function parseDeclaration(data: unknown): DeclarationV1 {
  return DeclarationV1Schema.parse(data);
}

/**
 * Validates and parses a risk score event
 */
export function parseRiskScore(data: unknown): RiskScoreV1 {
  return RiskScoreV1Schema.parse(data);
}

/**
 * Validates and parses a payment reconciliation event
 */
export function parsePaymentRecon(data: unknown): PaymentReconV1 {
  return PaymentReconV1Schema.parse(data);
}

/**
 * Validates and parses a FRIS action event
 */
export function parseFrisAction(data: unknown): FrisActionV1 {
  return FrisActionV1Schema.parse(data);
}

/**
 * Validates and parses a case event
 */
export function parseFrisCase(data: unknown): FrisCaseV1 {
  return FrisCaseV1Schema.parse(data);
}

/**
 * Validates and parses a price band
 */
export function parsePriceBand(data: unknown): PriceBandV1 {
  return PriceBandV1Schema.parse(data);
}

/**
 * Validates and parses KPI metrics
 */
export function parseKpiMetrics(data: unknown): KpiMetricsV1 {
  return KpiMetricsV1Schema.parse(data);
}

/**
 * Validates and parses a policy rule set
 */
export function parsePolicyRuleSet(data: unknown): PolicyRuleSetV1 {
  return PolicyRuleSetV1Schema.parse(data);
}
