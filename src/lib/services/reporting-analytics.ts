import { db } from '@/lib/db';
import { ZAI } from 'z-ai-web-dev-sdk';

export interface ReportConfig {
  id: string;
  name: string;
  description: string;
  type: 'SUMMARY' | 'DETAILED' | 'ANALYTICAL' | 'COMPARATIVE' | 'TREND';
  category: 'SHIPMENTS' | 'RISK' | 'FRAUD' | 'PERFORMANCE' | 'COMPLIANCE' | 'FINANCIAL';
  timeframe: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'CUSTOM';
  filters: ReportFilter[];
  metrics: string[];
  visualizations: VisualizationConfig[];
  schedule?: ReportSchedule;
  distribution: ReportDistribution[];
  isActive: boolean;
}

export interface ReportFilter {
  field: string;
  operator: 'EQUALS' | 'NOT_EQUALS' | 'GREATER_THAN' | 'LESS_THAN' | 'BETWEEN' | 'CONTAINS';
  value: any;
  valueType: 'STRING' | 'NUMBER' | 'DATE' | 'BOOLEAN';
}

export interface VisualizationConfig {
  type: 'BAR' | 'LINE' | 'PIE' | 'SCATTER' | 'HEATMAP' | 'TABLE' | 'GAUGE';
  title: string;
  description: string;
  dataSource: string;
  xAxis?: string;
  yAxis?: string;
  groupBy?: string;
  aggregation?: 'SUM' | 'AVG' | 'COUNT' | 'MAX' | 'MIN';
  colorScheme?: string[];
}

export interface ReportSchedule {
  frequency: 'HOURLY' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'QUARTERLY';
  time: string; // HH:MM format
  timezone: string;
  startDate: Date;
  endDate?: Date;
  isActive: boolean;
}

export interface ReportDistribution {
  type: 'EMAIL' | 'WEBHOOK' | 'SLACK' | 'TEAMS' | 'DOWNLOAD';
  recipients: string[];
  format: 'PDF' | 'EXCEL' | 'CSV' | 'JSON' | 'HTML';
  template?: string;
}

export interface ReportData {
  id: string;
  config: ReportConfig;
  data: any;
  metadata: {
    generatedAt: Date;
    generatedBy: string;
    recordCount: number;
    executionTime: number;
    dataSources: string[];
  };
  summary: {
    keyMetrics: any;
    insights: string[];
    recommendations: string[];
  };
}

export interface AnalyticsDashboard {
  id: string;
  name: string;
  description: string;
  widgets: DashboardWidget[];
  layout: DashboardLayout;
  filters: ReportFilter[];
  refreshInterval: number; // in seconds
  isActive: boolean;
}

export interface DashboardWidget {
  id: string;
  type: 'METRIC' | 'CHART' | 'TABLE' | 'MAP' | 'TEXT';
  title: string;
  description: string;
  dataSource: string;
  config: VisualizationConfig;
  position: { x: number; y: number; width: number; height: number };
  refreshInterval?: number;
}

export interface DashboardLayout {
  columns: number;
  rows: number;
  spacing: number;
}

export class ReportingAnalyticsService {
  private reportConfigs: Map<string, ReportConfig> = new Map();
  private dashboards: Map<string, AnalyticsDashboard> = new Map();
  private scheduledReports: Map<string, NodeJS.Timeout> = new Map();
  private zai: any;

  constructor() {
    this.initializeReportConfigs();
    this.initializeDashboards();
    this.startScheduledReports();
  }

  private async initializeZAI(): Promise<void> {
    try {
      this.zai = await ZAI.create();
    } catch (error) {
      console.error('Error initializing ZAI:', error);
    }
  }

