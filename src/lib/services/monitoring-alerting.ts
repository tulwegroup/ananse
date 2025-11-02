import { db } from '@/lib/db';
import { Server } from 'socket.io';

export interface MonitoringMetrics {
  system: {
    cpu: number;
    memory: number;
    disk: number;
    uptime: number;
    timestamp: Date;
  };
  application: {
    activeConnections: number;
    requestRate: number;
    responseTime: number;
    errorRate: number;
    timestamp: Date;
  };
  database: {
    connections: number;
    queryTime: number;
    slowQueries: number;
    timestamp: Date;
  };
  business: {
    activeShipments: number;
    processingRate: number;
    riskScore: number;
    alertCount: number;
    timestamp: Date;
  };
}

export interface AlertRule {
  id: string;
  name: string;
  description: string;
  condition: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  category: 'SYSTEM' | 'APPLICATION' | 'DATABASE' | 'BUSINESS' | 'SECURITY';
  isActive: boolean;
  cooldown: number; // in milliseconds
  recipients: string[];
  channels: ('EMAIL' | 'SMS' | 'WEBHOOK' | 'SLACK' | 'TEAMS')[];
  escalationRules: EscalationRule[];
}

export interface EscalationRule {
  id: string;
  condition: string;
  action: 'ESCALATE' | 'NOTIFY' | 'AUTO_RESOLVE';
  target: string;
  delay: number; // in milliseconds
}

export interface Alert {
  id: string;
  ruleId: string;
  title: string;
  message: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  category: string;
  status: 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED' | 'ESCALATED';
  source: string;
  metadata: any;
  createdAt: Date;
  acknowledgedAt?: Date;
  acknowledgedBy?: string;
  resolvedAt?: Date;
  resolvedBy?: string;
  escalatedAt?: Date;
  escalatedTo?: string;
  recipients: string[];
  channels: string[];
}

export interface MonitoringDashboard {
  metrics: MonitoringMetrics;
  alerts: Alert[];
  systemHealth: {
    overall: 'HEALTHY' | 'WARNING' | 'CRITICAL';
    components: {
      system: 'HEALTHY' | 'WARNING' | 'CRITICAL';
      application: 'HEALTHY' | 'WARNING' | 'CRITICAL';
      database: 'HEALTHY' | 'WARNING' | 'CRITICAL';
      business: 'HEALTHY' | 'WARNING' | 'CRITICAL';
    };
  };
  performance: {
    trends: any[];
    anomalies: any[];
  };
}

export class MonitoringAlertingService {
  private io: Server;
  private alertRules: Map<string, AlertRule> = new Map();
  private activeAlerts: Map<string, Alert> = new Map();
  private metricsHistory: MonitoringMetrics[] = [];
  private alertHistory: Alert[] = [];
  private escalationTimers: Map<string, NodeJS.Timeout> = new Map();

  constructor(io: Server) {
    this.io = io;
    this.initializeAlertRules();
    this.startMonitoring();
    this.startMetricsCollection();
    this.startAlertProcessing();
  }

