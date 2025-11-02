import { db } from '@/lib/db';
import { ZAI } from 'z-ai-web-dev-sdk';
import { Server } from 'socket.io';

export interface PipelineConfig {
  batchSize: number;
  processingInterval: number;
  retryAttempts: number;
  aiAnalysisEnabled: boolean;
  realTimeAlerts: boolean;
}

export interface PipelineEvent {
  id: string;
  type: 'SHIPMENT' | 'EVENT' | 'ALERT' | 'DECISION';
  source: string;
  data: any;
  timestamp: Date;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export class DataPipelineService {
  private config: PipelineConfig;
  private io: Server;
  private processingQueue: PipelineEvent[] = [];
  private isProcessing: boolean = false;

  constructor(config: PipelineConfig, io: Server) {
    this.config = config;
    this.io = io;
    this.startProcessing();
  }

  async addToQueue(event: PipelineEvent): Promise<void> {
    this.processingQueue.push(event);
    
    // Emit real-time notification
    if (this.config.realTimeAlerts) {
      this.io.emit('pipeline_event', {
        type: 'NEW_EVENT',
        data: {
          eventId: event.id,
          eventType: event.type,
          source: event.source,
          priority: event.priority,
          timestamp: event.timestamp,
        },
      });
    }
  }

  private async startProcessing(): Promise<void> {
    setInterval(async () => {
      if (!this.isProcessing && this.processingQueue.length > 0) {
        await this.processBatch();
      }
    }, this.config.processingInterval);
  }

  private async processBatch(): Promise<void> {
    if (this.isProcessing) return;
    
    this.isProcessing = true;
    
    try {
      const batch = this.processingQueue.splice(0, this.config.batchSize);
      
      for (const event of batch) {
        await this.processEvent(event);
      }
    } catch (error) {
      console.error('Pipeline processing error:', error);
      
      // Emit error notification
      this.io.emit('pipeline_error', {
        type: 'PROCESSING_ERROR',
        error: error.message,
        timestamp: new Date(),
      });
    } finally {
      this.isProcessing = false;
    }
  }

  private async processEvent(event: PipelineEvent): Promise<void> {
    try {
      switch (event.type) {
        case 'SHIPMENT':
          await this.processShipmentEvent(event);
          break;
        case 'EVENT':
          await this.processTrackingEvent(event);
          break;
        case 'ALERT':
          await this.processAlertEvent(event);
          break;
        case 'DECISION':
          await this.processDecisionEvent(event);
          break;
      }

      // Emit success notification
      this.io.emit('pipeline_processed', {
        type: 'EVENT_PROCESSED',
        eventId: event.id,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error(`Error processing event ${event.id}:`, error);
      
      // Retry logic
      if (event.priority === 'HIGH' || event.priority === 'CRITICAL') {
        await this.retryEvent(event);
      }
    }
  }

  private async processShipmentEvent(event: PipelineEvent): Promise<void> {
    const { data } = event;
    
    // Perform AI-powered risk assessment
    if (this.config.aiAnalysisEnabled) {
      const riskAssessment = await this.performAIAnalysis(data);
      
      // Update shipment with risk assessment
      await db.shipment.update({
        where: { shipmentId: data.shipmentId },
        data: {
          ananseRiskScore: riskAssessment.score,
          verdict: riskAssessment.verdict,
          status: 'ASSESSED',
        },
      });

      // Create risk assessment record
      await db.riskAssessment.create({
        data: {
          shipmentId: data.shipmentId,
          ananseRiskScore: riskAssessment.score,
          verdict: riskAssessment.verdict,
          primaryReasons: riskAssessment.reasons,
          moduleResults: riskAssessment.details,
          recommendation: riskAssessment.recommendation,
        },
      });

      // Trigger alerts if high risk
      if (riskAssessment.score >= 70) {
        await this.createRiskAlert(data.shipmentId, riskAssessment);
      }
    }

    // Trigger fraud detection
    await this.runFraudDetection(data);
  }

  private async processTrackingEvent(event: PipelineEvent): Promise<void> {
    const { data } = event;
    
    // Find shipment
    const shipment = await db.shipment.findFirst({
      where: { shipmentId: data.shipmentId },
    });

    if (!shipment) {
      throw new Error(`Shipment not found: ${data.shipmentId}`);
    }

    // Create event record
    await db.event.create({
      data: {
        source: data.source,
        type: data.eventType,
        payload: data.payload,
        timestamp: new Date(data.timestamp),
        shipmentId: shipment.id,
      },
    });

    // Update shipment status based on event
    await this.updateShipmentStatus(shipment.id, data.eventType);

    // Trigger real-time monitoring
    await this.monitorShipmentActivity(shipment.id, data);
  }

  private async processAlertEvent(event: PipelineEvent): Promise<void> {
    const { data } = event;
    
    // Create alert record
    await db.alert.create({
      data: {
        type: data.type,
        title: data.title,
        message: data.message,
        severity: data.severity,
        shipmentId: data.shipmentId,
        metadata: data.metadata,
      },
    });

    // Emit real-time alert
    this.io.emit('new_alert', {
      type: data.type,
      title: data.title,
      message: data.message,
      severity: data.severity,
      timestamp: new Date(),
    });
  }

  private async processDecisionEvent(event: PipelineEvent): Promise<void> {
    const { data } = event;
    
    // Create decision record
    await db.decision.create({
      data: {
        shipmentId: data.shipmentId,
        type: data.decisionType,
        verdict: data.verdict,
        reason: data.reason,
        justification: data.justification,
        reviewerId: data.reviewerId,
      },
    });

    // Update shipment status
    await db.shipment.update({
      where: { id: data.shipmentId },
      data: { 
        verdict: data.verdict,
        status: this.mapVerdictToStatus(data.verdict),
      },
    });

    // Emit decision notification
    this.io.emit('decision_made', {
      shipmentId: data.shipmentId,
      verdict: data.verdict,
      decisionType: data.decisionType,
      timestamp: new Date(),
    });
  }

  private async performAIAnalysis(shipmentData: any): Promise<any> {
    try {
      const zai = await ZAI.create();
      
      const completion = await zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: `You are an expert customs risk assessment AI. Analyze the provided shipment data and calculate a risk score between 0 and 100.
            
            Consider these factors:
            1. Consignee trustworthiness and history
            2. Route risk and port security
            3. HS code sensitivity and compliance
            4. Payment patterns and financial risk
            5. Document authenticity and completeness
            6. Historical patterns and anomalies
            
            Provide a structured response with:
            - Risk score (0-100)
            - Verdict (RELEASE, INSPECT, BLOCKED, FROZEN)
            - Primary risk factors
            - Detailed analysis
            - Recommendation`,
          },
          {
            role: 'user',
            content: JSON.stringify(shipmentData),
          },
        ],
      });

      const response = completion.choices[0]?.message?.content;
      
      // Parse the AI response (in production, use structured responses)
      return this.parseAIResponse(response);
    } catch (error) {
      console.error('AI analysis error:', error);
      return {
        score: 50,
        verdict: 'INSPECT',
        reasons: ['AI analysis failed - default risk assessment'],
        details: { error: error.message },
        recommendation: 'Manual review required',
      };
    }
  }

  private parseAIResponse(response: string): any {
    // Simple parsing - in production, use structured AI responses
    const scoreMatch = response.match(/risk score[:\s]+(\d+)/i);
    const score = scoreMatch ? parseInt(scoreMatch[1]) : 50;
    
    let verdict = 'INSPECT';
    if (score < 30) verdict = 'RELEASE';
    else if (score < 70) verdict = 'INSPECT';
    else if (score < 90) verdict = 'BLOCKED';
    else verdict = 'FROZEN';
    
    return {
      score,
      verdict,
      reasons: ['AI risk assessment'],
      details: { aiResponse: response },
      recommendation: `Risk score: ${score}/100 - ${verdict}`,
    };
  }

  private async runFraudDetection(shipmentData: any): Promise<void> {
    // Implement fraud detection algorithms
    const fraudIndicators = await this.detectFraudPatterns(shipmentData);
    
    if (fraudIndicators.length > 0) {
      await this.createFraudAlert(shipmentData.shipmentId, fraudIndicators);
    }
  }

  private async detectFraudPatterns(shipmentData: any): Promise<string[]> {
    const indicators: string[] = [];
    
    // Check for suspicious patterns
    if (shipmentData.hsCodes) {
      const totalValue = shipmentData.hsCodes.reduce((sum: number, hs: any) => sum + hs.value, 0);
      const avgValue = totalValue / shipmentData.hsCodes.length;
      
      // Check for unusually low values
      if (avgValue < 100) {
        indicators.push('Unusually low declared values');
      }
      
      // Check for high-value shipments with minimal documentation
      if (totalValue > 100000 && (!shipmentData.documents || shipmentData.documents.length < 3)) {
        indicators.push('High-value shipment with insufficient documentation');
      }
    }
    
    // Check route risk
    const highRiskRoutes = [
      { from: 'CNSHA', to: 'USNYC' },
      { from: 'SGSIN', to: 'DEHAM' },
    ];
    
    const isHighRiskRoute = highRiskRoutes.some(route => 
      shipmentData.portOfLoading === route.from && 
      shipmentData.portOfDischarge === route.to
    );
    
    if (isHighRiskRoute) {
      indicators.push('High-risk shipping route');
    }
    
    return indicators;
  }

  private async createRiskAlert(shipmentId: string, riskAssessment: any): Promise<void> {
    await db.alert.create({
      data: {
        type: riskAssessment.score >= 90 ? 'RISK_CRITICAL' : 'RISK_HIGH',
        title: 'High Risk Shipment Detected',
        message: `Shipment ${shipmentId} has high risk score: ${riskAssessment.score}`,
        severity: riskAssessment.score >= 90 ? 'CRITICAL' : 'HIGH',
        shipmentId,
        metadata: {
          riskScore: riskAssessment.score,
          verdict: riskAssessment.verdict,
          reasons: riskAssessment.reasons,
        },
      },
    });
  }

  private async createFraudAlert(shipmentId: string, indicators: string[]): Promise<void> {
    await db.alert.create({
      data: {
        type: 'COLLUSION_DETECTED',
        title: 'Potential Fraud Detected',
        message: `Suspicious patterns detected in shipment ${shipmentId}`,
        severity: 'HIGH',
        shipmentId,
        metadata: {
          indicators,
        },
      },
    });
  }

  private async updateShipmentStatus(shipmentId: string, eventType: string): Promise<void> {
    const statusMap: { [key: string]: any } = {
      'ARRIVAL': 'PROCESSING',
      'INSPECTION': 'INSPECTED',
      'RELEASE': 'RELEASED',
      'BLOCK': 'BLOCKED',
    };
    
    const newStatus = statusMap[eventType];
    if (newStatus) {
      await db.shipment.update({
        where: { id: shipmentId },
        data: { status: newStatus },
      });
    }
  }

  private async monitorShipmentActivity(shipmentId: string, eventData: any): Promise<void> {
    // Implement real-time monitoring logic
    // This could include anomaly detection, pattern analysis, etc.
    
    // Emit monitoring data
    this.io.emit('shipment_activity', {
      shipmentId,
      eventType: eventData.eventType,
      timestamp: new Date(),
      data: eventData,
    });
  }

  private mapVerdictToStatus(verdict: string): any {
    const statusMap: { [key: string]: any } = {
      'RELEASE': 'RELEASED',
      'INSPECT': 'PROCESSING',
      'BLOCKED': 'BLOCKED',
      'FROZEN': 'FROZEN',
    };
    
    return statusMap[verdict] || 'PROCESSING';
  }

  private async retryEvent(event: PipelineEvent): Promise<void> {
    // Implement retry logic with exponential backoff
    const retryDelay = Math.pow(2, this.config.retryAttempts) * 1000;
    
    setTimeout(async () => {
      try {
        await this.processEvent(event);
      } catch (error) {
        console.error(`Retry failed for event ${event.id}:`, error);
      }
    }, retryDelay);
  }

  // Public methods for pipeline management
  getQueueStatus(): any {
    return {
      queueLength: this.processingQueue.length,
      isProcessing: this.isProcessing,
      config: this.config,
    };
  }

  updateConfig(newConfig: Partial<PipelineConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  async getProcessingStats(): Promise<any> {
    // Get processing statistics from database
    const stats = await db.$queryRaw`
      SELECT 
        COUNT(*) as total_events,
        COUNT(CASE WHEN type = 'SHIPMENT' THEN 1 END) as shipments,
        COUNT(CASE WHEN type = 'EVENT' THEN 1 END) as events,
        COUNT(CASE WHEN type = 'ALERT' THEN 1 END) as alerts,
        COUNT(CASE WHEN type = 'DECISION' THEN 1 END) as decisions,
        MAX(timestamp) as last_processed
      FROM events
    `;
    
    return stats;
  }
}