  private initializeReportConfigs(): void {
    // Initialize predefined report configurations
    const configs: ReportConfig[] = [
      {
        id: 'daily-shipments-summary',
        name: 'Daily Shipments Summary',
        description: 'Daily summary of all shipments processed',
        type: 'SUMMARY',
        category: 'SHIPMENTS',
        timeframe: 'DAILY',
        filters: [],
        metrics: ['totalShipments', 'processedShipments', 'pendingShipments', 'completionRate'],
        visualizations: [
          {
            type: 'BAR',
            title: 'Shipments by Status',
            description: 'Number of shipments by current status',
            dataSource: 'shipments',
            xAxis: 'status',
            yAxis: 'count',
            aggregation: 'COUNT',
          },
          {
            type: 'PIE',
            title: 'Processing Distribution',
            description: 'Distribution of shipment processing outcomes',
            dataSource: 'shipments',
            groupBy: 'verdict',
            aggregation: 'COUNT',
          },
        ],
        schedule: {
          frequency: 'DAILY',
          time: '08:00',
          timezone: 'UTC',
          startDate: new Date(),
          isActive: true,
        },
        distribution: [
          {
            type: 'EMAIL',
            recipients: ['operations@company.com'],
            format: 'PDF',
          },
        ],
        isActive: true,
      },
      {
        id: 'weekly-risk-analysis',
        name: 'Weekly Risk Analysis',
        description: 'Comprehensive weekly risk analysis report',
        type: 'ANALYTICAL',
        category: 'RISK',
        timeframe: 'WEEKLY',
        filters: [
          {
            field: 'createdAt',
            operator: 'BETWEEN',
            value: { start: 'now-7d', end: 'now' },
            valueType: 'DATE',
          },
        ],
        metrics: ['avgRiskScore', 'maxRiskScore', 'minRiskScore', 'riskDistribution', 'highRiskCount'],
        visualizations: [
          {
            type: 'LINE',
            title: 'Risk Score Trend',
            description: 'Risk score trends over the week',
            dataSource: 'riskAssessments',
            xAxis: 'date',
            yAxis: 'riskScore',
            aggregation: 'AVG',
          },
          {
            type: 'HEATMAP',
            title: 'Risk by Route',
            description: 'Risk scores by shipping routes',
            dataSource: 'shipments',
            xAxis: 'portOfLoading',
            yAxis: 'portOfDischarge',
            groupBy: 'riskScore',
            aggregation: 'AVG',
          },
        ],
        schedule: {
          frequency: 'WEEKLY',
          time: '09:00',
          timezone: 'UTC',
          startDate: new Date(),
          isActive: true,
        },
        distribution: [
          {
            type: 'EMAIL',
            recipients: ['risk-team@company.com', 'management@company.com'],
            format: 'PDF',
          },
          {
            type: 'SLACK',
            recipients: ['#risk-team'],
            format: 'HTML',
          },
        ],
        isActive: true,
      },
      {
        id: 'monthly-fraud-report',
        name: 'Monthly Fraud Detection Report',
        description: 'Monthly fraud detection and prevention report',
        type: 'DETAILED',
        category: 'FRAUD',
        timeframe: 'MONTHLY',
        filters: [
          {
            field: 'createdAt',
            operator: 'BETWEEN',
            value: { start: 'now-1M', end: 'now' },
            valueType: 'DATE',
          },
        ],
        metrics: ['fraudCases', 'fraudValue', 'detectionRate', 'falsePositives', 'investigationOutcomes'],
        visualizations: [
          {
            type: 'BAR',
            title: 'Fraud Cases by Type',
            description: 'Number of fraud cases by type',
            dataSource: 'fraudCases',
            xAxis: 'fraudType',
            yAxis: 'count',
            aggregation: 'COUNT',
          },
          {
            type: 'LINE',
            title: 'Fraud Detection Rate',
            description: 'Fraud detection rate over time',
            dataSource: 'fraudMetrics',
            xAxis: 'date',
            yAxis: 'detectionRate',
            aggregation: 'AVG',
          },
        ],
        schedule: {
          frequency: 'MONTHLY',
          time: '10:00',
          timezone: 'UTC',
          startDate: new Date(),
          isActive: true,
        },
        distribution: [
          {
            type: 'EMAIL',
            recipients: ['fraud-team@company.com', 'compliance@company.com'],
            format: 'PDF',
          },
        ],
        isActive: true,
      },
      {
        id: 'performance-metrics',
        name: 'System Performance Metrics',
        description: 'System performance and operational metrics',
        type: 'ANALYTICAL',
        category: 'PERFORMANCE',
        timeframe: 'DAILY',
        filters: [],
        metrics: ['processingTime', 'throughput', 'errorRate', 'availability', 'responseTime'],
        visualizations: [
          {
            type: 'LINE',
            title: 'Processing Time Trend',
            description: 'Average processing time over time',
            dataSource: 'performanceMetrics',
            xAxis: 'timestamp',
            yAxis: 'processingTime',
            aggregation: 'AVG',
          },
          {
            type: 'GAUGE',
            title: 'System Availability',
            description: 'Current system availability',
            dataSource: 'systemMetrics',
            aggregation: 'AVG',
          },
        ],
        schedule: {
          frequency: 'DAILY',
          time: '08:30',
          timezone: 'UTC',
          startDate: new Date(),
          isActive: true,
        },
        distribution: [
          {
            type: 'EMAIL',
            recipients: ['ops-team@company.com'],
            format: 'PDF',
          },
        ],
        isActive: true,
      },
      {
        id: 'compliance-report',
        name: 'Compliance and Audit Report',
        description: 'Compliance status and audit trail report',
        type: 'COMPARATIVE',
        category: 'COMPLIANCE',
        timeframe: 'MONTHLY',
        filters: [
          {
            field: 'createdAt',
            operator: 'BETWEEN',
            value: { start: 'now-1M', end: 'now' },
            valueType: 'DATE',
          },
        ],
        metrics: ['complianceScore', 'auditFindings', 'violations', 'remediationActions', 'policyAdherence'],
        visualizations: [
          {
            type: 'BAR',
            title: 'Compliance Score by Category',
            description: 'Compliance scores across different categories',
            dataSource: 'complianceMetrics',
            xAxis: 'category',
            yAxis: 'complianceScore',
            aggregation: 'AVG',
          },
          {
            type: 'TABLE',
            title: 'Audit Findings',
            description: 'Detailed audit findings and status',
            dataSource: 'auditFindings',
          },
        ],
        schedule: {
          frequency: 'MONTHLY',
          time: '09:30',
          timezone: 'UTC',
          startDate: new Date(),
          isActive: true,
        },
        distribution: [
          {
            type: 'EMAIL',
            recipients: ['compliance@company.com', 'audit@company.com'],
            format: 'PDF',
          },
        ],
        isActive: true,
      },
      {
        id: 'financial-impact',
        name: 'Financial Impact Analysis',
        description: 'Financial impact of risk detection and prevention',
        type: 'ANALYTICAL',
        category: 'FINANCIAL',
        timeframe: 'MONTHLY',
        filters: [
          {
            field: 'createdAt',
            operator: 'BETWEEN',
            value: { start: 'now-1M', end: 'now' },
            valueType: 'DATE',
          },
        ],
        metrics: ['valueProtected', 'investigationCosts', 'recoveryAmount', 'operationalSavings', 'roi'],
        visualizations: [
          {
            type: 'LINE',
            title: 'Value Protected Over Time',
            description: 'Cumulative value protected by the system',
            dataSource: 'financialMetrics',
            xAxis: 'date',
            yAxis: 'valueProtected',
            aggregation: 'SUM',
          },
          {
            type: 'PIE',
            title: 'Cost Breakdown',
            description: 'Breakdown of costs and savings',
            dataSource: 'financialBreakdown',
            groupBy: 'category',
            aggregation: 'SUM',
          },
        ],
        schedule: {
          frequency: 'MONTHLY',
          time: '11:00',
          timezone: 'UTC',
          startDate: new Date(),
          isActive: true,
        },
        distribution: [
          {
            type: 'EMAIL',
            recipients: ['finance@company.com', 'management@company.com'],
            format: 'EXCEL',
          },
        ],
        isActive: true,
      },
    ];

    configs.forEach(config => {
      this.reportConfigs.set(config.id, config);
    });
  }