  private initializeAlertRules(): void {
    // Initialize alert rules
    const rules: AlertRule[] = [
      // System Alerts
      {
        id: 'high-cpu-usage',
        name: 'High CPU Usage',
        description: 'CPU usage exceeds threshold',
        condition: 'system.cpu > 80',
        severity: 'HIGH',
        category: 'SYSTEM',
        isActive: true,
        cooldown: 300000, // 5 minutes
        recipients: ['admin@system.com', 'ops@system.com'],
        channels: ['EMAIL', 'SLACK'],
        escalationRules: [
          {
            id: 'cpu-escalation',
            condition: 'duration > 600000', // 10 minutes
            action: 'ESCALATE',
            target: 'management@system.com',
            delay: 600000,
          },
        ],
      },
      {
        id: 'high-memory-usage',
        name: 'High Memory Usage',
        description: 'Memory usage exceeds threshold',
        condition: 'system.memory > 85',
        severity: 'HIGH',
        category: 'SYSTEM',
        isActive: true,
        cooldown: 300000,
        recipients: ['admin@system.com'],
        channels: ['EMAIL', 'SLACK'],
        escalationRules: [],
      },
      {
        id: 'disk-space-low',
        name: 'Disk Space Low',
        description: 'Available disk space is low',
        condition: 'system.disk > 90',
        severity: 'CRITICAL',
        category: 'SYSTEM',
        isActive: true,
        cooldown: 600000, // 10 minutes
        recipients: ['admin@system.com', 'storage@system.com'],
        channels: ['EMAIL', 'SMS', 'SLACK'],
        escalationRules: [],
      },

      // Application Alerts
      {
        id: 'high-error-rate',
        name: 'High Error Rate',
        description: 'Application error rate exceeds threshold',
        condition: 'application.errorRate > 5',
        severity: 'HIGH',
        category: 'APPLICATION',
        isActive: true,
        cooldown: 300000,
        recipients: ['dev@system.com', 'ops@system.com'],
        channels: ['EMAIL', 'SLACK'],
        escalationRules: [],
      },
      {
        id: 'slow-response-time',
        name: 'Slow Response Time',
        description: 'Application response time is slow',
        condition: 'application.responseTime > 2000',
        severity: 'MEDIUM',
        category: 'APPLICATION',
        isActive: true,
        cooldown: 300000,
        recipients: ['dev@system.com'],
        channels: ['EMAIL', 'SLACK'],
        escalationRules: [],
      },
      {
        id: 'high-connection-count',
        name: 'High Connection Count',
        description: 'Number of active connections is high',
        condition: 'application.activeConnections > 1000',
        severity: 'MEDIUM',
        category: 'APPLICATION',
        isActive: true,
        cooldown: 300000,
        recipients: ['ops@system.com'],
        channels: ['EMAIL', 'SLACK'],
        escalationRules: [],
      },

      // Database Alerts
      {
        id: 'slow-database-queries',
        name: 'Slow Database Queries',
        description: 'Database has slow queries',
        condition: 'database.slowQueries > 10',
        severity: 'MEDIUM',
        category: 'DATABASE',
        isActive: true,
        cooldown: 300000,
        recipients: ['dba@system.com'],
        channels: ['EMAIL', 'SLACK'],
        escalationRules: [],
      },
      {
        id: 'high-database-connections',
        name: 'High Database Connections',
        description: 'Database connection count is high',
        condition: 'database.connections > 50',
        severity: 'HIGH',
        category: 'DATABASE',
        isActive: true,
        cooldown: 300000,
        recipients: ['dba@system.com', 'ops@system.com'],
        channels: ['EMAIL', 'SLACK'],
        escalationRules: [],
      },

      // Business Alerts
      {
        id: 'high-risk-shipments',
        name: 'High Risk Shipments',
        description: 'Number of high risk shipments exceeds threshold',
        condition: 'business.riskScore > 70',
        severity: 'HIGH',
        category: 'BUSINESS',
        isActive: true,
        cooldown: 300000,
        recipients: ['security@system.com', 'analysts@system.com'],
        channels: ['EMAIL', 'SLACK', 'TEAMS'],
        escalationRules: [
          {
            id: 'risk-escalation',
            condition: 'duration > 1800000', // 30 minutes
            action: 'ESCALATE',
            target: 'management@system.com',
            delay: 1800000,
          },
        ],
      },
      {
        id: 'processing-backlog',
        name: 'Processing Backlog',
        description: 'Shipment processing backlog is growing',
        condition: 'business.processingRate < 10',
        severity: 'MEDIUM',
        category: 'BUSINESS',
        isActive: true,
        cooldown: 300000,
        recipients: ['ops@system.com'],
        channels: ['EMAIL', 'SLACK'],
        escalationRules: [],
      },
      {
        id: 'alert-spike',
        name: 'Alert Spike',
        description: 'Unusual spike in alert count',
        condition: 'business.alertCount > 20',
        severity: 'HIGH',
        category: 'BUSINESS',
        isActive: true,
        cooldown: 300000,
        recipients: ['security@system.com', 'ops@system.com'],
        channels: ['EMAIL', 'SMS', 'SLACK'],
        escalationRules: [],
      },

      // Security Alerts
      {
        id: 'unauthorized-access',
        name: 'Unauthorized Access',
        description: 'Unauthorized access attempt detected',
        condition: 'security.unauthorizedAttempts > 5',
        severity: 'CRITICAL',
        category: 'SECURITY',
        isActive: true,
        cooldown: 60000, // 1 minute
        recipients: ['security@system.com', 'admin@system.com'],
        channels: ['EMAIL', 'SMS', 'SLACK'],
        escalationRules: [],
      },
      {
        id: 'suspicious-activity',
        name: 'Suspicious Activity',
        description: 'Suspicious activity detected',
        condition: 'security.suspiciousEvents > 3',
        severity: 'HIGH',
        category: 'SECURITY',
        isActive: true,
        cooldown: 300000,
        recipients: ['security@system.com'],
        channels: ['EMAIL', 'SLACK'],
        escalationRules: [],
      },
    ];

    rules.forEach(rule => {
      this.alertRules.set(rule.id, rule);
    });
  }

