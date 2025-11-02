import { db } from '@/lib/db';
import { Server } from 'socket.io';

export interface DecisionRule {
  id: string;
  name: string;
  description: string;
  condition: string;
  action: 'RELEASE' | 'INSPECT' | 'BLOCK' | 'FROZEN' | 'ESCALATE' | 'REVIEW';
  priority: number;
  isActive: boolean;
  requiresApproval: boolean;
  approvalLevel: 'OPERATOR' | 'SUPERVISOR' | 'MANAGER' | 'DIRECTOR';
  timeout: number; // in milliseconds
}

export interface DecisionContext {
  shipmentId: string;
  riskAssessment: any;
  fraudIndicators: any[];
  evidenceBundle: any;
  userContext: any;
  systemContext: any;
  timestamp: Date;
}

export interface Decision {
  id: string;
  shipmentId: string;
  type: 'AUTOMATIC' | 'MANUAL' | 'OVERRIDE' | 'ESCALATION';
  verdict: 'RELEASE' | 'INSPECT' | 'BLOCK' | 'FROZEN';
  reason: string;
  justification: string;
  confidence: number;
  rulesApplied: string[];
  evidence: any;
  createdBy: string;
  createdAt: Date;
  approvedBy?: string;
  approvedAt?: Date;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
  metadata: any;
}

export interface ICUMSIntegration {
  endpoint: string;
  apiKey: string;
  timeout: number;
  retryAttempts: number;
  isActive: boolean;
  lastSync: Date;
  syncStatus: 'SYNCED' | 'PENDING' | 'FAILED';
}

export class DecisionEnforcementService {
  private io: Server;
  private decisionRules: Map<string, DecisionRule> = new Map();
  private icumsIntegration: ICUMSIntegration;
  private pendingDecisions: Map<string, Decision> = new Map();

  constructor(io: Server, icumsConfig: ICUMSIntegration) {
    this.io = io;
    this.icumsIntegration = icumsConfig;
    this.initializeDecisionRules();
    this.startDecisionProcessor();
  }

  private initializeDecisionRules(): void {
    // Initialize decision rules
    const rules: DecisionRule[] = [
      {
        id: 'auto-release-low-risk',
        name: 'Auto-Release Low Risk',
        description: 'Automatically release shipments with low risk scores',
        condition: 'riskScore < 30 && noFraudIndicators && isAEO',
        action: 'RELEASE',
        priority: 1,
        isActive: true,
        requiresApproval: false,
        approvalLevel: 'OPERATOR',
        timeout: 0,
      },
      {
        id: 'auto-inspect-medium-risk',
        name: 'Auto-Inspect Medium Risk',
        description: 'Automatically flag medium risk shipments for inspection',
        condition: 'riskScore >= 30 && riskScore < 70',
        action: 'INSPECT',
        priority: 2,
        isActive: true,
        requiresApproval: false,
        approvalLevel: 'OPERATOR',
        timeout: 0,
      },
      {
        id: 'auto-block-high-risk',
        name: 'Auto-Block High Risk',
        description: 'Automatically block high risk shipments',
        condition: 'riskScore >= 70 && riskScore < 90',
        action: 'BLOCK',
        priority: 3,
        isActive: true,
        requiresApproval: true,
        approvalLevel: 'SUPERVISOR',
        timeout: 300000, // 5 minutes
      },
      {
        id: 'auto-freeze-critical-risk',
        name: 'Auto-Freeze Critical Risk',
        description: 'Automatically freeze critical risk shipments',
        condition: 'riskScore >= 90 || hasSanctions',
        action: 'FROZEN',
        priority: 4,
        isActive: true,
        requiresApproval: true,
        approvalLevel: 'MANAGER',
        timeout: 600000, // 10 minutes
      },
      {
        id: 'escalate-complex-cases',
        name: 'Escalate Complex Cases',
        description: 'Escalate complex cases requiring human judgment',
        condition: 'hasComplexFraudPatterns || multipleHighRiskFactors || valueDiscrepancy > 0.5',
        action: 'ESCALATE',
        priority: 5,
        isActive: true,
        requiresApproval: true,
        approvalLevel: 'DIRECTOR',
        timeout: 1800000, // 30 minutes
      },
      {
        id: 'manual-review-exceptions',
        name: 'Manual Review Exceptions',
        description: 'Require manual review for exceptional cases',
        condition: 'isExceptionCase || hasDiplomaticImmunity || governmentShipment',
        action: 'REVIEW',
        priority: 6,
        isActive: true,
        requiresApproval: true,
        approvalLevel: 'MANAGER',
        timeout: 900000, // 15 minutes
      },
    ];

    rules.forEach(rule => {
      this.decisionRules.set(rule.id, rule);
    });
  }