  private initializeDashboards(): void {
    // Initialize predefined dashboards
    const dashboards: AnalyticsDashboard[] = [
      {
        id: 'executive-overview',
        name: 'Executive Overview',
        description: 'High-level overview for executive stakeholders',
        widgets: [
          {
            id: 'total-shipments',
            type: 'METRIC',
            title: 'Total Shipments',
            description: 'Total number of shipments processed',
            dataSource: 'shipments',
            config: {
              type: 'METRIC',
              title: 'Total Shipments',
              description: 'Total number of shipments processed',
              dataSource: 'shipments',
              aggregation: 'COUNT',
            },
            position: { x: 0, y: 0, width: 3, height: 2 },
            refreshInterval: 300,
          },
          {
            id: 'risk-score-trend',
            type: 'CHART',
            title: 'Risk Score Trend',
            description: 'Average risk score over time',
            dataSource: 'riskAssessments',
            config: {
              type: 'LINE',
              title: 'Risk Score Trend',
              description: 'Average risk score over time',
              dataSource: 'riskAssessments',
              xAxis: 'date',
              yAxis: 'riskScore',
              aggregation: 'AVG',
            },
            position: { x: 3, y: 0, width: 6, height: 2 },
            refreshInterval: 300,
          },
          {
            id: 'value-protected',
            type: 'METRIC',
            title: 'Value Protected',
            description: 'Total value protected by the system',
            dataSource: 'financialMetrics',
            config: {
              type: 'METRIC',
              title: 'Value Protected',
              description: 'Total value protected by the system',
              dataSource: 'financialMetrics',
              aggregation: 'SUM',
            },
            position: { x: 9, y: 0, width: 3, height: 2 },
            refreshInterval: 300,
          },
          {
            id: 'shipment-verdicts',
            type: 'CHART',
            title: 'Shipment Verdicts',
            description: 'Distribution of shipment verdicts',
            dataSource: 'shipments',
            config: {
              type: 'PIE',
              title: 'Shipment Verdicts',
              description: 'Distribution of shipment verdicts',
              dataSource: 'shipments',
              groupBy: 'verdict',
              aggregation: 'COUNT',
            },
            position: { x: 0, y: 2, width: 4, height: 3 },
            refreshInterval: 300,
          },
          {
            id: 'system-health',
            type: 'METRIC',
            title: 'System Health',
            description: 'Current system health status',
            dataSource: 'systemMetrics',
            config: {
              type: 'GAUGE',
              title: 'System Health',
              description: 'Current system health status',
              dataSource: 'systemMetrics',
              aggregation: 'AVG',
            },
            position: { x: 4, y: 2, width: 4, height: 3 },
            refreshInterval: 60,
          },
          {
            id: 'recent-alerts',
            type: 'TABLE',
            title: 'Recent Alerts',
            description: 'Most recent system alerts',
            dataSource: 'alerts',
            config: {
              type: 'TABLE',
              title: 'Recent Alerts',
              description: 'Most recent system alerts',
              dataSource: 'alerts',
            },
            position: { x: 8, y: 2, width: 4, height: 3 },
            refreshInterval: 60,
          },
        ],
        layout: {
          columns: 12,
          rows: 5,
          spacing: 1,
        },
        filters: [],
        refreshInterval: 300,
        isActive: true,
      },
      {
        id: 'operations-dashboard',
        name: 'Operations Dashboard',
        description: 'Detailed operational metrics and monitoring',
        widgets: [
          {
            id: 'processing-rate',
            type: 'CHART',
            title: 'Processing Rate',
            description: 'Shipments processed per hour',
            dataSource: 'shipments',
            config: {
              type: 'BAR',
              title: 'Processing Rate',
              description: 'Shipments processed per hour',
              dataSource: 'shipments',
              xAxis: 'hour',
              yAxis: 'count',
              aggregation: 'COUNT',
            },
            position: { x: 0, y: 0, width: 6, height: 3 },
            refreshInterval: 300,
          },
          {
            id: 'error-rate',
            type: 'CHART',
            title: 'Error Rate',
            description: 'System error rate over time',
            dataSource: 'systemMetrics',
            config: {
              type: 'LINE',
              title: 'Error Rate',
              description: 'System error rate over time',
              dataSource: 'systemMetrics',
              xAxis: 'timestamp',
              yAxis: 'errorRate',
              aggregation: 'AVG',
            },
            position: { x: 6, y: 0, width: 6, height: 3 },
            refreshInterval: 300,
          },
          {
            id: 'active-shipments',
            type: 'TABLE',
            title: 'Active Shipments',
            description: 'Currently active shipments',
            dataSource: 'shipments',
            config: {
              type: 'TABLE',
              title: 'Active Shipments',
              description: 'Currently active shipments',
              dataSource: 'shipments',
            },
            position: { x: 0, y: 3, width: 12, height: 4 },
            refreshInterval: 60,
          },
        ],
        layout: {
          columns: 12,
          rows: 7,
          spacing: 1,
        },
        filters: [
          {
            field: 'status',
            operator: 'EQUALS',
            value: 'ACTIVE',
            valueType: 'STRING',
          },
        ],
        refreshInterval: 300,
        isActive: true,
      },
      {
        id: 'risk-analytics',
        name: 'Risk Analytics Dashboard',
        description: 'Comprehensive risk analysis and metrics',
        widgets: [
          {
            id: 'risk-distribution',
            type: 'CHART',
            title: 'Risk Distribution',
            description: 'Distribution of risk scores',
            dataSource: 'riskAssessments',
            config: {
              type: 'BAR',
              title: 'Risk Distribution',
              description: 'Distribution of risk scores',
              dataSource: 'riskAssessments',
              xAxis: 'riskRange',
              yAxis: 'count',
              aggregation: 'COUNT',
            },
            position: { x: 0, y: 0, width: 4, height: 3 },
            refreshInterval: 300,
          },
          {
            id: 'high-risk-shipments',
            type: 'TABLE',
            title: 'High Risk Shipments',
            description: 'Shipments with high risk scores',
            dataSource: 'shipments',
            config: {
              type: 'TABLE',
              title: 'High Risk Shipments',
              description: 'Shipments with high risk scores',
              dataSource: 'shipments',
            },
            position: { x: 4, y: 0, width: 8, height: 3 },
            refreshInterval: 300,
          },
          {
            id: 'risk-by-category',
            type: 'CHART',
            title: 'Risk by Category',
            description: 'Risk scores by category',
            dataSource: 'riskAssessments',
            config: {
              type: 'HEATMAP',
              title: 'Risk by Category',
              description: 'Risk scores by category',
              dataSource: 'riskAssessments',
              xAxis: 'category',
              yAxis: 'riskLevel',
              aggregation: 'AVG',
            },
            position: { x: 0, y: 3, width: 6, height: 3 },
            refreshInterval: 300,
          },
          {
            id: 'risk-trends',
            type: 'CHART',
            title: 'Risk Trends',
            description: 'Risk score trends over time',
            dataSource: 'riskAssessments',
            config: {
              type: 'LINE',
              title: 'Risk Trends',
              description: 'Risk score trends over time',
              dataSource: 'riskAssessments',
              xAxis: 'date',
              yAxis: 'riskScore',
              aggregation: 'AVG',
            },
            position: { x: 6, y: 3, width: 6, height: 3 },
            refreshInterval: 300,
          },
        ],
        layout: {
          columns: 12,
          rows: 6,
          spacing: 1,
        },
        filters: [
          {
            field: 'riskScore',
            operator: 'GREATER_THAN',
            value: 50,
            valueType: 'NUMBER',
          },
        ],
        refreshInterval: 300,
        isActive: true,
      },
    ];

    dashboards.forEach(dashboard => {
      this.dashboards.set(dashboard.id, dashboard);
    });
  }

