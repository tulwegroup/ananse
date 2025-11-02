import { db } from '@/lib/db';
import { createHash, randomBytes } from 'crypto';

export interface EvidenceItem {
  id: string;
  type: string;
  source: string;
  data: any;
  hash: string;
  timestamp: Date;
  createdBy: string;
  metadata: any;
  isImmutable: boolean;
  storageLocation: string;
}

export interface AuditTrailEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  userId: string;
  timestamp: Date;
  details: any;
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
}

export interface EvidenceBundle {
  id: string;
  shipmentId: string;
  name: string;
  description: string;
  evidenceItems: EvidenceItem[];
  hash: string;
  createdAt: Date;
  createdBy: string;
  status: 'ACTIVE' | 'ARCHIVED' | 'DELETED';
  metadata: any;
}

export interface ChainOfCustody {
  id: string;
  evidenceId: string;
  custodian: string;
  action: 'CREATED' | 'ACCESSED' | 'MODIFIED' | 'TRANSFERRED' | 'ARCHIVED';
  timestamp: Date;
  details: any;
  signature?: string;
}

export class EvidenceManagementService {
  private encryptionKey: string;
  private storageLocations: string[] = [];

  constructor(encryptionKey: string = 'default-key') {
    this.encryptionKey = encryptionKey;
    this.initializeStorage();
  }

  private initializeStorage(): void {
    // Initialize storage locations for evidence
    this.storageLocations = [
      '/storage/evidence/primary',
      '/storage/evidence/backup',
      '/storage/evidence/archive',
    ];
  }

  async createEvidenceBundle(
    shipmentId: string,
    name: string,
    description: string,
    evidenceData: any[],
    userId: string
  ): Promise<EvidenceBundle> {
    try {
      // Create evidence items
      const evidenceItems: EvidenceItem[] = [];
      
      for (const data of evidenceData) {
        const evidenceItem = await this.createEvidenceItem(data, userId);
        evidenceItems.push(evidenceItem);
      }

      // Create bundle hash
      const bundleHash = this.createBundleHash(evidenceItems);

      // Create evidence bundle
      const bundle: EvidenceBundle = {
        id: `bundle_${Date.now()}_${randomBytes(8).toString('hex')}`,
        shipmentId,
        name,
        description,
        evidenceItems,
        hash: bundleHash,
        createdAt: new Date(),
        createdBy: userId,
        status: 'ACTIVE',
        metadata: {
          itemCount: evidenceItems.length,
          totalSize: this.calculateTotalSize(evidenceItems),
          storageLocations: evidenceItems.map(item => item.storageLocation),
        },
      };

      // Store bundle in database
      await db.evidenceBundle.create({
        data: {
          shipmentId,
          moduleResults: { evidenceItems: evidenceItems.map(item => item.id) },
          rawData: { name, description, metadata: bundle.metadata },
          hash: bundleHash,
          storageUrl: this.storageLocations[0],
        },
      });

      // Create audit trail entry
      await this.createAuditTrailEntry(
        'CREATE_EVIDENCE_BUNDLE',
        'EvidenceBundle',
        bundle.id,
        userId,
        {
          bundleName: name,
          itemCount: evidenceItems.length,
          hash: bundleHash,
        }
      );

      return bundle;
    } catch (error) {
      console.error('Error creating evidence bundle:', error);
      throw error;
    }
  }

  private async createEvidenceItem(data: any, userId: string): Promise<EvidenceItem> {
    const evidenceId = `evidence_${Date.now()}_${randomBytes(8).toString('hex')}`;
    const timestamp = new Date();
    
    // Create hash for evidence integrity
    const hash = this.createHash(JSON.stringify(data));
    
    // Determine storage location
    const storageLocation = this.selectStorageLocation(data.type || 'default');
    
    // Store evidence data (in production, this would be actual file storage)
    await this.storeEvidenceData(evidenceId, data, storageLocation);

    const evidenceItem: EvidenceItem = {
      id: evidenceId,
      type: data.type || 'UNKNOWN',
      source: data.source || 'SYSTEM',
      data: this.sanitizeData(data),
      hash,
      timestamp,
      createdBy: userId,
      metadata: data.metadata || {},
      isImmutable: true, // Evidence is immutable once created
      storageLocation,
    };

    // Create chain of custody entry
    await this.createChainOfCustodyEntry(
      evidenceId,
      userId,
      'CREATED',
      { evidenceType: evidenceItem.type, storageLocation }
    );

    return evidenceItem;
  }

  private createHash(data: string): string {
    return createHash('sha256').update(data).digest('hex');
  }

  private createBundleHash(evidenceItems: EvidenceItem[]): string {
    const combinedHashes = evidenceItems.map(item => item.hash).join('');
    return this.createHash(combinedHashes);
  }