  private startDecisionProcessor(): void {
    // Process pending decisions periodically
    setInterval(() => {
      this.processPendingDecisions();
    }, 30000); // Process every 30 seconds

    // Check for expired decisions
    setInterval(() => {
      this.checkExpiredDecisions();
    }, 60000); // Check every minute
  }

  async makeDecision(context: DecisionContext): Promise<Decision> {
    try {
      // Evaluate decision rules
      const applicableRules = this.evaluateDecisionRules(context);
      
      if (applicableRules.length === 0) {
        throw new Error('No applicable decision rules found');
      }

      // Sort rules by priority (lower number = higher priority)
      applicableRules.sort((a, b) => a.priority - b.priority);
      
      // Select the highest priority rule
      const selectedRule = applicableRules[0];
      
      // Create decision
      const decision: Decision = {
        id: `decision_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        shipmentId: context.shipmentId,
        type: 'AUTOMATIC',
        verdict: selectedRule.action,
        reason: selectedRule.name,
        justification: this.generateJustification(selectedRule, context),
        confidence: this.calculateConfidence(selectedRule, context),
        rulesApplied: [selectedRule.id],
        evidence: {
          riskAssessment: context.riskAssessment,
          fraudIndicators: context.fraudIndicators,
          ruleEvaluation: {
            applicableRules: applicableRules.map(r => r.id),
            selectedRule: selectedRule.id,
            conditionMet: true,
          },
        },
        createdBy: 'system',
        createdAt: new Date(),
        status: selectedRule.requiresApproval ? 'PENDING' : 'APPROVED',
        metadata: {
          rulePriority: selectedRule.priority,
          requiresApproval: selectedRule.requiresApproval,
          approvalLevel: selectedRule.approvalLevel,
          timeout: selectedRule.timeout,
        },
      };

      // Store decision
      await this.storeDecision(decision);

      // If approval is required, add to pending decisions
      if (selectedRule.requiresApproval) {
        this.pendingDecisions.set(decision.id, decision);
        await this.requestApproval(decision, selectedRule);
      } else {
        // Execute decision immediately
        await this.executeDecision(decision);
      }

      // Emit decision event
      this.io.emit('decision_made', {
        decisionId: decision.id,
        shipmentId: decision.shipmentId,
        verdict: decision.verdict,
        type: decision.type,
        status: decision.status,
        timestamp: decision.createdAt,
      });

      return decision;
    } catch (error) {
      console.error('Error making decision:', error);
      throw error;
    }
  }

  private evaluateDecisionRules(context: DecisionContext): DecisionRule[] {
    const applicableRules: DecisionRule[] = [];

    for (const rule of this.decisionRules.values()) {
      if (!rule.isActive) continue;

      if (this.evaluateCondition(rule.condition, context)) {
        applicableRules.push(rule);
      }
    }

    return applicableRules;
  }

  private evaluateCondition(condition: string, context: DecisionContext): boolean {
    try {
      // This is a simplified condition evaluator
      // In production, you would use a proper expression evaluator or rule engine
      
      const riskScore = context.riskAssessment?.overallScore || 0;
      const noFraudIndicators = context.fraudIndicators.length === 0;
      const isAEO = context.userContext?.consignee?.isAEO || false;
      const hasSanctions = context.fraudIndicators.some((i: any) => 
        i.type === 'SANCTIONS_HIT' || i.severity === 'CRITICAL'
      );
      const hasComplexFraudPatterns = context.fraudIndicators.some((i: any) => 
        i.type === 'COMPLEX_FRAUD_PATTERN'
      );
      const multipleHighRiskFactors = context.fraudIndicators.filter((i: any) => 
        i.severity === 'HIGH' || i.severity === 'CRITICAL'
      ).length > 2;
      const valueDiscrepancy = context.riskAssessment?.categoryScores?.value || 0;
      const isExceptionCase = context.systemContext?.isException || false;
      const hasDiplomaticImmunity = context.userContext?.hasDiplomaticImmunity || false;
      const governmentShipment = context.systemContext?.isGovernmentShipment || false;

      // Evaluate the condition string
      // This is a very basic implementation - in production, use a proper parser
      const evalContext = {
        riskScore,
        noFraudIndicators,
        isAEO,
        hasSanctions,
        hasComplexFraudPatterns,
        multipleHighRiskFactors,
        valueDiscrepancy,
        isExceptionCase,
        hasDiplomaticImmunity,
        governmentShipment,
      };

      // Simple condition evaluation
      return this.evaluateSimpleCondition(condition, evalContext);
    } catch (error) {
      console.error('Error evaluating condition:', error);
      return false;
    }
  }

  private evaluateSimpleCondition(condition: string, context: any): boolean {
    // Very basic condition evaluation - in production, use a proper expression evaluator
    try {
      // Replace variables with actual values
      let evalCondition = condition;
      
      Object.keys(context).forEach(key => {
        const value = context[key];
        evalCondition = evalCondition.replace(new RegExp(`\\b${key}\\b`, 'g'), 
          typeof value === 'boolean' ? value.toString() : value.toString());
      });

      // Handle logical operators
      if (evalCondition.includes('&&')) {
        const parts = evalCondition.split('&&');
        return parts.every(part => this.evaluateSimpleCondition(part.trim(), context));
      }

      if (evalCondition.includes('||')) {
        const parts = evalCondition.split('||');
        return parts.some(part => this.evaluateSimpleCondition(part.trim(), context));
      }

      // Handle comparisons
      if (evalCondition.includes('<')) {
        const [left, right] = evalCondition.split('<').map(s => s.trim());
        return parseFloat(left) < parseFloat(right);
      }

      if (evalCondition.includes('>')) {
        const [left, right] = evalCondition.split('>').map(s => s.trim());
        return parseFloat(left) > parseFloat(right);
      }

      if (evalCondition.includes('<=')) {
        const [left, right] = evalCondition.split('<=').map(s => s.trim());
        return parseFloat(left) <= parseFloat(right);
      }

      if (evalCondition.includes('>=')) {
        const [left, right] = evalCondition.split('>=').map(s => s.trim());
        return parseFloat(left) >= parseFloat(right);
      }

      if (evalCondition.includes('===')) {
        const [left, right] = evalCondition.split('===').map(s => s.trim());
        return left === right;
      }

      // Handle boolean values
      if (evalCondition === 'true') return true;
      if (evalCondition === 'false') return false;

      return false;
    } catch (error) {
      console.error('Error evaluating simple condition:', error);
      return false;
    }
  }

  private generateJustification(rule: DecisionRule, context: DecisionContext): string {
    const riskScore = context.riskAssessment?.overallScore || 0;
    const fraudIndicatorCount = context.fraudIndicators.length;
    
    return `Decision based on rule "${rule.name}". Risk score: ${riskScore}, Fraud indicators: ${fraudIndicatorCount}. Rule condition: ${rule.condition}`;
  }

  private calculateConfidence(rule: DecisionRule, context: DecisionContext): number {
    // Calculate confidence score based on various factors
    let confidence = 0.5; // Base confidence

    // Increase confidence based on risk assessment quality
    if (context.riskAssessment?.confidence) {
      confidence += context.riskAssessment.confidence * 0.3;
    }

    // Increase confidence based on evidence quality
    if (context.evidenceBundle?.integrityVerified) {
      confidence += 0.2;
    }

    // Adjust based on rule complexity
    if (rule.condition.length > 50) {
      confidence -= 0.1; // More complex rules have lower confidence
    }

    // Adjust based on fraud indicator clarity
    if (context.fraudIndicators.length > 0) {
      const avgConfidence = context.fraudIndicators.reduce((sum: number, i: any) => sum + i.confidence, 0) / context.fraudIndicators.length;
      confidence += avgConfidence * 0.2;
    }

    return Math.min(Math.max(confidence, 0), 1); // Clamp between 0 and 1
  }

  private async storeDecision(decision: Decision): Promise<void> {
    try {
      await db.decision.create({
        data: {
          shipmentId: decision.shipmentId,
          type: decision.type,
          verdict: decision.verdict,
          reason: decision.reason,
          justification: decision.justification,
          evidenceId: decision.evidence?.riskAssessment?.id,
          reviewerId: decision.approvedBy,
        },
      });
    } catch (error) {
      console.error('Error storing decision:', error);
      throw error;
    }
  }

  private async requestApproval(decision: Decision, rule: DecisionRule): Promise<void> {
    try {
      // Emit approval request event
      this.io.emit('approval_required', {
        decisionId: decision.id,
        shipmentId: decision.shipmentId,
        verdict: decision.verdict,
        reason: decision.reason,
        approvalLevel: rule.approvalLevel,
        timeout: rule.timeout,
        requestedAt: new Date(),
      });

      // Create notification for appropriate users
      await this.createApprovalNotification(decision, rule);
    } catch (error) {
      console.error('Error requesting approval:', error);
    }
  }

  private async createApprovalNotification(decision: Decision, rule: DecisionRule): Promise<void> {
    try {
      await db.alert.create({
        data: {
          type: 'DECISION_REQUIRED',
          title: 'Decision Approval Required',
          message: `Decision ${decision.id} requires ${rule.approvalLevel} approval`,
          severity: 'HIGH',
          metadata: {
            decisionId: decision.id,
            shipmentId: decision.shipmentId,
            approvalLevel: rule.approvalLevel,
            timeout: rule.timeout,
          },
        },
      });
    } catch (error) {
      console.error('Error creating approval notification:', error);
    }
  }

  async approveDecision(decisionId: string, userId: string, comments?: string): Promise<Decision> {
    try {
      const decision = this.pendingDecisions.get(decisionId);
      if (!decision) {
        throw new Error('Decision not found or already processed');
      }

      // Check if user has appropriate approval level
      if (!this.hasApprovalLevel(userId, decision.metadata.approvalLevel)) {
        throw new Error('User does not have required approval level');
      }

      // Update decision
      decision.approvedBy = userId;
      decision.approvedAt = new Date();
      decision.status = 'APPROVED';
      decision.metadata.approvalComments = comments;

      // Remove from pending decisions
      this.pendingDecisions.delete(decisionId);

      // Execute decision
      await this.executeDecision(decision);

      // Emit approval event
      this.io.emit('decision_approved', {
        decisionId: decision.id,
        shipmentId: decision.shipmentId,
        approvedBy: userId,
        approvedAt: decision.approvedAt,
        comments,
      });

      return decision;
    } catch (error) {
      console.error('Error approving decision:', error);
      throw error;
    }
  }

  async rejectDecision(decisionId: string, userId: string, reason: string): Promise<Decision> {
    try {
      const decision = this.pendingDecisions.get(decisionId);
      if (!decision) {
        throw new Error('Decision not found or already processed');
      }

      // Check if user has appropriate approval level
      if (!this.hasApprovalLevel(userId, decision.metadata.approvalLevel)) {
        throw new Error('User does not have required approval level');
      }

      // Update decision
      decision.status = 'REJECTED';
      decision.metadata.rejectionReason = reason;
      decision.metadata.rejectedBy = userId;
      decision.metadata.rejectedAt = new Date();

      // Remove from pending decisions
      this.pendingDecisions.delete(decisionId);

      // Create escalation decision
      await this.createEscalationDecision(decision, reason);

      // Emit rejection event
      this.io.emit('decision_rejected', {
        decisionId: decision.id,
        shipmentId: decision.shipmentId,
        rejectedBy: userId,
        reason,
      });

      return decision;
    } catch (error) {
      console.error('Error rejecting decision:', error);
      throw error;
    }
  }

  private hasApprovalLevel(userId: string, requiredLevel: string): boolean {
    // In production, check user roles and permissions
    // For now, return true for demonstration
    return true;
  }

  private async executeDecision(decision: Decision): Promise<void> {
    try {
      // Update shipment status
      await db.shipment.update({
        where: { id: decision.shipmentId },
        data: {
          verdict: decision.verdict,
          status: this.mapVerdictToStatus(decision.verdict),
        },
      });

      // Integrate with ICUMS
      if (this.icumsIntegration.isActive) {
        await this.notifyICUMS(decision);
      }

      // Create decision execution record
      await this.createDecisionExecutionRecord(decision);

      // Emit decision execution event
      this.io.emit('decision_executed', {
        decisionId: decision.id,
        shipmentId: decision.shipmentId,
        verdict: decision.verdict,
        executedAt: new Date(),
      });
    } catch (error) {
      console.error('Error executing decision:', error);
      throw error;
    }
  }

  private mapVerdictToStatus(verdict: string): any {
    const statusMap: { [key: string]: any } = {
      'RELEASE': 'RELEASED',
      'INSPECT': 'INSPECTED',
      'BLOCK': 'BLOCKED',
      'FROZEN': 'FROZEN',
    };
    
    return statusMap[verdict] || 'PROCESSING';
  }

  private async notifyICUMS(decision: Decision): Promise<void> {
    try {
      // Prepare ICUMS notification data
      const icumsData = {
        shipmentId: decision.shipmentId,
        decision: decision.verdict,
        reason: decision.reason,
        justification: decision.justification,
        confidence: decision.confidence,
        timestamp: decision.createdAt,
        systemId: 'ANANSE',
        decisionId: decision.id,
      };

      // Send to ICUMS (in production, this would be an actual HTTP call)
      console.log('Notifying ICUMS:', icumsData);

      // Update ICUMS integration status
      this.icumsIntegration.lastSync = new Date();
      this.icumsIntegration.syncStatus = 'SYNCED';

      // Create ICUMS communication record
      await this.createICUMSRecord(decision.id, icumsData, 'SENT');
    } catch (error) {
      console.error('Error notifying ICUMS:', error);
      this.icumsIntegration.syncStatus = 'FAILED';
      throw error;
    }
  }

  private async createDecisionExecutionRecord(decision: Decision): Promise<void> {
    try {
      // Create audit trail entry for decision execution
      await db.event.create({
        data: {
          source: 'DECISION_ENGINE',
          type: 'DECISION_EXECUTED',
          payload: {
            decisionId: decision.id,
            verdict: decision.verdict,
            executedBy: decision.approvedBy || 'system',
            executedAt: new Date(),
          },
          shipmentId: decision.shipmentId,
        },
      });
    } catch (error) {
      console.error('Error creating decision execution record:', error);
    }
  }

  private async createICUMSRecord(decisionId: string, data: any, status: string): Promise<void> {
    try {
      // Create ICUMS communication record
      console.log(`ICUMS record created: ${decisionId} - ${status}`);
    } catch (error) {
      console.error('Error creating ICUMS record:', error);
    }
  }

  private async createEscalationDecision(originalDecision: Decision, reason: string): Promise<void> {
    try {
      const escalationDecision: Decision = {
        id: `decision_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        shipmentId: originalDecision.shipmentId,
        type: 'ESCALATION',
        verdict: 'INSPECT', // Default to inspection for escalations
        reason: 'Escalation due to rejected decision',
        justification: `Original decision ${originalDecision.id} was rejected. Reason: ${reason}`,
        confidence: 0.5, // Lower confidence for escalations
        rulesApplied: ['escalation-rule'],
        evidence: {
          originalDecision: originalDecision.id,
          rejectionReason: reason,
        },
        createdBy: 'system',
        createdAt: new Date(),
        status: 'PENDING',
        metadata: {
          originalDecisionId: originalDecision.id,
          escalationReason: reason,
          requiresApproval: true,
          approvalLevel: 'DIRECTOR',
          timeout: 1800000, // 30 minutes
        },
      };

      // Store escalation decision
      await this.storeDecision(escalationDecision);

      // Add to pending decisions
      this.pendingDecisions.set(escalationDecision.id, escalationDecision);

      // Request approval
      await this.requestApproval(escalationDecision, {
        id: 'escalation-rule',
        name: 'Escalation Approval',
        description: 'Approval required for escalated decisions',
        condition: 'true',
        action: 'REVIEW',
        priority: 10,
        isActive: true,
        requiresApproval: true,
        approvalLevel: 'DIRECTOR',
        timeout: 1800000,
      });
    } catch (error) {
      console.error('Error creating escalation decision:', error);
    }
  }