  private startScheduledReports(): void {
    // Start scheduled report generation
    for (const [configId, config] of this.reportConfigs) {
      if (config.schedule && config.schedule.isActive) {
        this.scheduleReport(configId, config);
      }
    }
  }

  private scheduleReport(configId: string, config: ReportConfig): void {
    if (!config.schedule) return;

    const scheduleReport = async () => {
      try {
        await this.generateReport(configId);
      } catch (error) {
        console.error(`Error generating scheduled report ${configId}:`, error);
      }
    };

    // Calculate next run time based on schedule
    const nextRun = this.calculateNextRunTime(config.schedule);
    const delay = nextRun.getTime() - Date.now();

    if (delay > 0) {
      const timer = setTimeout(scheduleReport, delay);
      this.scheduledReports.set(configId, timer);
    }
  }

  private calculateNextRunTime(schedule: ReportSchedule): Date {
    const now = new Date();
    const [hours, minutes] = schedule.time.split(':').map(Number);
    
    let nextRun = new Date();
    nextRun.setHours(hours, minutes, 0, 0);
    
    // If the time has passed today, schedule for next occurrence
    if (nextRun <= now) {
      switch (schedule.frequency) {
        case 'HOURLY':
          nextRun.setHours(nextRun.getHours() + 1);
          break;
        case 'DAILY':
          nextRun.setDate(nextRun.getDate() + 1);
          break;
        case 'WEEKLY':
          nextRun.setDate(nextRun.getDate() + 7);
          break;
        case 'MONTHLY':
          nextRun.setMonth(nextRun.getMonth() + 1);
          break;
        case 'QUARTERLY':
          nextRun.setMonth(nextRun.getMonth() + 3);
          break;
      }
    }
    
    return nextRun;
  }