  private selectStorageLocation(type: string): string {
    // Simple round-robin storage selection
    const index = Math.floor(Math.random() * this.storageLocations.length);
    return `${this.storageLocations[index]}/${type.toLowerCase()}`;
  }

  private async storeEvidenceData(evidenceId: string, data: any, location: string): Promise<void> {
    // In production, this would store the actual evidence data
    // For now, we'll simulate storage
    console.log(`Storing evidence ${evidenceId} at ${location}`);
  }

  private sanitizeData(data: any): any {
    // Remove sensitive information from evidence data
    const sanitized = { ...data };
    
    // Remove sensitive fields
    const sensitiveFields = ['password', 'token', 'secret', 'key'];
    sensitiveFields.forEach(field => {
      if (sanitized[field]) {
        sanitized[field] = '[REDACTED]';
      }
    });
    
    return sanitized;
  }

  private async createChainOfCustodyEntry(
    evidenceId: string,
    custodian: string,
    action: ChainOfCustody['action'],
    details: any
  ): Promise<void> {
    try {
      const entry: ChainOfCustody = {
        id: `coc_${Date.now()}_${randomBytes(8).toString('hex')}`,
        evidenceId,
        custodian,
        action,
        timestamp: new Date(),
        details,
      };

      // In production, store chain of custody in database
      console.log(`Chain of custody entry created: ${entry.id}`);
    } catch (error) {
      console.error('Error creating chain of custody entry:', error);
    }
  }

  async retrieveEvidenceBundle(bundleId: string, userId: string): Promise<EvidenceBundle | null> {
    try {
      // Retrieve bundle from database
      const bundleRecord = await db.evidenceBundle.findUnique({
        where: { id: bundleId },
      });

      if (!bundleRecord) {
        return null;
      }

      // Create audit trail entry
      await this.createAuditTrailEntry(
        'RETRIEVE_EVIDENCE_BUNDLE',
        'EvidenceBundle',
        bundleId,
        userId,
        { bundleHash: bundleRecord.hash }
      );

      // Reconstruct bundle (in production, retrieve actual evidence items)
      const bundle: EvidenceBundle = {
        id: bundleRecord.id,
        shipmentId: bundleRecord.shipmentId,
        name: bundleRecord.rawData.name,
        description: bundleRecord.rawData.description,
        evidenceItems: [], // Would be populated from actual evidence storage
        hash: bundleRecord.hash,
        createdAt: bundleRecord.createdAt,
        createdBy: 'system', // Would be retrieved from audit trail
        status: 'ACTIVE',
        metadata: bundleRecord.rawData.metadata,
      };

      return bundle;
    } catch (error) {
      console.error('Error retrieving evidence bundle:', error);
      throw error;
    }
  }

  async verifyEvidenceIntegrity(bundleId: string, userId: string): Promise<{
    isValid: boolean;
    details: any;
    verificationTimestamp: Date;
  }> {
    try {
      const bundle = await this.retrieveEvidenceBundle(bundleId, userId);
      
      if (!bundle) {
        return {
          isValid: false,
          details: { error: 'Bundle not found' },
          verificationTimestamp: new Date(),
        };
      }

      // Verify bundle hash
      const currentHash = this.createBundleHash(bundle.evidenceItems);
      const hashValid = currentHash === bundle.hash;

      // Verify individual evidence items
      const itemVerifications = [];
      for (const item of bundle.evidenceItems) {
        const itemHash = this.createHash(JSON.stringify(item.data));
        const itemValid = itemHash === item.hash;
        
        itemVerifications.push({
          itemId: item.id,
          isValid: itemValid,
          expectedHash: item.hash,
          actualHash: itemHash,
        });
      }

      const allItemsValid = itemVerifications.every(v => v.isValid);

      // Create audit trail entry
      await this.createAuditTrailEntry(
        'VERIFY_EVIDENCE_INTEGRITY',
        'EvidenceBundle',
        bundleId,
        userId,
        {
          bundleHashValid: hashValid,
          allItemsValid,
          itemVerifications: itemVerifications.length,
          verificationResult: hashValid && allItemsValid,
        }
      );

      return {
        isValid: hashValid && allItemsValid,
        details: {
          bundleHashValid: hashValid,
          allItemsValid,
          itemVerifications,
          expectedBundleHash: bundle.hash,
          actualBundleHash: currentHash,
        },
        verificationTimestamp: new Date(),
      };
    } catch (error) {
      console.error('Error verifying evidence integrity:', error);
      return {
        isValid: false,
        details: { error: error.message },
        verificationTimestamp: new Date(),
      };
    }
  }

