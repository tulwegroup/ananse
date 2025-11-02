/**
 * FRIS (Fraud & Revenue Intelligence System) - Constants
 * 
 * System-wide constants, thresholds, and configuration values.
 */

// ============================================================================
// Risk Thresholds
// ============================================================================

export const RISK_THRESHOLDS = {
  // Overall risk score thresholds
  LOW: 0.25,
  MEDIUM: 0.50,
  HIGH: 0.75,
  CRITICAL: 0.90,

  // Module-specific thresholds
  UNDERVALUATION: {
    LOW: 0.30,
    MEDIUM: 0.60,
    HIGH: 0.85,
  },
  MISCLASSIFICATION: {
    LOW: 0.40,
    MEDIUM: 0.70,
    HIGH: 0.90,
  },
  DOC_FORGERY: {
    LOW: 0.35,
    MEDIUM: 0.65,
    HIGH: 0.80,
  },
  NETWORK_RISK: {
    LOW: 0.40,
    MEDIUM: 0.65,
    HIGH: 0.75,
  },
  NII_ANOMALY: {
    LOW: 0.50,
    MEDIUM: 0.75,
    HIGH: 0.90,
  },
} as const;

// ============================================================================
// Price Band Configuration
// ============================================================================

export const PRICE_BAND_CONFIG = {
  // Outlier detection thresholds
  SEVERE_UNDERVALUATION_PCT: -0.30, // -30% below P10
  MODERATE_UNDERVALUATION_PCT: -0.15, // -15% below P10
  SEVERE_OVERVALUATION_PCT: 0.50, // +50% above P90

  // Band calculation parameters
  LOOKBACK_MONTHS: 18,
  MIN_SAMPLE_SIZE: 10,
  QUALITY_THRESHOLD: 0.7,

  // Percentiles
  PERCENTILES: {
    P10: 0.10,
    P25: 0.25,
    P50: 0.50,
    P75: 0.75,
    P90: 0.90,
  },
} as const;

// ============================================================================
// SLA Configuration (in minutes)
// ============================================================================

export const SLA_CONFIG = {
  // Hold/Stop TTL
  HOLD_DEFAULT_TTL: 2880, // 48 hours
  HOLD_EXTENDED_TTL: 4320, // 72 hours
  STOP_DEFAULT_TTL: 10080, // 7 days

  // Case management
  PCA_CASE_DUE_DAYS: 30,
  INVESTIGATION_CASE_DUE_DAYS: 60,
  VALUATION_REVIEW_DUE_DAYS: 14,

  // Alert response times
  CRITICAL_ALERT_RESPONSE_MINUTES: 30,
  HIGH_ALERT_RESPONSE_MINUTES: 120,
  MEDIUM_ALERT_RESPONSE_MINUTES: 480,
} as const;

// ============================================================================
// Duty Rates (placeholder - should be loaded from tariff database)
// ============================================================================

export const DEFAULT_DUTY_RATES = {
  // HS Chapter 87 - Vehicles
  "8703": 0.35, // Motor cars
  "8704": 0.35, // Motor vehicles for transport of goods

  // HS Chapter 84 - Machinery
  "8471": 0.05, // Computers
  "8473": 0.05, // Parts for computers

  // HS Chapter 85 - Electrical machinery
  "8517": 0.05, // Telephones
  "8528": 0.20, // Monitors and TVs

  // HS Chapter 27 - Mineral fuels
  "2710": 0.10, // Petroleum oils

  // Default rate
  DEFAULT: 0.20,
} as const;

// ============================================================================
// VAT & Levies
// ============================================================================

export const TAX_RATES = {
  VAT: 0.075, // 7.5%
  ECOWAS_LEVY: 0.005, // 0.5%
  ETLS: 0.01, // 1% ETLS levy
} as const;

// ============================================================================
// High-Risk Categories
// ============================================================================

export const HIGH_RISK_HS_CODES = [
  "8703", // Vehicles
  "2710", // Petroleum products
  "8517", // Telephones
  "8471", // Computers
  "6203", // Men's suits
  "6204", // Women's suits
  "0901", // Coffee
  "1701", // Sugar
  "2402", // Cigars and cigarettes
] as const;

export const HIGH_RISK_ORIGINS = [
  "CN", // China
  "HK", // Hong Kong
  "AE", // UAE
  "TR", // Turkey
  "IN", // India
] as const;

export const HIGH_RISK_PORTS = [
  "PTML", // Tin Can Island
  "APMT", // Apapa
  "ONNE", // Onne Port
] as const;

