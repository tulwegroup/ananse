/**
 * FRIS Policy Engine
 * 
 * Evaluates risk scores against policy rules to determine actions (ALLOW, HOLD, STOP, ESCALATE).
 * Supports versioned rule sets with explainability and audit trails.
 */

import { PrismaClient } from "@prisma/client";
import type {
  PolicyRule,
  PolicyRuleSetV1,
  PolicyCondition,
  RiskScoreV1,
  DeclarationV1,
  NiiFindingV1,
  PaymentReconV1,
} from "@/lib/fris/schemas";
import { FrisActionTypeEnum } from "@/lib/fris/schemas";
import { generatePayloadHash } from "@/lib/fris/utils";

const prisma = new PrismaClient();

export interface PolicyContext {
  declaration: DeclarationV1;
  riskScore: RiskScoreV1;
  niiFinding?: NiiFindingV1;
  paymentRecon?: PaymentReconV1;
  priceGapPct?: number;
  hsConflictConfidence?: number;
  graphLinks?: string[];
}

export interface PolicyEvaluationResult {
  action: "ALLOW" | "HOLD" | "STOP" | "ESCALATE";
  reason: string;
  ttlMinutes?: number;
  escalateTo?: string;
  matchedRules: string[];
  policyVersion: string;
}

/**
 * Policy Engine
 */
export class PolicyEngine {
  private activeRuleSet: PolicyRuleSetV1 | null = null;