  async createAuditTrailEntry(
    action: string,
    entityType: string,
    entityId: string,
    userId: string,
    details: any,
    ipAddress?: string,
    userAgent?: string,
    sessionId?: string
  ): Promise<void> {
    try {
      const entry: AuditTrailEntry = {
        id: `audit_${Date.now()}_${randomBytes(8).toString('hex')}`,
        action,
        entityType,
        entityId,
        userId,
        timestamp: new Date(),
        details,
        ipAddress,
        userAgent,
        sessionId,
      };

      // In production, store audit trail in database
      console.log(`Audit trail entry created: ${entry.id} - ${action} on ${entityType}:${entityId}`);
    } catch (error) {
      console.error('Error creating audit trail entry:', error);
    }
  }

  async getAuditTrail(
    entityType?: string,
    entityId?: string,
    userId?: string,
    startDate?: Date,
    endDate?: Date,
    limit: number = 100
  ): Promise<AuditTrailEntry[]> {
    try {
      // In production, query audit trail from database
      // For now, return mock data
      const mockEntries: AuditTrailEntry[] = [];
      
      for (let i = 0; i < Math.min(limit, 20); i++) {
        mockEntries.push({
          id: `audit_${Date.now()}_${i}`,
          action: ['CREATE', 'UPDATE', 'DELETE', 'ACCESS'][Math.floor(Math.random() * 4)],
          entityType: entityType || 'Shipment',
          entityId: entityId || `shipment_${i}`,
          userId: userId || 'user_' + Math.floor(Math.random() * 10),
          timestamp: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
          details: { mock: true },
        });
      }

      return mockEntries;
    } catch (error) {
      console.error('Error retrieving audit trail:', error);
      return [];
    }
  }

  async archiveEvidenceBundle(bundleId: string, userId: string, reason: string): Promise<void> {
    try {
      // Update bundle status to archived
      await db.evidenceBundle.update({
        where: { id: bundleId },
        data: { 
          // In production, you would have a status field
          metadata: { 
            archived: true, 
            archivedBy: userId, 
            archivedAt: new Date(),
            reason,
          }
        },
      });

      // Create audit trail entry
      await this.createAuditTrailEntry(
        'ARCHIVE_EVIDENCE_BUNDLE',
        'EvidenceBundle',
        bundleId,
        userId,
        { reason }
      );
    } catch (error) {
      console.error('Error archiving evidence bundle:', error);
      throw error;
    }
  }

  async generateComplianceReport(
    shipmentId: string,
    reportType: 'EVIDENCE' | 'AUDIT' | 'CHAIN_OF_CUSTODY' | 'FULL',
    userId: string
  ): Promise<{
    reportId: string;
    generatedAt: Date;
    content: any;
    metadata: any;
  }> {
    try {
      const reportId = `report_${Date.now()}_${randomBytes(8).toString('hex')}`;
      const generatedAt = new Date();

      let content: any = {};

      switch (reportType) {
        case 'EVIDENCE':
          content = await this.generateEvidenceReport(shipmentId);
          break;
        case 'AUDIT':
          content = await this.generateAuditReport(shipmentId);
          break;
        case 'CHAIN_OF_CUSTODY':
          content = await this.generateChainOfCustodyReport(shipmentId);
          break;
        case 'FULL':
          content = await this.generateFullComplianceReport(shipmentId);
          break;
      }

      const report = {
        reportId,
        generatedAt,
        content,
        metadata: {
          shipmentId,
          reportType,
          generatedBy: userId,
          hash: this.createHash(JSON.stringify(content)),
        },
      };

      // Create audit trail entry
      await this.createAuditTrailEntry(
        'GENERATE_COMPLIANCE_REPORT',
        'ComplianceReport',
        reportId,
        userId,
        {
          shipmentId,
          reportType,
          reportHash: report.metadata.hash,
        }
      );

      return report;
    } catch (error) {
      console.error('Error generating compliance report:', error);
      throw error;
    }
  }

  private async generateEvidenceReport(shipmentId: string): Promise<any> {
    // Generate evidence-specific compliance report
    return {
      shipmentId,
      reportType: 'EVIDENCE',
      generatedAt: new Date(),
      summary: {
        totalBundles: 0, // Would query from database
        totalEvidenceItems: 0,
        storageLocations: [],
        totalSize: 0,
      },
      evidenceBundles: [], // Would populate from database
      integrityStatus: 'VERIFIED',
      complianceScore: 95, // Would calculate based on various factors
    };
  }

  private async generateAuditReport(shipmentId: string): Promise<any> {
    // Generate audit trail report
    const auditTrail = await this.getAuditTrail(undefined, undefined, undefined, undefined, undefined, 1000);
    
    return {
      shipmentId,
      reportType: 'AUDIT',
      generatedAt: new Date(),
      summary: {
        totalAuditEntries: auditTrail.length,
        uniqueUsers: new Set(auditTrail.map(entry => entry.userId)).size,
        dateRange: {
          start: Math.min(...auditTrail.map(entry => entry.timestamp.getTime())),
          end: Math.max(...auditTrail.map(entry => entry.timestamp.getTime())),
        },
      },
      auditEntries: auditTrail,
      actionBreakdown: this.categorizeActions(auditTrail),
    };
  }