  private startMonitoring(): void {
    // Start system monitoring
    setInterval(() => {
      this.collectSystemMetrics();
    }, 30000); // Collect every 30 seconds

    // Start health checks
    setInterval(() => {
      this.performHealthChecks();
    }, 60000); // Health checks every minute

    // Start anomaly detection
    setInterval(() => {
      this.detectAnomalies();
    }, 300000); // Anomaly detection every 5 minutes
  }

  private startMetricsCollection(): void {
    // Collect metrics periodically
    setInterval(() => {
      this.collectMetrics();
    }, 10000); // Collect every 10 seconds
  }

  private startAlertProcessing(): void {
    // Process alerts periodically
    setInterval(() => {
      this.processAlerts();
    }, 5000); // Process every 5 seconds

    // Check for alert escalations
    setInterval(() => {
      this.checkAlertEscalations();
    }, 60000); // Check every minute
  }

  private async collectSystemMetrics(): Promise<void> {
    try {
      // Collect system metrics (in production, this would use system monitoring tools)
      const systemMetrics = {
        cpu: Math.random() * 100,
        memory: Math.random() * 100,
        disk: Math.random() * 100,
        uptime: process.uptime(),
        timestamp: new Date(),
      };

      // Emit system metrics
      this.io.emit('system_metrics', systemMetrics);
    } catch (error) {
      console.error('Error collecting system metrics:', error);
    }
  }

  private async collectMetrics(): Promise<void> {
    try {
      // Collect all metrics
      const metrics: MonitoringMetrics = {
        system: {
          cpu: Math.random() * 100,
          memory: Math.random() * 100,
          disk: Math.random() * 100,
          uptime: process.uptime(),
          timestamp: new Date(),
        },
        application: {
          activeConnections: Math.floor(Math.random() * 1000),
          requestRate: Math.floor(Math.random() * 100),
          responseTime: Math.random() * 3000,
          errorRate: Math.random() * 10,
          timestamp: new Date(),
        },
        database: {
          connections: Math.floor(Math.random() * 100),
          queryTime: Math.random() * 1000,
          slowQueries: Math.floor(Math.random() * 20),
          timestamp: new Date(),
        },
        business: {
          activeShipments: Math.floor(Math.random() * 500),
          processingRate: Math.floor(Math.random() * 100),
          riskScore: Math.random() * 100,
          alertCount: this.activeAlerts.size,
          timestamp: new Date(),
        },
      };

      // Store metrics history
      this.metricsHistory.push(metrics);
      
      // Keep only last 1000 metrics
      if (this.metricsHistory.length > 1000) {
        this.metricsHistory = this.metricsHistory.slice(-1000);
      }

      // Emit metrics
      this.io.emit('metrics_updated', metrics);

      // Check alert conditions
      await this.checkAlertConditions(metrics);
    } catch (error) {
      console.error('Error collecting metrics:', error);
    }
  }

  private async checkAlertConditions(metrics: MonitoringMetrics): Promise<void> {
    try {
      for (const rule of this.alertRules.values()) {
        if (!rule.isActive) continue;

        if (this.evaluateAlertCondition(rule.condition, metrics)) {
          await this.triggerAlert(rule, metrics);
        }
      }
    } catch (error) {
      console.error('Error checking alert conditions:', error);
    }
  }

  private evaluateAlertCondition(condition: string, metrics: MonitoringMetrics): boolean {
    try {
      // This is a simplified condition evaluator
      // In production, use a proper expression evaluator
      
      const context = {
        system: metrics.system,
        application: metrics.application,
        database: metrics.database,
        business: metrics.business,
        security: {
          unauthorizedAttempts: Math.floor(Math.random() * 10),
          suspiciousEvents: Math.floor(Math.random() * 5),
        },
      };

      return this.evaluateSimpleCondition(condition, context);
    } catch (error) {
      console.error('Error evaluating alert condition:', error);
      return false;
    }
  }