  private processPendingDecisions(): void {
    // Process pending decisions (check for timeouts, etc.)
    const now = Date.now();
    
    for (const [decisionId, decision] of this.pendingDecisions) {
      const timeout = decision.metadata.timeout || 0;
      const createdAt = decision.createdAt.getTime();
      
      if (timeout > 0 && (now - createdAt) > timeout) {
        // Decision has timed out
        this.handleTimeoutDecision(decision);
      }
    }
  }

  private handleTimeoutDecision(decision: Decision): void {
    try {
      // Remove from pending decisions
      this.pendingDecisions.delete(decision.id);
      
      // Update decision status
      decision.status = 'EXPIRED';
      decision.metadata.expiredAt = new Date();
      
      // Create escalation decision
      this.createEscalationDecision(decision, 'Decision timeout - no approval received');
      
      // Emit timeout event
      this.io.emit('decision_timeout', {
        decisionId: decision.id,
        shipmentId: decision.shipmentId,
        timeout: decision.metadata.timeout,
        expiredAt: decision.metadata.expiredAt,
      });
    } catch (error) {
      console.error('Error handling timeout decision:', error);
    }
  }

  private checkExpiredDecisions(): void {
    // Check for expired decisions and handle them
    this.processPendingDecisions();
  }

  // Public methods for decision management
  getPendingDecisions(): Decision[] {
    return Array.from(this.pendingDecisions.values());
  }