// ============================================================================
// Reason Code Templates
// ============================================================================

export const REASON_CODE_TEMPLATES = {
  PRICE_OUTLIER: (pct: number) =>
    `Price_Outlier_${pct.toFixed(0)}%_vs_band`,
  HS_CONFLICT: (confidence: number) =>
    `HS_Conflict_${(confidence * 100).toFixed(0)}%`,
  GRAPH_LINK: (entity: string) =>
    `Graph_Link_To_${entity}`,
  DOC_TAMPER: (docType: string) =>
    `Doc_Tamper_Detected_${docType}`,
  ROUTE_ANOMALY: (route: string) =>
    `Route_Anomaly_${route}`,
  PAYMENT_SHORT: (pct: number) =>
    `Payment_Short_${pct.toFixed(0)}%`,
  NII_MISMATCH: (declared: string, detected: string) =>
    `NII_Mismatch_Declared_${declared}_Detected_${detected}`,
  SANCTIONS_HIT: (entity: string) =>
    `Sanctions_Hit_${entity}`,
  WATCHLIST_MATCH: (entity: string) =>
    `Watchlist_Match_${entity}`,
} as const;

// ============================================================================
// Money Saved Calculation
// ============================================================================

export const MONEY_SAVED_CONFIG = {
  // Attribution weights
  ATTRIBUTION_WEIGHTS: {
    HOLD_WITH_ADJUSTMENT: 1.0, // Full credit
    STOP_WITH_SEIZURE: 1.0, // Full credit
    HOLD_CLEAN_RELEASE: 0.0, // No credit (false positive)
    PCA_RECOVERY: 0.8, // 80% credit (some uncertainty)
  },

  // Counterfactual baseline adjustment
  BASELINE_ADJUSTMENT_FACTOR: 0.95, // Assume 5% would have been caught anyway
} as const;

// ============================================================================
// Network Analysis
// ============================================================================

export const NETWORK_CONFIG = {
  // Minimum occurrences to establish relationship
  MIN_RELATIONSHIP_STRENGTH: 2,

  // Risk propagation weights
  RISK_PROPAGATION: {
    DIRECT_LINK: 0.8,
    SECOND_DEGREE: 0.4,
    THIRD_DEGREE: 0.2,
  },

  // Fraud ring detection
  MIN_RING_SIZE: 3,
  MIN_RING_DENSITY: 0.6,
} as const;

// ============================================================================
// API Configuration
// ============================================================================

export const API_CONFIG = {
  // Rate limiting
  RATE_LIMIT_WINDOW_MS: 60000, // 1 minute
  RATE_LIMIT_MAX_REQUESTS: 100,

  // Timeouts
  DEFAULT_TIMEOUT_MS: 5000,
  ML_SCORING_TIMEOUT_MS: 10000,
  EXTERNAL_API_TIMEOUT_MS: 15000,

  // Pagination
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
} as const;

// ============================================================================
// Event Topics (for Socket.IO / Kafka simulation)
// ============================================================================

export const EVENT_TOPICS = {
  // UCMS events
  UCMS_DECLARATIONS: "ucms.declarations.v1",
  UCMS_PAAR: "ucms.paar.v1",
  UCMS_PAYMENTS: "ucms.payments.v1",
  UCMS_RELEASE: "ucms.release.v1",

  // FRIS events
  FRIS_RISK_SCORES: "fris.risk_scores.v1",
  FRIS_DECISIONS: "fris.decisions.v1",
  FRIS_ACTIONS: "fris.actions.v1",
  FRIS_CASES: "fris.cases.v1",
  FRIS_RECON: "fris.recon.v1",
  FRIS_PRICE_BANDS: "fris.price_bands.v1",
  FRIS_ALERTS: "fris.alerts.v1",

  // NII events
  NII_IMAGES_META: "nii.images.meta.v1",
  NII_FINDINGS: "nii.findings.v1",
} as const;

// ============================================================================
// System Roles & Permissions
// ============================================================================

export const SYSTEM_ROLES = {
  ADMIN: "ADMIN",
  VALUATION_OFFICER: "VALUATION_OFFICER",
  PCA_OFFICER: "PCA_OFFICER",
  ENFORCEMENT_OFFICER: "ENFORCEMENT_OFFICER",
  RELEASE_AUTHORITY: "RELEASE_AUTHORITY",
  ANALYST: "ANALYST",
  VIEWER: "VIEWER",
} as const;