  private evaluateSimpleCondition(condition: string, context: any): boolean {
    try {
      // Very basic condition evaluation
      const parts = condition.split(' ');
      if (parts.length !== 3) return false;

      const [left, operator, right] = parts;
      const leftValue = this.getNestedValue(context, left);
      const rightValue = parseFloat(right);

      switch (operator) {
        case '>':
          return leftValue > rightValue;
        case '<':
          return leftValue < rightValue;
        case '>=':
          return leftValue >= rightValue;
        case '<=':
          return leftValue <= rightValue;
        case '==':
          return leftValue === rightValue;
        default:
          return false;
      }
    } catch (error) {
      console.error('Error evaluating simple condition:', error);
      return false;
    }
  }

  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  private async triggerAlert(rule: AlertRule, metrics: MonitoringMetrics): Promise<void> {
    try {
      // Check cooldown
      const lastAlert = Array.from(this.activeAlerts.values())
        .find(alert => alert.ruleId === rule.id);
      
      if (lastAlert && (Date.now() - lastAlert.createdAt.getTime()) < rule.cooldown) {
        return; // Still in cooldown period
      }

      // Create alert
      const alert: Alert = {
        id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        ruleId: rule.id,
        title: rule.name,
        message: this.generateAlertMessage(rule, metrics),
        severity: rule.severity,
        category: rule.category,
        status: 'ACTIVE',
        source: 'MONITORING_SYSTEM',
        metadata: {
          rule,
          metrics,
          triggeredAt: new Date(),
        },
        createdAt: new Date(),
        recipients: rule.recipients,
        channels: rule.channels,
      };

      // Store alert
      this.activeAlerts.set(alert.id, alert);
      this.alertHistory.push(alert);

      // Keep only last 1000 alerts in history
      if (this.alertHistory.length > 1000) {
        this.alertHistory = this.alertHistory.slice(-1000);
      }

      // Store in database
      await db.alert.create({
        data: {
          type: rule.category,
          title: alert.title,
          message: alert.message,
          severity: alert.severity,
          metadata: alert.metadata,
        },
      });

      // Send notifications
      await this.sendAlertNotifications(alert);

      // Setup escalation timers
      this.setupEscalationTimers(alert, rule);

      // Emit alert event
      this.io.emit('alert_triggered', {
        alertId: alert.id,
        title: alert.title,
        severity: alert.severity,
        category: alert.category,
        timestamp: alert.createdAt,
      });

      console.log(`Alert triggered: ${alert.title} (${alert.severity})`);
    } catch (error) {
      console.error('Error triggering alert:', error);
    }
  }

  private generateAlertMessage(rule: AlertRule, metrics: MonitoringMetrics): string {
    const context = {
      system: metrics.system,
      application: metrics.application,
      database: metrics.database,
      business: metrics.business,
    };

    // Generate contextual message based on rule condition
    const conditionParts = rule.condition.split(' ');
    if (conditionParts.length >= 3) {
      const [metricPath, operator, threshold] = conditionParts;
      const actualValue = this.getNestedValue(context, metricPath);
      
      return `${rule.description}. Current value: ${actualValue?.toFixed(2)} ${operator} ${threshold}`;
    }

    return rule.description;
  }

  private async sendAlertNotifications(alert: Alert): Promise<void> {
    try {
      // Send notifications based on channels
      for (const channel of alert.channels) {
        switch (channel) {
          case 'EMAIL':
            await this.sendEmailNotification(alert);
            break;
          case 'SMS':
            await this.sendSMSNotification(alert);
            break;
          case 'SLACK':
            await this.sendSlackNotification(alert);
            break;
          case 'TEAMS':
            await this.sendTeamsNotification(alert);
            break;
          case 'WEBHOOK':
            await this.sendWebhookNotification(alert);
            break;
        }
      }
    } catch (error) {
      console.error('Error sending alert notifications:', error);
    }
  }

  private async sendEmailNotification(alert: Alert): Promise<void> {
    // In production, implement actual email sending
    console.log(`Email notification sent for alert: ${alert.title}`);
  }