  /**
   * Load active policy rule set from database
   */
  async loadActiveRuleSet(): Promise<PolicyRuleSetV1 | null> {
    const policyRule = await prisma.policyRule.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
    });

    if (!policyRule) {
      return null;
    }

    this.activeRuleSet = {
      version: policyRule.version,
      description: policyRule.description || undefined,
      rules: policyRule.rules as PolicyRule[],
      approved_by: policyRule.approvedBy || undefined,
      approved_at: policyRule.approvedAt?.toISOString(),
    };

    return this.activeRuleSet;
  }

  /**
   * Save a new policy rule set
   */
  async saveRuleSet(
    ruleSet: PolicyRuleSetV1,
    approvedBy?: string
  ): Promise<void> {
    const rulesHash = generatePayloadHash(ruleSet.rules);

    // Deactivate existing active rule sets
    await prisma.policyRule.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    });

    // Create new rule set
    await prisma.policyRule.create({
      data: {
        version: ruleSet.version,
        description: ruleSet.description,
        rules: ruleSet.rules as any,
        rulesHash,
        isActive: true,
        approvedBy: approvedBy || ruleSet.approved_by,
        approvedAt: approvedBy ? new Date() : undefined,
      },
    });

    this.activeRuleSet = ruleSet;
  }

  /**
   * Evaluate policy rules against context
   */
  async evaluate(context: PolicyContext): Promise<PolicyEvaluationResult> {
    // Load active rule set if not already loaded
    if (!this.activeRuleSet) {
      await this.loadActiveRuleSet();
    }

    if (!this.activeRuleSet) {
      // No active policy - default to ALLOW
      return {
        action: "ALLOW",
        reason: "No active policy rule set",
        matchedRules: [],
        policyVersion: "default",
      };
    }

    // Sort rules by priority (lower number = higher priority)
    const sortedRules = [...this.activeRuleSet.rules]
      .filter((rule) => rule.enabled)
      .sort((a, b) => a.priority - b.priority);

    // Evaluate each rule
    for (const rule of sortedRules) {
      if (this.evaluateRule(rule, context)) {
        return {
          action: rule.then.action,
          reason: rule.then.reason,
          ttlMinutes: rule.then.ttl_minutes,
          escalateTo: rule.then.escalate_to,
          matchedRules: [rule.rule_id],
          policyVersion: this.activeRuleSet.version,
        };
      }
    }

    // No rules matched - default to ALLOW
    return {
      action: "ALLOW",
      reason: "No policy rules matched",
      matchedRules: [],
      policyVersion: this.activeRuleSet.version,
    };
  }

  /**
   * Evaluate a single rule
   */
  private evaluateRule(rule: PolicyRule, context: PolicyContext): boolean {
    const { conditions, logic } = rule;

    if (logic === "AND") {
      return conditions.every((condition) => this.evaluateCondition(condition, context));
    } else {
      return conditions.some((condition) => this.evaluateCondition(condition, context));
    }
  }

  /**
   * Evaluate a single condition
   */
  private evaluateCondition(condition: PolicyCondition, context: PolicyContext): boolean {
    const { field, operator, value } = condition;

    // Extract field value from context
    const fieldValue = this.getFieldValue(field, context);

    if (fieldValue === undefined || fieldValue === null) {
      return false;
    }

    // Evaluate operator
    switch (operator) {
      case "gt":
        return Number(fieldValue) > Number(value);
      case "lt":
        return Number(fieldValue) < Number(value);
      case "gte":
        return Number(fieldValue) >= Number(value);
      case "lte":
        return Number(fieldValue) <= Number(value);
      case "eq":
        return fieldValue === value;
      case "neq":
        return fieldValue !== value;
      case "in":
        return Array.isArray(value) && value.includes(fieldValue);
      case "contains":
        return String(fieldValue).includes(String(value));
      case "ilike":
        return String(fieldValue).toLowerCase().includes(String(value).toLowerCase());
      default:
        return false;
    }
  }

  /**
   * Extract field value from context using dot notation
   */
  private getFieldValue(field: string, context: PolicyContext): any {
    const parts = field.split(".");
    let value: any = context;

    for (const part of parts) {
      if (value && typeof value === "object" && part in value) {
        value = value[part];
      } else {
        return undefined;
      }
    }

    return value;
  }

  /**
   * Get default policy rule set (for initialization)
   */
  static getDefaultRuleSet(): PolicyRuleSetV1 {
    return {
      version: "2025-11-02-01",
      description: "FRIS Default Policy Rules",
      rules: [
        // Rule 1: Severe undervaluation
        {
          rule_id: "R001",
          name: "Severe Undervaluation",
          description: "Hold declarations with severe undervaluation risk",
          conditions: [
            { field: "riskScore.scores.undervaluation", operator: "gt", value: 0.85 },
            { field: "priceGapPct", operator: "lt", value: -0.30 },
          ],
          logic: "AND",
          then: {
            action: "HOLD",
            reason: "Severe undervaluation detected",
            ttl_minutes: 2880, // 48 hours
          },
          priority: 10,
          enabled: true,
        },
        // Rule 2: Document forgery
        {
          rule_id: "R002",
          name: "Document Forgery",
          description: "Stop declarations with high-confidence document forgery",
          conditions: [
            { field: "riskScore.scores.doc_forgery", operator: "gt", value: 0.80 },
          ],
          logic: "AND",
          then: {
            action: "STOP",
            reason: "Document forgery high-confidence",
            ttl_minutes: 10080, // 7 days
          },
          priority: 5,
          enabled: true,
        },
        // Rule 3: Network risk + high-risk HS codes
        {
          rule_id: "R003",
          name: "Network Risk - High-Risk Goods",
          description: "Escalate high network risk for vehicles and petroleum",
          conditions: [
            { field: "riskScore.scores.network_risk", operator: "gt", value: 0.75 },
            { field: "declaration.items.0.declared_hs", operator: "in", value: ["8703", "2710"] },
          ],
          logic: "AND",
          then: {
            action: "ESCALATE",
            reason: "High network risk with high-value goods",
            escalate_to: "Enforcement",
          },
          priority: 15,
          enabled: true,
        },
        // Rule 4: NII anomaly
        {
          rule_id: "R004",
          name: "NII Anomaly",
          description: "Hold declarations with high NII anomaly scores",
          conditions: [
            { field: "niiFinding.anomaly_score", operator: "gt", value: 0.90 },
          ],
          logic: "AND",
          then: {
            action: "HOLD",
            reason: "NII anomaly detected",
            ttl_minutes: 1440, // 24 hours
          },
          priority: 20,
          enabled: true,
        },
        // Rule 5: Payment short
        {
          rule_id: "R005",
          name: "Payment Shortfall",
          description: "Hold declarations with payment shortfalls",
          conditions: [
            { field: "paymentRecon.status", operator: "eq", value: "SHORT" },
            { field: "paymentRecon.delta", operator: "lt", value: -1000 },
          ],
          logic: "AND",
          then: {
            action: "HOLD",
            reason: "Payment shortfall detected",
            ttl_minutes: 720, // 12 hours
          },
          priority: 25,
          enabled: true,
        },
        // Rule 6: Low risk - allow
        {
          rule_id: "R006",
          name: "Low Risk - Allow",
          description: "Allow low-risk declarations with matched payments",
          conditions: [
            { field: "riskScore.scores.overall", operator: "lt", value: 0.25 },
            { field: "paymentRecon.status", operator: "eq", value: "MATCH" },
          ],
          logic: "AND",
          then: {
            action: "ALLOW",
            reason: "Low risk with payment match",
          },
          priority: 100,
          enabled: true,
        },
        // Rule 7: Misclassification
        {
          rule_id: "R007",
          name: "HS Misclassification",
          description: "Hold declarations with high misclassification risk",
          conditions: [
            { field: "riskScore.scores.misclassification", operator: "gt", value: 0.80 },
            { field: "hsConflictConfidence", operator: "gt", value: 0.85 },
          ],
          logic: "AND",
          then: {
            action: "HOLD",
            reason: "HS code misclassification suspected",
            ttl_minutes: 2880, // 48 hours
          },
          priority: 12,
          enabled: true,
        },
        // Rule 8: Origin fraud
        {
          rule_id: "R008",
          name: "Origin Fraud",
          description: "Hold declarations with origin fraud indicators",
          conditions: [
            { field: "riskScore.scores.origin_fraud", operator: "gt", value: 0.75 },
          ],
          logic: "AND",
          then: {
            action: "HOLD",
            reason: "Origin fraud suspected",
            ttl_minutes: 2880, // 48 hours
          },
          priority: 18,
          enabled: true,
        },
      ],
      approved_by: "System",
      approved_at: new Date().toISOString(),
    };
  }

  /**
   * Initialize default policy if none exists
   */
  async initializeDefaultPolicy(): Promise<void> {
    const existingPolicy = await prisma.policyRule.findFirst({
      where: { isActive: true },
    });

    if (!existingPolicy) {
      const defaultRuleSet = PolicyEngine.getDefaultRuleSet();
      await this.saveRuleSet(defaultRuleSet, "System");
      console.log("✅ Default policy rule set initialized");
    }
  }
}

// Singleton instance
export const policyEngine = new PolicyEngine();
