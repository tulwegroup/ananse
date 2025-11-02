/**
 * FRIS (Fraud & Revenue Intelligence System) - Utility Functions
 * 
 * Common utility functions for FRIS operations.
 */

import crypto from "crypto";
import { DEFAULT_DUTY_RATES, TAX_RATES, REASON_CODE_TEMPLATES } from "./constants";
import type { DeclarationItem, Scores } from "./schemas";

// ============================================================================
// Hash & Cryptography
// ============================================================================

/**
 * Generate SHA-256 hash of payload for audit trail
 */
export function generatePayloadHash(payload: any): string {
  const jsonString = JSON.stringify(payload, Object.keys(payload).sort());
  return crypto.createHash("sha256").update(jsonString).digest("hex");
}

/**
 * Generate unique event ID
 */
export function generateEventId(): string {
  return `evt_${Date.now()}_${crypto.randomBytes(8).toString("hex")}`;
}

/**
 * Generate unique case ID
 */
export function generateCaseId(): string {
  return `CASE-${new Date().getFullYear()}-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
}

// ============================================================================
// Financial Calculations
// ============================================================================

/**
 * Calculate duty for an item based on HS code
 */
export function calculateDuty(
  assessableValue: number,
  hsCode: string
): number {
  const hs4 = hsCode.substring(0, 4);
  const dutyRate = DEFAULT_DUTY_RATES[hs4 as keyof typeof DEFAULT_DUTY_RATES] || DEFAULT_DUTY_RATES.DEFAULT;
  return assessableValue * dutyRate;
}

/**
 * Calculate VAT
 */
export function calculateVAT(dutyPaidValue: number): number {
  return dutyPaidValue * TAX_RATES.VAT;
}

/**
 * Calculate total levies
 */
export function calculateLevies(assessableValue: number): number {
  const ecowasLevy = assessableValue * TAX_RATES.ECOWAS_LEVY;
  const etls = assessableValue * TAX_RATES.ETLS;
  return ecowasLevy + etls;
}

/**
 * Calculate total assessed amount for declaration items
 */
export function calculateTotalAssessed(items: DeclarationItem[]): {
  totalDuty: number;
  totalVat: number;
  totalLevies: number;
  totalAssessed: number;
} {
  let totalDuty = 0;
  let totalVat = 0;
  let totalLevies = 0;

  for (const item of items) {
    const duty = calculateDuty(item.invoice_value_usd, item.declared_hs);
    const dutyPaidValue = item.invoice_value_usd + duty;
    const vat = calculateVAT(dutyPaidValue);
    const levies = calculateLevies(item.invoice_value_usd);

    totalDuty += duty;
    totalVat += vat;
    totalLevies += levies;
  }

  const totalAssessed = totalDuty + totalVat + totalLevies;

  return {
    totalDuty,
    totalVat,
    totalLevies,
    totalAssessed,
  };
}

/**
 * Calculate money saved from a declaration adjustment
 */
export function calculateMoneySaved(
  declaredValue: number,
  correctedValue: number,
  hsCode: string
): number {
  if (correctedValue <= declaredValue) {
    return 0; // No undervaluation
  }

  const declaredDuty = calculateDuty(declaredValue, hsCode);
  const correctedDuty = calculateDuty(correctedValue, hsCode);

  const declaredVat = calculateVAT(declaredValue + declaredDuty);
  const correctedVat = calculateVAT(correctedValue + correctedDuty);

  const declaredLevies = calculateLevies(declaredValue);
  const correctedLevies = calculateLevies(correctedValue);

  const declaredTotal = declaredDuty + declaredVat + declaredLevies;
  const correctedTotal = correctedDuty + correctedVat + correctedLevies;

  return Math.max(0, correctedTotal - declaredTotal);
}

// ============================================================================
// Risk Scoring
// ============================================================================

/**
 * Calculate overall risk score from module scores
 */
export function calculateOverallRiskScore(scores: Omit<Scores, "overall">): number {
  const weights = {
    undervaluation: 0.25,
    misclassification: 0.15,
    origin_fraud: 0.15,
    doc_forgery: 0.20,
    network_risk: 0.15,
    payment_leakage: 0.10,
  };

  return (
    scores.undervaluation * weights.undervaluation +
    scores.misclassification * weights.misclassification +
    scores.origin_fraud * weights.origin_fraud +
    scores.doc_forgery * weights.doc_forgery +
    scores.network_risk * weights.network_risk +
    scores.payment_leakage * weights.payment_leakage
  );
}

/**
 * Determine risk level from score
 */
export function getRiskLevel(score: number): "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" {
  if (score >= 0.90) return "CRITICAL";
  if (score >= 0.75) return "HIGH";
  if (score >= 0.50) return "MEDIUM";
  return "LOW";
}

/**
 * Generate reason codes from scores
 */
export function generateReasonCodes(
  scores: Scores,
  priceGapPct?: number,
  hsConflictConfidence?: number,
  graphLinks?: string[]
): string[] {
  const reasons: string[] = [];

  // Price outlier
  if (priceGapPct !== undefined && priceGapPct < -0.15) {
    reasons.push(REASON_CODE_TEMPLATES.PRICE_OUTLIER(priceGapPct * 100));
  }

  // HS conflict
  if (hsConflictConfidence !== undefined && hsConflictConfidence > 0.7) {
    reasons.push(REASON_CODE_TEMPLATES.HS_CONFLICT(hsConflictConfidence));
  }

  // Graph links
  if (graphLinks && graphLinks.length > 0) {
    for (const link of graphLinks) {
      reasons.push(REASON_CODE_TEMPLATES.GRAPH_LINK(link));
    }
  }

  // High module scores
  if (scores.undervaluation > 0.75) {
    reasons.push("High_Undervaluation_Risk");
  }
  if (scores.misclassification > 0.75) {
    reasons.push("High_Misclassification_Risk");
  }
  if (scores.doc_forgery > 0.75) {
    reasons.push("High_Document_Forgery_Risk");
  }
  if (scores.network_risk > 0.75) {
    reasons.push("High_Network_Risk");
  }
  if (scores.payment_leakage > 0.75) {
    reasons.push("High_Payment_Leakage_Risk");
  }

  return reasons;
}

// ============================================================================
// Price Band Analysis
// ============================================================================

/**
 * Calculate price gap percentage vs. reference band
 */
export function calculatePriceGap(
  declaredPrice: number,
  referenceP50: number
): number {
  if (referenceP50 === 0) return 0;
  return (declaredPrice - referenceP50) / referenceP50;
}

/**
 * Check if price is an outlier
 */
export function isPriceOutlier(
  declaredPrice: number,
  p10: number,
  p90: number
): { isOutlier: boolean; type: "UNDER" | "OVER" | null; severity: "MODERATE" | "SEVERE" | null } {
  const underThresholdSevere = p10 * 0.70; // 30% below P10
  const underThresholdModerate = p10 * 0.85; // 15% below P10
  const overThreshold = p90 * 1.50; // 50% above P90

  if (declaredPrice < underThresholdSevere) {
    return { isOutlier: true, type: "UNDER", severity: "SEVERE" };
  }
  if (declaredPrice < underThresholdModerate) {
    return { isOutlier: true, type: "UNDER", severity: "MODERATE" };
  }
  if (declaredPrice > overThreshold) {
    return { isOutlier: true, type: "OVER", severity: "SEVERE" };
  }

  return { isOutlier: false, type: null, severity: null };
}

// ============================================================================
// Date & Time Utilities
// ============================================================================

/**
 * Get ISO 8601 timestamp
 */
export function getISOTimestamp(): string {
  return new Date().toISOString();
}

/**
 * Add minutes to a date
 */
export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60000);
}

/**
 * Check if SLA is breached
 */
export function isSLABreached(createdAt: Date, ttlMinutes: number): boolean {
  const expiryTime = addMinutes(createdAt, ttlMinutes);
  return new Date() > expiryTime;
}

/**
 * Calculate remaining SLA time in minutes
 */
export function getRemainingMinutes(createdAt: Date, ttlMinutes: number): number {
  const expiryTime = addMinutes(createdAt, ttlMinutes);
  const remaining = (expiryTime.getTime() - Date.now()) / 60000;
  return Math.max(0, Math.floor(remaining));
}

// ============================================================================
// Formatting Utilities
// ============================================================================

/**
 * Format currency (NGN)
 */
export function formatCurrency(amount: number, currency: string = "NGN"): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

/**
 * Format percentage
 */
export function formatPercentage(value: number, decimals: number = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

/**
 * Format large numbers with abbreviations
 */
export function formatLargeNumber(num: number): string {
  if (num >= 1_000_000_000) {
    return `${(num / 1_000_000_000).toFixed(2)}B`;
  }
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(2)}M`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(2)}K`;
  }
  return num.toFixed(2);
}

/**
 * Format HS code with dots (e.g., 8703.23.10)
 */
export function formatHSCode(hsCode: string): string {
  if (hsCode.length >= 6) {
    return `${hsCode.substring(0, 4)}.${hsCode.substring(4, 6)}${
      hsCode.length > 6 ? `.${hsCode.substring(6)}` : ""
    }`;
  }
  return hsCode;
}

// ============================================================================
// Validation Utilities
// ============================================================================

/**
 * Validate HS code format
 */
export function isValidHSCode(hsCode: string): boolean {
  return /^\d{4,10}$/.test(hsCode);
}

/**
 * Validate TIN format (Nigeria)
 */
export function isValidTIN(tin: string): boolean {
  return /^\d{8}-\d{4}$/.test(tin);
}

/**
 * Validate email
 */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Validate phone number (Nigeria)
 */
export function isValidPhone(phone: string): boolean {
  return /^(\+234|0)[789]\d{9}$/.test(phone);
}

// ============================================================================
// Array & Object Utilities
// ============================================================================

/**
 * Calculate percentile from sorted array
 */
export function calculatePercentile(sortedArray: number[], percentile: number): number {
  if (sortedArray.length === 0) return 0;
  const index = Math.ceil(sortedArray.length * percentile) - 1;
  return sortedArray[Math.max(0, index)];
}

/**
 * Calculate median
 */
export function calculateMedian(numbers: number[]): number {
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

/**
 * Deep clone object
 */
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Remove null/undefined values from object
 */
export function removeNullish<T extends Record<string, any>>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([_, v]) => v != null)
  ) as Partial<T>;
}

// ============================================================================
// Export all utilities
// ============================================================================

export const FrisUtils = {
  // Hash & Crypto
  generatePayloadHash,
  generateEventId,
  generateCaseId,

  // Financial
  calculateDuty,
  calculateVAT,
  calculateLevies,
  calculateTotalAssessed,
  calculateMoneySaved,

  // Risk Scoring
  calculateOverallRiskScore,
  getRiskLevel,
  generateReasonCodes,

  // Price Bands
  calculatePriceGap,
  isPriceOutlier,

  // Date & Time
  getISOTimestamp,
  addMinutes,
  isSLABreached,
  getRemainingMinutes,

  // Formatting
  formatCurrency,
  formatPercentage,
  formatLargeNumber,
  formatHSCode,

  // Validation
  isValidHSCode,
  isValidTIN,
  isValidEmail,
  isValidPhone,

  // Array & Object
  calculatePercentile,
  calculateMedian,
  deepClone,
  removeNullish,
};