  private async sendSMSNotification(alert: Alert): Promise<void> {
    // In production, implement actual SMS sending
    console.log(`SMS notification sent for alert: ${alert.title}`);
  }

  private async sendSlackNotification(alert: Alert): Promise<void> {
    // In production, implement actual Slack integration
    console.log(`Slack notification sent for alert: ${alert.title}`);
  }

  private async sendTeamsNotification(alert: Alert): Promise<void> {
    // In production, implement actual Teams integration
    console.log(`Teams notification sent for alert: ${alert.title}`);
  }

  private async sendWebhookNotification(alert: Alert): Promise<void> {
    // In production, implement actual webhook calls
    console.log(`Webhook notification sent for alert: ${alert.title}`);
  }

  private setupEscalationTimers(alert: Alert, rule: AlertRule): Promise<void> {
    return new Promise((resolve) => {
      for (const escalationRule of rule.escalationRules) {
        const timer = setTimeout(async () => {
          await this.escalateAlert(alert, escalationRule);
        }, escalationRule.delay);

        this.escalationTimers.set(`${alert.id}_${escalationRule.id}`, timer);
      }
      resolve();
    });
  }

  private async escalateAlert(alert: Alert, escalationRule: EscalationRule): Promise<void> {
    try {
      // Update alert status
      alert.status = 'ESCALATED';
      alert.escalatedAt = new Date();
      alert.escalatedTo = escalationRule.target;

      // Add escalation recipients
      alert.recipients.push(escalationRule.target);

      // Send escalation notifications
      await this.sendAlertNotifications(alert);

      // Update in database
      await db.alert.update({
        where: { id: alert.id },
        data: { status: 'ESCALATED' },
      });

      // Emit escalation event
      this.io.emit('alert_escalated', {
        alertId: alert.id,
        escalatedTo: escalationRule.target,
        escalatedAt: alert.escalatedAt,
      });

      console.log(`Alert escalated: ${alert.title} to ${escalationRule.target}`);
    } catch (error) {
      console.error('Error escalating alert:', error);
    }
  }

  private async performHealthChecks(): Promise<void> {
    try {
      // Perform system health checks
      const healthStatus = {
        overall: 'HEALTHY' as const,
        components: {
          system: 'HEALTHY' as const,
          application: 'HEALTHY' as const,
          database: 'HEALTHY' as const,
          business: 'HEALTHY' as const,
        },
        timestamp: new Date(),
      };

      // Check each component
      const latestMetrics = this.metricsHistory[this.metricsHistory.length - 1];
      if (latestMetrics) {
        if (latestMetrics.system.cpu > 90 || latestMetrics.system.memory > 90) {
          healthStatus.components.system = 'CRITICAL';
          healthStatus.overall = 'CRITICAL';
        } else if (latestMetrics.system.cpu > 70 || latestMetrics.system.memory > 70) {
          healthStatus.components.system = 'WARNING';
          if (healthStatus.overall === 'HEALTHY') {
            healthStatus.overall = 'WARNING';
          }
        }

        if (latestMetrics.application.errorRate > 10) {
          healthStatus.components.application = 'CRITICAL';
          healthStatus.overall = 'CRITICAL';
        } else if (latestMetrics.application.errorRate > 5) {
          healthStatus.components.application = 'WARNING';
          if (healthStatus.overall === 'HEALTHY') {
            healthStatus.overall = 'WARNING';
          }
        }

        if (latestMetrics.database.slowQueries > 20) {
          healthStatus.components.database = 'CRITICAL';
          healthStatus.overall = 'CRITICAL';
        } else if (latestMetrics.database.slowQueries > 10) {
          healthStatus.components.database = 'WARNING';
          if (healthStatus.overall === 'HEALTHY') {
            healthStatus.overall = 'WARNING';
          }
        }

        if (latestMetrics.business.riskScore > 80) {
          healthStatus.components.business = 'CRITICAL';
          healthStatus.overall = 'CRITICAL';
        } else if (latestMetrics.business.riskScore > 60) {
          healthStatus.components.business = 'WARNING';
          if (healthStatus.overall === 'HEALTHY') {
            healthStatus.overall = 'WARNING';
          }
        }
      }

      // Emit health status
      this.io.emit('health_status', healthStatus);
    } catch (error) {
      console.error('Error performing health checks:', error);
    }
  }