  getDecisionRules(): DecisionRule[] {
    return Array.from(this.decisionRules.values()).filter(rule => rule.isActive);
  }

  addDecisionRule(rule: DecisionRule): void {
    this.decisionRules.set(rule.id, rule);
  }

  updateDecisionRule(ruleId: string, updates: Partial<DecisionRule>): void {
    const rule = this.decisionRules.get(ruleId);
    if (rule) {
      Object.assign(rule, updates);
    }
  }

  toggleDecisionRule(ruleId: string): void {
    const rule = this.decisionRules.get(ruleId);
    if (rule) {
      rule.isActive = !rule.isActive;
    }
  }

  async getDecisionStats(): Promise<any> {
    try {
      const totalDecisions = await db.decision.count();
      const pendingDecisions = this.pendingDecisions.size;
      const activeRules = this.getDecisionRules().length;
      
      return {
        totalDecisions,
        pendingDecisions,
        activeRules,
        icumsStatus: this.icumsIntegration.syncStatus,
        lastSync: this.icumsIntegration.lastSync,
      };
    } catch (error) {
      console.error('Error getting decision stats:', error);
      return {};
    }
  }

  async getDecisionsByShipment(shipmentId: string): Promise<Decision[]> {
    try {
      const decisions = await db.decision.findMany({
        where: { shipmentId },
        orderBy: { createdAt: 'desc' },
      });

      return decisions.map(decision => ({
        id: decision.id,
        shipmentId: decision.shipmentId,
        type: decision.type,
        verdict: decision.verdict,
        reason: decision.reason,
        justification: decision.justification,
        confidence: 0.8, // Would calculate from actual data
        rulesApplied: ['rule1'], // Would populate from actual data
        evidence: {}, // Would populate from actual data
        createdBy: decision.reviewerId || 'system',
        createdAt: decision.createdAt,
        approvedBy: decision.reviewerId,
        approvedAt: decision.updatedAt,
        status: 'APPROVED', // Would determine from actual data
        metadata: {},
      }));
    } catch (error) {
      console.error('Error getting decisions by shipment:', error);
      return [];
    }
  }

  // ICUMS integration methods
  updateICUMSIntegration(config: Partial<ICUMSIntegration>): void {
    Object.assign(this.icumsIntegration, config);
  }

  async testICUMSConnection(): Promise<boolean> {
    try {
      // Test ICUMS connection (in production, this would be an actual health check)
      console.log('Testing ICUMS connection...');
      return true;
    } catch (error) {
      console.error('ICUMS connection test failed:', error);
      return false;
    }
  }

  async getICUMSStatus(): Promise<ICUMSIntegration> {
    return { ...this.icumsIntegration };
  }
}