export const PERMISSIONS = {
  // Declaration permissions
  VIEW_DECLARATIONS: "view:declarations",
  EDIT_DECLARATIONS: "edit:declarations",

  // Risk & Scoring
  VIEW_RISK_SCORES: "view:risk_scores",
  OVERRIDE_RISK_SCORES: "override:risk_scores",

  // Actions
  ISSUE_HOLD: "action:hold",
  ISSUE_STOP: "action:stop",
  RELEASE_HOLD: "action:release_hold",
  OVERRIDE_DECISION: "action:override",

  // Cases
  VIEW_CASES: "view:cases",
  CREATE_CASES: "create:cases",
  ASSIGN_CASES: "assign:cases",
  CLOSE_CASES: "close:cases",

  // KPIs & Analytics
  VIEW_KPI: "view:kpi",
  VIEW_ANALYTICS: "view:analytics",
  EXPORT_DATA: "export:data",

  // System
  MANAGE_POLICIES: "manage:policies",
  MANAGE_USERS: "manage:users",
  VIEW_AUDIT_LOGS: "view:audit_logs",
} as const;

export const ROLE_PERMISSIONS = {
  [SYSTEM_ROLES.ADMIN]: Object.values(PERMISSIONS),
  [SYSTEM_ROLES.VALUATION_OFFICER]: [
    PERMISSIONS.VIEW_DECLARATIONS,
    PERMISSIONS.EDIT_DECLARATIONS,
    PERMISSIONS.VIEW_RISK_SCORES,
    PERMISSIONS.ISSUE_HOLD,
    PERMISSIONS.RELEASE_HOLD,
    PERMISSIONS.VIEW_CASES,
    PERMISSIONS.CREATE_CASES,
  ],
  [SYSTEM_ROLES.PCA_OFFICER]: [
    PERMISSIONS.VIEW_DECLARATIONS,
    PERMISSIONS.VIEW_RISK_SCORES,
    PERMISSIONS.VIEW_CASES,
    PERMISSIONS.CREATE_CASES,
    PERMISSIONS.ASSIGN_CASES,
    PERMISSIONS.CLOSE_CASES,
  ],
  [SYSTEM_ROLES.ENFORCEMENT_OFFICER]: [
    PERMISSIONS.VIEW_DECLARATIONS,
    PERMISSIONS.VIEW_RISK_SCORES,
    PERMISSIONS.ISSUE_STOP,
    PERMISSIONS.VIEW_CASES,
    PERMISSIONS.CREATE_CASES,
  ],
  [SYSTEM_ROLES.RELEASE_AUTHORITY]: [
    PERMISSIONS.VIEW_DECLARATIONS,
    PERMISSIONS.VIEW_RISK_SCORES,
    PERMISSIONS.RELEASE_HOLD,
    PERMISSIONS.OVERRIDE_DECISION,
  ],
  [SYSTEM_ROLES.ANALYST]: [
    PERMISSIONS.VIEW_DECLARATIONS,
    PERMISSIONS.VIEW_RISK_SCORES,
    PERMISSIONS.VIEW_CASES,
    PERMISSIONS.VIEW_KPI,
    PERMISSIONS.VIEW_ANALYTICS,
    PERMISSIONS.EXPORT_DATA,
  ],
  [SYSTEM_ROLES.VIEWER]: [
    PERMISSIONS.VIEW_DECLARATIONS,
    PERMISSIONS.VIEW_RISK_SCORES,
    PERMISSIONS.VIEW_KPI,
  ],
} as const;

// ============================================================================
// Dashboard Refresh Intervals (in milliseconds)
// ============================================================================

export const REFRESH_INTERVALS = {
  REAL_TIME: 5000, // 5 seconds
  FAST: 15000, // 15 seconds
  NORMAL: 30000, // 30 seconds
  SLOW: 60000, // 1 minute
} as const;

// ============================================================================
// Export all constants
// ============================================================================

export const FRIS_CONSTANTS = {
  RISK_THRESHOLDS,
  PRICE_BAND_CONFIG,
  SLA_CONFIG,
  DEFAULT_DUTY_RATES,
  TAX_RATES,
  HIGH_RISK_HS_CODES,
  HIGH_RISK_ORIGINS,
  HIGH_RISK_PORTS,
  REASON_CODE_TEMPLATES,
  MONEY_SAVED_CONFIG,
  NETWORK_CONFIG,
  API_CONFIG,
  EVENT_TOPICS,
  SYSTEM_ROLES,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  REFRESH_INTERVALS,
} as const;