  private async detectAnomalies(): Promise<void> {
    try {
      if (this.metricsHistory.length < 10) return;

      const anomalies = [];
      const recentMetrics = this.metricsHistory.slice(-10);

      // Detect anomalies in each metric category
      const categories = ['system', 'application', 'database', 'business'];
      
      for (const category of categories) {
        const categoryAnomalies = this.detectCategoryAnomalies(recentMetrics, category);
        anomalies.push(...categoryAnomalies);
      }

      if (anomalies.length > 0) {
        // Create anomaly alert
        await this.createAnomalyAlert(anomalies);

        // Emit anomaly detection event
        this.io.emit('anomalies_detected', {
          anomalies,
          timestamp: new Date(),
        });
      }
    } catch (error) {
      console.error('Error detecting anomalies:', error);
    }
  }

  private detectCategoryAnomalies(metrics: MonitoringMetrics[], category: string): any[] {
    const anomalies = [];
    const categoryMetrics = metrics.map(m => m[category as keyof MonitoringMetrics] as any);

    // Simple anomaly detection using standard deviation
    const metricKeys = Object.keys(categoryMetrics[0] || {});
    
    for (const key of metricKeys) {
      if (key === 'timestamp') continue;

      const values = categoryMetrics.map(m => m[key]);
      const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
      const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
      const stdDev = Math.sqrt(variance);

      const latestValue = values[values.length - 1];
      const zScore = Math.abs((latestValue - mean) / stdDev);

      if (zScore > 2) { // 2 standard deviations
        anomalies.push({
          category,
          metric: key,
          value: latestValue,
          mean,
          stdDev,
          zScore,
          severity: zScore > 3 ? 'HIGH' : 'MEDIUM',
        });
      }
    }

    return anomalies;
  }

  private async createAnomalyAlert(anomalies: any[]): Promise<void> {
    try {
      const highSeverityAnomalies = anomalies.filter(a => a.severity === 'HIGH');
      const severity = highSeverityAnomalies.length > 0 ? 'HIGH' : 'MEDIUM';

      const alert: Alert = {
        id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        ruleId: 'anomaly-detection',
        title: 'Anomaly Detected',
        message: `${anomalies.length} anomalies detected in system metrics`,
        severity,
        category: 'SYSTEM',
        status: 'ACTIVE',
        source: 'ANOMALY_DETECTION',
        metadata: {
          anomalies,
          detectedAt: new Date(),
        },
        createdAt: new Date(),
        recipients: ['admin@system.com', 'ops@system.com'],
        channels: ['EMAIL', 'SLACK'],
      };

      // Store alert
      this.activeAlerts.set(alert.id, alert);
      this.alertHistory.push(alert);

      // Send notifications
      await this.sendAlertNotifications(alert);

      // Emit alert event
      this.io.emit('alert_triggered', {
        alertId: alert.id,
        title: alert.title,
        severity: alert.severity,
        category: alert.category,
        timestamp: alert.createdAt,
      });
    } catch (error) {
      console.error('Error creating anomaly alert:', error);
    }
  }

  private async processAlerts(): Promise<void> {
    try {
      // Process active alerts (check for auto-resolution, etc.)
      for (const [alertId, alert] of this.activeAlerts) {
        if (alert.status === 'ACTIVE') {
          // Check if alert should be auto-resolved
          if (await this.shouldAutoResolve(alert)) {
            await this.resolveAlert(alertId, 'system', 'Auto-resolved');
          }
        }
      }
    } catch (error) {
      console.error('Error processing alerts:', error);
    }
  }

  private async shouldAutoResolve(alert: Alert): Promise<boolean> {
    try {
      // Check if the condition that triggered the alert is no longer true
      const rule = this.alertRules.get(alert.ruleId);
      if (!rule) return false;

      // Get latest metrics
      const latestMetrics = this.metricsHistory[this.metricsHistory.length - 1];
      if (!latestMetrics) return false;

      // Check if condition is still met
      return !this.evaluateAlertCondition(rule.condition, latestMetrics);
    } catch (error) {
      console.error('Error checking auto-resolution:', error);
      return false;
    }
  }