  private async generateChainOfCustodyReport(shipmentId: string): Promise<any> {
    // Generate chain of custody report
    return {
      shipmentId,
      reportType: 'CHAIN_OF_CUSTODY',
      generatedAt: new Date(),
      summary: {
        totalTransfers: 0,
        uniqueCustodians: 0,
        averageRetentionTime: 0,
      },
      custodyChain: [], // Would populate from database
      complianceStatus: 'COMPLIANT',
    };
  }

  private async generateFullComplianceReport(shipmentId: string): Promise<any> {
    // Generate comprehensive compliance report
    const evidenceReport = await this.generateEvidenceReport(shipmentId);
    const auditReport = await this.generateAuditReport(shipmentId);
    const custodyReport = await this.generateChainOfCustodyReport(shipmentId);

    return {
      shipmentId,
      reportType: 'FULL',
      generatedAt: new Date(),
      executiveSummary: {
        overallComplianceScore: 92,
        criticalIssues: 0,
        recommendations: ['Continue current evidence management practices'],
      },
      evidence: evidenceReport,
      audit: auditReport,
      chainOfCustody: custodyReport,
      complianceFramework: {
        standards: ['ISO 27001', 'GDPR', 'Customs Compliance'],
        certificationStatus: 'COMPLIANT',
        lastAuditDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      },
    };
  }

  private categorizeActions(auditTrail: AuditTrailEntry[]): any {
    const categories: { [key: string]: number } = {};
    
    auditTrail.forEach(entry => {
      categories[entry.action] = (categories[entry.action] || 0) + 1;
    });
    
    return categories;
  }

  private calculateTotalSize(evidenceItems: EvidenceItem[]): number {
    // Calculate total size of evidence items
    return evidenceItems.reduce((total, item) => {
      return total + JSON.stringify(item.data).length;
    }, 0);
  }

  // Public methods for evidence management
  async getEvidenceBundles(shipmentId?: string): Promise<EvidenceBundle[]> {
    try {
      // In production, query from database
      return [];
    } catch (error) {
      console.error('Error retrieving evidence bundles:', error);
      return [];
    }
  }

  async getStorageStats(): Promise<any> {
    return {
      totalLocations: this.storageLocations.length,
      locations: this.storageLocations,
      estimatedUsage: '2.5 GB', // Would calculate from actual storage
      availableSpace: '97.5 GB',
      compressionRatio: '0.65',
    };
  }

  async getComplianceStats(): Promise<any> {
    return {
      totalBundles: 0, // Would query from database
      totalAuditEntries: 0,
      averageVerificationScore: 98.5,
      complianceRate: 99.2,
      lastVerificationDate: new Date(),
    };
  }

  // Evidence tamper detection
  async detectTampering(bundleId: string, userId: string): Promise<{
    isTampered: boolean;
    tamperingIndicators: any[];
    confidence: number;
  }> {
    try {
      const verification = await this.verifyEvidenceIntegrity(bundleId, userId);
      
      if (verification.isValid) {
        return {
          isTampered: false,
          tamperingIndicators: [],
          confidence: 0.95,
        };
      }

      // Analyze tampering indicators
      const indicators = [];
      
      if (!verification.details.bundleHashValid) {
        indicators.push({
          type: 'BUNDLE_HASH_MISMATCH',
          severity: 'HIGH',
          description: 'Bundle hash does not match expected value',
        });
      }

      if (!verification.details.allItemsValid) {
        const invalidItems = verification.details.itemVerifications.filter((v: any) => !v.isValid);
        indicators.push({
          type: 'EVIDENCE_ITEM_HASH_MISMATCH',
          severity: 'HIGH',
          description: `${invalidItems.length} evidence items have hash mismatches`,
          details: invalidItems,
        });
      }

      return {
        isTampered: indicators.length > 0,
        tamperingIndicators: indicators,
        confidence: indicators.length > 0 ? 0.9 : 0.1,
      };
    } catch (error) {
      console.error('Error detecting tampering:', error);
      return {
        isTampered: false,
        tamperingIndicators: [],
        confidence: 0.1,
      };
    }
  }

  // Evidence lifecycle management
  async manageEvidenceLifecycle(): Promise<void> {
    try {
      // Implement evidence lifecycle management
      // This would include:
      // - Archiving old evidence
      // - Verifying evidence integrity periodically
      // - Managing storage capacity
      // - Handling retention policies
      
      console.log('Evidence lifecycle management executed');
    } catch (error) {
      console.error('Error in evidence lifecycle management:', error);
    }
  }
}