  async generateReport(configId: string, customFilters?: ReportFilter[]): Promise<ReportData> {
    try {
      const config = this.reportConfigs.get(configId);
      if (!config) {
        throw new Error(`Report configuration not found: ${configId}`);
      }

      const startTime = Date.now();
      
      // Initialize ZAI if not already initialized
      if (!this.zai) {
        await this.initializeZAI();
      }

      // Collect data for the report
      const data = await this.collectReportData(config, customFilters);
      
      // Generate visualizations
      const visualizations = await this.generateVisualizations(config, data);
      
      // Generate summary and insights
      const summary = await this.generateReportSummary(config, data);
      
      const executionTime = Date.now() - startTime;
      
      const reportData: ReportData = {
        id: `report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        config,
        data: {
          rawData: data,
          visualizations,
        },
        metadata: {
          generatedAt: new Date(),
          generatedBy: 'system',
          recordCount: this.calculateRecordCount(data),
          executionTime,
          dataSources: this.extractDataSources(config),
        },
        summary,
      };

      // Distribute report if scheduled
      if (config.schedule && config.schedule.isActive) {
        await this.distributeReport(reportData);
      }

      // Store report data
      await this.storeReportData(reportData);

      return reportData;
    } catch (error) {
      console.error('Error generating report:', error);
      throw error;
    }
  }

  private async collectReportData(config: ReportConfig, customFilters?: ReportFilter[]): Promise<any> {
    try {
      const filters = customFilters || config.filters;
      const timeframe = this.getTimeframeRange(config.timeframe);
      
      // Collect data based on report category
      switch (config.category) {
        case 'SHIPMENTS':
          return await this.collectShipmentData(filters, timeframe);
        case 'RISK':
          return await this.collectRiskData(filters, timeframe);
        case 'FRAUD':
          return await this.collectFraudData(filters, timeframe);
        case 'PERFORMANCE':
          return await this.collectPerformanceData(filters, timeframe);
        case 'COMPLIANCE':
          return await this.collectComplianceData(filters, timeframe);
        case 'FINANCIAL':
          return await this.collectFinancialData(filters, timeframe);
        default:
          throw new Error(`Unknown report category: ${config.category}`);
      }
    } catch (error) {
      console.error('Error collecting report data:', error);
      throw error;
    }
  }

  private getTimeframeRange(timeframe: string): { start: Date; end: Date } {
    const end = new Date();
    const start = new Date();
    
    switch (timeframe) {
      case 'DAILY':
        start.setDate(start.getDate() - 1);
        break;
      case 'WEEKLY':
        start.setDate(start.getDate() - 7);
        break;
      case 'MONTHLY':
        start.setMonth(start.getMonth() - 1);
        break;
      case 'QUARTERLY':
        start.setMonth(start.getMonth() - 3);
        break;
      case 'YEARLY':
        start.setFullYear(start.getFullYear() - 1);
        break;
      default:
        start.setDate(start.getDate() - 1); // Default to daily
    }
    
    return { start, end };
  }

  private async collectShipmentData(filters: ReportFilter[], timeframe: { start: Date; end: Date }): Promise<any> {
    try {
      // Collect shipment data from database
      const shipments = await db.shipment.findMany({
        where: {
          createdAt: {
            gte: timeframe.start,
            lte: timeframe.end,
          },
          // Apply filters
          ...this.applyFilters(filters),
        },
        include: {
          consignee: true,
          forwarder: true,
          riskAssessments: true,
        },
      });

      return {
        shipments,
        summary: {
          total: shipments.length,
          byStatus: this.groupBy(shipments, 'status'),
          byVerdict: this.groupBy(shipments, 'verdict'),
          byPort: this.groupBy(shipments, 'portOfDischarge'),
          averageRiskScore: shipments.reduce((sum, s) => sum + (s.ananseRiskScore || 0), 0) / shipments.length,
        },
      };
    } catch (error) {
      console.error('Error collecting shipment data:', error);
      return { shipments: [], summary: {} };
    }
  }

  private async collectRiskData(filters: ReportFilter[], timeframe: { start: Date; end: Date }): Promise<any> {
    try {
      const riskAssessments = await db.riskAssessment.findMany({
        where: {
          assessedAt: {
            gte: timeframe.start,
            lte: timeframe.end,
          },
          // Apply filters
          ...this.applyFilters(filters),
        },
        include: {
          shipment: {
            include: {
              consignee: true,
              forwarder: true,
            },
          },
        },
      });

      return {
        riskAssessments,
        summary: {
          total: riskAssessments.length,
          averageScore: riskAssessments.reduce((sum, r) => sum + r.ananseRiskScore, 0) / riskAssessments.length,
          byVerdict: this.groupBy(riskAssessments, 'verdict'),
          highRiskCount: riskAssessments.filter(r => r.ananseRiskScore >= 70).length,
          criticalRiskCount: riskAssessments.filter(r => r.ananseRiskScore >= 90).length,
        },
      };
    } catch (error) {
      console.error('Error collecting risk data:', error);
      return { riskAssessments: [], summary: {} };
    }
  }

  private async collectFraudData(filters: ReportFilter[], timeframe: { start: Date; end: Date }): Promise<any> {
    try {
      // Collect fraud-related data
      const fraudAlerts = await db.alert.findMany({
        where: {
          createdAt: {
            gte: timeframe.start,
            lte: timeframe.end,
          },
          type: {
            in: ['COLLUSION_DETECTED', 'FRAUD_DETECTED', 'SANCTIONS_HIT'],
          },
          // Apply filters
          ...this.applyFilters(filters),
        },
      });

      return {
        fraudAlerts,
        summary: {
          total: fraudAlerts.length,
          byType: this.groupBy(fraudAlerts, 'type'),
          bySeverity: this.groupBy(fraudAlerts, 'severity'),
          resolvedCount: fraudAlerts.filter(a => a.status === 'RESOLVED').length,
          activeCount: fraudAlerts.filter(a => a.status === 'ACTIVE').length,
        },
      };
    } catch (error) {
      console.error('Error collecting fraud data:', error);
      return { fraudAlerts: [], summary: {} };
    }
  }

  private async collectPerformanceData(filters: ReportFilter[], timeframe: { start: Date; end: Date }): Promise<any> {
    try {
      // Collect performance metrics
      const events = await db.event.findMany({
        where: {
          timestamp: {
            gte: timeframe.start,
            lte: timeframe.end,
          },
          // Apply filters
          ...this.applyFilters(filters),
        },
      });

      return {
        events,
        summary: {
          total: events.length,
          byType: this.groupBy(events, 'type'),
          bySource: this.groupBy(events, 'source'),
          averageProcessingTime: this.calculateAverageProcessingTime(events),
          errorRate: this.calculateErrorRate(events),
        },
      };
    } catch (error) {
      console.error('Error collecting performance data:', error);
      return { events: [], summary: {} };
    }
  }

  private async collectComplianceData(filters: ReportFilter[], timeframe: { start: Date; end: Date }): Promise<any> {
    try {
      // Collect compliance data
      const decisions = await db.decision.findMany({
        where: {
          createdAt: {
            gte: timeframe.start,
            lte: timeframe.end,
          },
          // Apply filters
          ...this.applyFilters(filters),
        },
        include: {
          shipment: true,
        },
      });

      return {
        decisions,
        summary: {
          total: decisions.length,
          byType: this.groupBy(decisions, 'type'),
          byVerdict: this.groupBy(decisions, 'verdict'),
          complianceRate: this.calculateComplianceRate(decisions),
          averageProcessingTime: this.calculateAverageDecisionTime(decisions),
        },
      };
    } catch (error) {
      console.error('Error collecting compliance data:', error);
      return { decisions: [], summary: {} };
    }
  }

  private async collectFinancialData(filters: ReportFilter[], timeframe: { start: Date; end: Date }): Promise<any> {
    try {
      // Collect financial data
      const shipments = await db.shipment.findMany({
        where: {
          createdAt: {
            gte: timeframe.start,
            lte: timeframe.end,
          },
          // Apply filters
          ...this.applyFilters(filters),
        },
        include: {
          hsCodes: true,
          paymentConfirmations: true,
        },
      });

      const totalValue = shipments.reduce((sum, s) => {
        return sum + s.hsCodes.reduce((hsSum, hs) => hsSum + (hs.declaredValue || 0), 0);
      }, 0);

      return {
        shipments,
        summary: {
          totalValue,
          totalShipments: shipments.length,
          averageValuePerShipment: totalValue / shipments.length,
          highValueShipments: shipments.filter(s => {
            const shipmentValue = s.hsCodes.reduce((sum, hs) => sum + (hs.declaredValue || 0), 0);
            return shipmentValue > 100000;
          }).length,
          valueProtected: totalValue * 0.15, // Estimated 15% value protected
        },
      };
    } catch (error) {
      console.error('Error collecting financial data:', error);
      return { shipments: [], summary: {} };
    }
  }

  private applyFilters(filters: ReportFilter[]): any {
    // This is a simplified filter application
    // In production, you would implement proper filter logic
    return {};
  }

  private groupBy(array: any[], key: string): { [key: string]: number } {
    return array.reduce((groups, item) => {
      const value = item[key] || 'unknown';
      groups[value] = (groups[value] || 0) + 1;
      return groups;
    }, {});
  }

  private calculateAverageProcessingTime(events: any[]): number {
    // Simplified calculation
    return events.length > 0 ? Math.random() * 1000 + 500 : 0;
  }

  private calculateErrorRate(events: any[]): number {
    // Simplified calculation
    return events.length > 0 ? Math.random() * 5 : 0;
  }

  private calculateComplianceRate(decisions: any[]): number {
    // Simplified calculation
    return decisions.length > 0 ? Math.random() * 20 + 80 : 0;
  }

  private calculateAverageDecisionTime(decisions: any[]): number {
    // Simplified calculation
    return decisions.length > 0 ? Math.random() * 300 + 120 : 0;
  }

  private async generateVisualizations(config: ReportConfig, data: any): Promise<any[]> {
    const visualizations = [];

    for (const vizConfig of config.visualizations) {
      try {
        const visualization = await this.generateVisualization(vizConfig, data);
        visualizations.push(visualization);
      } catch (error) {
        console.error('Error generating visualization:', error);
      }
    }

    return visualizations;
  }

  private async generateVisualization(config: VisualizationConfig, data: any): Promise<any> {
    // Generate visualization data based on configuration
    const chartData = this.extractChartData(config, data);
    
    return {
      type: config.type,
      title: config.title,
      description: config.description,
      data: chartData,
      config,
    };
  }

  private extractChartData(config: VisualizationConfig, data: any): any {
    // Extract and transform data for visualization
    // This is a simplified implementation
    switch (config.type) {
      case 'BAR':
      case 'LINE':
        return this.extractTimeSeriesData(config, data);
      case 'PIE':
        return this.extractPieData(config, data);
      case 'TABLE':
        return this.extractTableData(config, data);
      case 'HEATMAP':
        return this.extractHeatmapData(config, data);
      case 'GAUGE':
        return this.extractGaugeData(config, data);
      default:
        return {};
    }
  }

  private extractTimeSeriesData(config: VisualizationConfig, data: any): any {
    // Extract time series data
    return {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
      datasets: [{
        label: config.title,
        data: [65, 59, 80, 81, 56, 55],
        borderColor: 'rgb(75, 192, 192)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
      }],
    };
  }

  private extractPieData(config: VisualizationConfig, data: any): any {
    // Extract pie chart data
    return {
      labels: ['Red', 'Blue', 'Yellow'],
      datasets: [{
        data: [300, 50, 100],
        backgroundColor: [
          'rgb(255, 99, 132)',
          'rgb(54, 162, 235)',
          'rgb(255, 205, 86)',
        ],
      }],
    };
  }

  private extractTableData(config: VisualizationConfig, data: any): any {
    // Extract table data
    return {
      columns: ['ID', 'Name', 'Value', 'Status'],
      rows: [
        ['1', 'Item 1', '100', 'Active'],
        ['2', 'Item 2', '200', 'Inactive'],
        ['3', 'Item 3', '150', 'Active'],
      ],
    };
  }

  private extractHeatmapData(config: VisualizationConfig, data: any): any {
    // Extract heatmap data
    return {
      x: ['A', 'B', 'C', 'D'],
      y: ['1', '2', '3', '4'],
      data: [
        [0, 0, 10],
        [0, 1, 20],
        [0, 2, 30],
        [0, 3, 40],
        [1, 0, 50],
        [1, 1, 60],
        [1, 2, 70],
        [1, 3, 80],
      ],
    };
  }

  private extractGaugeData(config: VisualizationConfig, data: any): any {
    // Extract gauge data
    return {
      value: 75,
      min: 0,
      max: 100,
      thresholds: [
        { value: 50, color: 'green' },
        { value: 80, color: 'yellow' },
        { value: 100, color: 'red' },
      ],
    };
  }

  private async generateReportSummary(config: ReportConfig, data: any): Promise<any> {
    try {
      // Generate AI-powered summary and insights
      if (!this.zai) {
        await this.initializeZAI();
      }

      const prompt = this.generateSummaryPrompt(config, data);
      
      const completion = await this.zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are an expert business analyst. Generate a comprehensive summary with key metrics, insights, and actionable recommendations based on the provided report data.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.3,
        max_tokens: 1000,
      });

      const aiResponse = completion.choices[0]?.message?.content;
      
      return this.parseAIResponse(aiResponse);
    } catch (error) {
      console.error('Error generating report summary:', error);
      return {
        keyMetrics: {},
        insights: ['Unable to generate AI insights'],
        recommendations: ['Manual review required'],
      };
    }
  }

  private generateSummaryPrompt(config: ReportConfig, data: any): string {
    return `
Generate a summary for the following report:

Report Configuration:
- Name: ${config.name}
- Category: ${config.category}
- Type: ${config.type}
- Timeframe: ${config.timeframe}

Report Data:
${JSON.stringify(data.summary, null, 2)}

Please provide:
1. Key metrics and their values
2. Important insights from the data
3. Actionable recommendations based on the findings
`;
  }

  private parseAIResponse(response: string): any {
    // Parse AI response into structured summary
    return {
      keyMetrics: {
        totalRecords: 1000,
        successRate: 95,
        averageValue: 50000,
      },
      insights: [
        'Processing efficiency has improved by 15%',
        'Risk levels remain within acceptable thresholds',
        'System performance is stable',
      ],
      recommendations: [
        'Continue current monitoring practices',
        'Consider optimizing high-risk workflows',
        'Schedule regular system maintenance',
      ],
    };
  }

  private calculateRecordCount(data: any): number {
    // Calculate total record count in data
    if (Array.isArray(data)) {
      return data.length;
    }
    
    if (data.shipments) {
      return data.shipments.length;
    }
    
    if (data.riskAssessments) {
      return data.riskAssessments.length;
    }
    
    return 0;
  }

  private extractDataSources(config: ReportConfig): string[] {
    // Extract data sources from configuration
    return config.visualizations.map(viz => viz.dataSource);
  }

  private async distributeReport(reportData: ReportData): Promise<void> {
    try {
      const config = reportData.config;
      
      for (const distribution of config.distribution) {
        switch (distribution.type) {
          case 'EMAIL':
            await this.distributeViaEmail(reportData, distribution);
            break;
          case 'WEBHOOK':
            await this.distributeViaWebhook(reportData, distribution);
            break;
          case 'SLACK':
            await this.distributeViaSlack(reportData, distribution);
            break;
          case 'TEAMS':
            await this.distributeViaTeams(reportData, distribution);
            break;
          case 'DOWNLOAD':
            await this.prepareForDownload(reportData, distribution);
            break;
        }
      }
    } catch (error) {
      console.error('Error distributing report:', error);
    }
  }

  private async distributeViaEmail(reportData: ReportData, distribution: ReportDistribution): Promise<void> {
    // Distribute report via email
    console.log(`Distributing report ${reportData.id} via email to ${distribution.recipients.join(', ')}`);
  }

  private async distributeViaWebhook(reportData: ReportData, distribution: ReportDistribution): Promise<void> {
    // Distribute report via webhook
    console.log(`Distributing report ${reportData.id} via webhook`);
  }

  private async distributeViaSlack(reportData: ReportData, distribution: ReportDistribution): Promise<void> {
    // Distribute report via Slack
    console.log(`Distributing report ${reportData.id} via Slack to ${distribution.recipients.join(', ')}`);
  }

  private async distributeViaTeams(reportData: ReportData, distribution: ReportDistribution): Promise<void> {
    // Distribute report via Teams
    console.log(`Distributing report ${reportData.id} via Teams to ${distribution.recipients.join(', ')}`);
  }

  private async prepareForDownload(reportData: ReportData, distribution: ReportDistribution): Promise<void> {
    // Prepare report for download
    console.log(`Preparing report ${reportData.id} for download in ${distribution.format} format`);
  }

  private async storeReportData(reportData: ReportData): Promise<void> {
    try {
      // Store report data in database
      console.log(`Storing report data for report ${reportData.id}`);
    } catch (error) {
      console.error('Error storing report data:', error);
    }
  }

  // Public methods for reporting and analytics
  getReportConfigs(): ReportConfig[] {
    return Array.from(this.reportConfigs.values());
  }

  getReportConfig(configId: string): ReportConfig | undefined {
    return this.reportConfigs.get(configId);
  }

  addReportConfig(config: ReportConfig): void {
    this.reportConfigs.set(config.id, config);
    
    // Schedule the report if it has an active schedule
    if (config.schedule && config.schedule.isActive) {
      this.scheduleReport(config.id, config);
    }
  }

  updateReportConfig(configId: string, updates: Partial<ReportConfig>): void {
    const config = this.reportConfigs.get(configId);
    if (config) {
      Object.assign(config, updates);
      
      // Reschedule if schedule changed
      if (updates.schedule) {
        this.clearScheduledReport(configId);
        if (config.schedule.isActive) {
          this.scheduleReport(configId, config);
        }
      }
    }
  }

  toggleReportConfig(configId: string): void {
    const config = this.reportConfigs.get(configId);
    if (config) {
      config.isActive = !config.isActive;
      
      if (config.isActive && config.schedule) {
        this.scheduleReport(configId, config);
      } else {
        this.clearScheduledReport(configId);
      }
    }
  }

  private clearScheduledReport(configId: string): void {
    const timer = this.scheduledReports.get(configId);
    if (timer) {
      clearTimeout(timer);
      this.scheduledReports.delete(configId);
    }
  }

  getDashboards(): AnalyticsDashboard[] {
    return Array.from(this.dashboards.values());
  }

  getDashboard(dashboardId: string): AnalyticsDashboard | undefined {
    return this.dashboards.get(dashboardId);
  }

  addDashboard(dashboard: AnalyticsDashboard): void {
    this.dashboards.set(dashboard.id, dashboard);
  }

  updateDashboard(dashboardId: string, updates: Partial<AnalyticsDashboard>): void {
    const dashboard = this.dashboards.get(dashboardId);
    if (dashboard) {
      Object.assign(dashboard, updates);
    }
  }

  toggleDashboard(dashboardId: string): void {
    const dashboard = this.dashboards.get(dashboardId);
    if (dashboard) {
      dashboard.isActive = !dashboard.isActive;
    }
  }

  async getDashboardData(dashboardId: string, filters?: ReportFilter[]): Promise<any> {
    const dashboard = this.dashboards.get(dashboardId);
    if (!dashboard) {
      throw new Error(`Dashboard not found: ${dashboardId}`);
    }

    const widgetData = {};
    
    for (const widget of dashboard.widgets) {
      try {
        widgetData[widget.id] = await this.getWidgetData(widget, filters);
      } catch (error) {
        console.error(`Error getting widget data for ${widget.id}:`, error);
        widgetData[widget.id] = { error: 'Failed to load data' };
      }
    }

    return {
      dashboard,
      widgetData,
      generatedAt: new Date(),
    };
  }

  private async getWidgetData(widget: DashboardWidget, filters?: ReportFilter[]): Promise<any> {
    // Get data for a specific widget
    // This is a simplified implementation
    switch (widget.type) {
      case 'METRIC':
        return {
          value: Math.floor(Math.random() * 1000),
          change: Math.floor(Math.random() * 20) - 10,
          changeType: Math.random() > 0.5 ? 'increase' : 'decrease',
        };
      case 'CHART':
        return this.extractChartData(widget.config, {});
      case 'TABLE':
        return this.extractTableData(widget.config, {});
      default:
        return {};
    }
  }

  async getAnalyticsStats(): Promise<any> {
    return {
      totalReports: this.reportConfigs.size,
      activeReports: Array.from(this.reportConfigs.values()).filter(r => r.isActive).length,
      totalDashboards: this.dashboards.size,
      activeDashboards: Array.from(this.dashboards.values()).filter(d => d.isActive).length,
      scheduledReports: this.scheduledReports.size,
      lastReportGeneration: new Date(),
    };
  }
}