  private async checkAlertEscalations(): Promise<void> {
    try {
      // Check for alerts that need escalation
      for (const [alertId, alert] of this.activeAlerts) {
        if (alert.status === 'ACTIVE') {
          const rule = this.alertRules.get(alert.ruleId);
          if (rule) {
            for (const escalationRule of rule.escalationRules) {
              const timerKey = `${alertId}_${escalationRule.id}`;
              if (this.escalationTimers.has(timerKey)) {
                const timer = this.escalationTimers.get(timerKey);
                if (timer && !timer.ref) {
                  // Timer has expired
                  await this.escalateAlert(alert, escalationRule);
                  this.escalationTimers.delete(timerKey);
                }
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('Error checking alert escalations:', error);
    }
  }

  // Public methods for alert management
  async acknowledgeAlert(alertId: string, userId: string): Promise<Alert> {
    try {
      const alert = this.activeAlerts.get(alertId);
      if (!alert) {
        throw new Error('Alert not found');
      }

      alert.status = 'ACKNOWLEDGED';
      alert.acknowledgedAt = new Date();
      alert.acknowledgedBy = userId;

      // Update in database
      await db.alert.update({
        where: { id: alertId },
        data: { status: 'ACKNOWLEDGED' },
      });

      // Clear escalation timers
      this.clearEscalationTimers(alertId);

      // Emit acknowledgment event
      this.io.emit('alert_acknowledged', {
        alertId,
        acknowledgedBy: userId,
        acknowledgedAt: alert.acknowledgedAt,
      });

      return alert;
    } catch (error) {
      console.error('Error acknowledging alert:', error);
      throw error;
    }
  }

  async resolveAlert(alertId: string, userId: string, resolution: string): Promise<Alert> {
    try {
      const alert = this.activeAlerts.get(alertId);
      if (!alert) {
        throw new Error('Alert not found');
      }

      alert.status = 'RESOLVED';
      alert.resolvedAt = new Date();
      alert.resolvedBy = userId;
      alert.metadata.resolution = resolution;

      // Remove from active alerts
      this.activeAlerts.delete(alertId);

      // Update in database
      await db.alert.update({
        where: { id: alertId },
        data: { status: 'RESOLVED' },
      });

      // Clear escalation timers
      this.clearEscalationTimers(alertId);

      // Emit resolution event
      this.io.emit('alert_resolved', {
        alertId,
        resolvedBy: userId,
        resolvedAt: alert.resolvedAt,
        resolution,
      });

      return alert;
    } catch (error) {
      console.error('Error resolving alert:', error);
      throw error;
    }
  }

  private clearEscalationTimers(alertId: string): void {
    for (const [timerKey, timer] of this.escalationTimers) {
      if (timerKey.startsWith(alertId)) {
        clearTimeout(timer);
        this.escalationTimers.delete(timerKey);
      }
    }
  }

  getActiveAlerts(): Alert[] {
    return Array.from(this.activeAlerts.values());
  }

  getAlertHistory(limit: number = 100): Alert[] {
    return this.alertHistory.slice(-limit);
  }

  getAlertRules(): AlertRule[] {
    return Array.from(this.alertRules.values());
  }

  addAlertRule(rule: AlertRule): void {
    this.alertRules.set(rule.id, rule);
  }

  updateAlertRule(ruleId: string, updates: Partial<AlertRule>): void {
    const rule = this.alertRules.get(ruleId);
    if (rule) {
      Object.assign(rule, updates);
    }
  }

  toggleAlertRule(ruleId: string): void {
    const rule = this.alertRules.get(ruleId);
    if (rule) {
      rule.isActive = !rule.isActive;
    }
  }

  getMetricsHistory(limit: number = 100): MonitoringMetrics[] {
    return this.metricsHistory.slice(-limit);
  }

  getDashboardData(): MonitoringDashboard {
    const latestMetrics = this.metricsHistory[this.metricsHistory.length - 1];
    const activeAlerts = this.getActiveAlerts();
    
    // Calculate system health
    const systemHealth = this.calculateSystemHealth(latestMetrics);
    
    // Calculate performance trends
    const trends = this.calculatePerformanceTrends();
    
    // Get recent anomalies
    const anomalies = this.getRecentAnomalies();

    return {
      metrics: latestMetrics || this.getDefaultMetrics(),
      alerts: activeAlerts,
      systemHealth,
      performance: {
        trends,
        anomalies,
      },
    };
  }

  private calculateSystemHealth(metrics: MonitoringMetrics | undefined): any {
    if (!metrics) {
      return {
        overall: 'HEALTHY',
        components: {
          system: 'HEALTHY',
          application: 'HEALTHY',
          database: 'HEALTHY',
          business: 'HEALTHY',
        },
      };
    }

    const components = {
      system: this.getHealthStatus(metrics.system.cpu, 70, 90),
      application: this.getHealthStatus(metrics.application.errorRate, 5, 10),
      database: this.getHealthStatus(metrics.database.slowQueries, 10, 20),
      business: this.getHealthStatus(metrics.business.riskScore, 60, 80),
    };

    const overall = this.getOverallHealth(components);

    return {
      overall,
      components,
    };
  }

  private getHealthStatus(value: number, warningThreshold: number, criticalThreshold: number): 'HEALTHY' | 'WARNING' | 'CRITICAL' {
    if (value >= criticalThreshold) return 'CRITICAL';
    if (value >= warningThreshold) return 'WARNING';
    return 'HEALTHY';
  }

  private getOverallHealth(components: any): 'HEALTHY' | 'WARNING' | 'CRITICAL' {
    const values = Object.values(components);
    if (values.includes('CRITICAL')) return 'CRITICAL';
    if (values.includes('WARNING')) return 'WARNING';
    return 'HEALTHY';
  }

  private calculatePerformanceTrends(): any[] {
    // Calculate performance trends from metrics history
    const trends = [];
    
    if (this.metricsHistory.length < 10) return trends;

    const recentMetrics = this.metricsHistory.slice(-10);
    
    // Calculate trend for each metric
    const categories = ['system', 'application', 'database', 'business'];
    
    for (const category of categories) {
      const categoryMetrics = recentMetrics.map(m => m[category as keyof MonitoringMetrics] as any);
      const metricKeys = Object.keys(categoryMetrics[0] || {});
      
      for (const key of metricKeys) {
        if (key === 'timestamp') continue;

        const values = categoryMetrics.map(m => m[key]);
        const trend = this.calculateTrend(values);
        
        trends.push({
          category,
          metric: key,
          trend,
          current: values[values.length - 1],
          change: trend === 'increasing' ? 'up' : trend === 'decreasing' ? 'down' : 'stable',
        });
      }
    }

    return trends;
  }

  private calculateTrend(values: number[]): 'increasing' | 'decreasing' | 'stable' {
    if (values.length < 2) return 'stable';

    const firstHalf = values.slice(0, Math.floor(values.length / 2));
    const secondHalf = values.slice(Math.floor(values.length / 2));

    const firstAvg = firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length;

    const change = ((secondAvg - firstAvg) / firstAvg) * 100;

    if (change > 5) return 'increasing';
    if (change < -5) return 'decreasing';
    return 'stable';
  }

  private getRecentAnomalies(): any[] {
    // Get recent anomalies from alert history
    return this.alertHistory
      .filter(alert => alert.ruleId === 'anomaly-detection')
      .slice(-10)
      .map(alert => alert.metadata.anomalies || [])
      .flat();
  }

  private getDefaultMetrics(): MonitoringMetrics {
    return {
      system: {
        cpu: 0,
        memory: 0,
        disk: 0,
        uptime: 0,
        timestamp: new Date(),
      },
      application: {
        activeConnections: 0,
        requestRate: 0,
        responseTime: 0,
        errorRate: 0,
        timestamp: new Date(),
      },
      database: {
        connections: 0,
        queryTime: 0,
        slowQueries: 0,
        timestamp: new Date(),
      },
      business: {
        activeShipments: 0,
        processingRate: 0,
        riskScore: 0,
        alertCount: 0,
        timestamp: new Date(),
      },
    };
  }

  async getMonitoringStats(): Promise<any> {
    return {
      totalAlerts: this.alertHistory.length,
      activeAlerts: this.activeAlerts.size,
      alertRules: this.alertRules.size,
      activeRules: Array.from(this.alertRules.values()).filter(rule => rule.isActive).length,
      metricsHistory: this.metricsHistory.length,
      systemHealth: this.calculateSystemHealth(this.metricsHistory[this.metricsHistory.length - 1]),
    };
  }
}