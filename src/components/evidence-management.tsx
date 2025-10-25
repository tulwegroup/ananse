'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { ScrollArea } from '@/components/ui/scroll-area'
import { 
  FileText, 
  Download, 
  Eye, 
  Shield, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  Hash,
  User,
  Calendar,
  Image,
  FileCheck,
  Link,
  Lock
} from 'lucide-react'

interface EvidenceItem {
  id: string
  type: 'document' | 'image' | 'model_output' | 'audit_log'
  name: string
  description: string
  url?: string
  hash: string
  timestamp: string
  size: number
  verified: boolean
}

interface AuditEntry {
  id: string
  timestamp: string
  action: string
  actor: string
  role: string
  details: string
  evidenceId: string
  signature: string
  previousHash: string
}

interface EvidenceManagementProps {
  shipmentId: string
  evidenceId: string
}

export function EvidenceManagement({ shipmentId, evidenceId }: EvidenceManagementProps) {
  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceItem | null>(null)

  // Mock data
  const evidenceItems: EvidenceItem[] = [
    {
      id: '1',
      type: 'document',
      name: 'Commercial Invoice',
      description: 'Original commercial invoice from supplier',
      url: '/evidence/invoice_001.pdf',
      hash: 'sha256:a1b2c3d4e5f6...',
      timestamp: '2025-06-23T10:30:00Z',
      size: 245760,
      verified: true
    },
    {
      id: '2',
      type: 'image',
      name: 'Container X-Ray Scan',
      description: 'X-ray image of container contents',
      url: '/evidence/xray_001.jpg',
      hash: 'sha256:f6e5d4c3b2a1...',
      timestamp: '2025-06-23T11:15:00Z',
      size: 1048576,
      verified: true
    },
    {
      id: '3',
      type: 'model_output',
      name: 'Valuation Analysis',
      description: 'AI model valuation analysis results',
      url: '/evidence/valuation_001.json',
      hash: 'sha256:b2a1c3d4e5f6...',
      timestamp: '2025-06-23T11:45:00Z',
      size: 8192,
      verified: true
    },
    {
      id: '4',
      type: 'document',
      name: 'Bill of Lading',
      description: 'Original bill of lading document',
      url: '/evidence/bol_001.pdf',
      hash: 'sha256:c3d4e5f6a1b2...',
      timestamp: '2025-06-23T12:00:00Z',
      size: 163840,
      verified: true
    },
    {
      id: '5',
      type: 'model_output',
      name: 'Graph Analysis Results',
      description: 'Network graph analysis for collusion detection',
      url: '/evidence/graph_001.json',
      hash: 'sha256:d4e5f6a1b2c3...',
      timestamp: '2025-06-23T12:30:00Z',
      size: 12288,
      verified: true
    }
  ]

  const auditTrail: AuditEntry[] = [
    {
      id: '1',
      timestamp: '2025-06-23T10:00:00Z',
      action: 'Shipment Received',
      actor: 'ICUMS System',
      role: 'system',
      details: 'Initial shipment declaration received from ICUMS',
      evidenceId: evidenceId,
      signature: 'sig:abc123...',
      previousHash: 'genesis'
    },
    {
      id: '2',
      timestamp: '2025-06-23T10:30:00Z',
      action: 'Document Verification',
      actor: 'DocAgent',
      role: 'ai_agent',
      details: 'Commercial invoice processed and verified',
      evidenceId: evidenceId,
      signature: 'sig:def456...',
      previousHash: 'hash:abc123...'
    },
    {
      id: '3',
      timestamp: '2025-06-23T11:15:00Z',
      action: 'Image Analysis',
      actor: 'ImageAgent',
      role: 'ai_agent',
      details: 'Container x-ray scan analyzed for weight consistency',
      evidenceId: evidenceId,
      signature: 'sig:ghi789...',
      previousHash: 'hash:def456...'
    },
    {
      id: '4',
      timestamp: '2025-06-23T11:45:00Z',
      action: 'Valuation Check',
      actor: 'ValuationAgent',
      role: 'ai_agent',
      details: 'Invoice value compared to market benchmarks',
      evidenceId: evidenceId,
      signature: 'sig:jkl012...',
      previousHash: 'hash:ghi789...'
    },
    {
      id: '5',
      timestamp: '2025-06-23T12:00:00Z',
      action: 'Risk Score Calculated',
      actor: 'HeavyLifter',
      role: 'orchestrator',
      details: 'Final risk score of 87.3 calculated, BLOCK verdict issued',
      evidenceId: evidenceId,
      signature: 'sig:mno345...',
      previousHash: 'hash:jkl012...'
    },
    {
      id: '6',
      timestamp: '2025-06-23T12:30:00Z',
      action: 'Decision Pushed to ICUMS',
      actor: 'HeavyLifter',
      role: 'orchestrator',
      details: 'Block decision sent to ICUMS RM module',
      evidenceId: evidenceId,
      signature: 'sig:pqr678...',
      previousHash: 'hash:mno345...'
    }
  ]

  const getEvidenceIcon = (type: string) => {
    switch (type) {
      case 'document': return <FileText className="h-4 w-4" />
      case 'image': return <Image className="h-4 w-4" />
      case 'model_output': return <FileCheck className="h-4 w-4" />
      case 'audit_log': return <Shield className="h-4 w-4" />
      default: return <FileText className="h-4 w-4" />
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString()
  }

  return (
    <div className="space-y-6">
      {/* Evidence Bundle Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Evidence Bundle
            <Badge variant="secondary" className="flex items-center space-x-1">
              <Lock className="h-3 w-3" />
              <span>Immutable</span>
            </Badge>
          </CardTitle>
          <CardDescription>
            Tamper-proof evidence collection for shipment {shipmentId}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Evidence ID:</span>
              <p className="font-mono">{evidenceId}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Total Items:</span>
              <p className="font-medium">{evidenceItems.length}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Total Size:</span>
              <p className="font-medium">
                {formatFileSize(evidenceItems.reduce((acc, item) => acc + item.size, 0))}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Created:</span>
              <p className="font-medium">{formatTimestamp(auditTrail[0].timestamp)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Evidence Management Tabs */}
      <Tabs defaultValue="evidence" className="space-y-4">
        <TabsList>
          <TabsTrigger value="evidence">Evidence Items</TabsTrigger>
          <TabsTrigger value="audit">Audit Trail</TabsTrigger>
          <TabsTrigger value="blockchain">Blockchain Hash</TabsTrigger>
        </TabsList>

        <TabsContent value="evidence" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Evidence List */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Evidence Items</CardTitle>
                  <CardDescription>All collected evidence for this shipment</CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-96">
                    <div className="space-y-3">
                      {evidenceItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                          onClick={() => setSelectedEvidence(item)}
                        >
                          <div className="flex items-center space-x-3">
                            {getEvidenceIcon(item.type)}
                            <div>
                              <p className="font-medium">{item.name}</p>
                              <p className="text-sm text-muted-foreground">{item.description}</p>
                              <div className="flex items-center space-x-2 mt-1">
                                <span className="text-xs text-muted-foreground">
                                  {formatFileSize(item.size)}
                                </span>
                                <span className="text-xs text-muted-foreground">•</span>
                                <span className="text-xs text-muted-foreground">
                                  {formatTimestamp(item.timestamp)}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            {item.verified && (
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            )}
                            <Button size="sm" variant="outline">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>

            {/* Evidence Details */}
            <div className="lg:col-span-1">
              {selectedEvidence ? (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      {getEvidenceIcon(selectedEvidence.type)}
                      <span>Evidence Details</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <label className="text-sm font-medium">Name</label>
                      <p className="text-sm text-muted-foreground">{selectedEvidence.name}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Description</label>
                      <p className="text-sm text-muted-foreground">{selectedEvidence.description}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Type</label>
                      <p className="text-sm text-muted-foreground capitalize">{selectedEvidence.type}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Size</label>
                      <p className="text-sm text-muted-foreground">{formatFileSize(selectedEvidence.size)}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Added</label>
                      <p className="text-sm text-muted-foreground">
                        {formatTimestamp(selectedEvidence.timestamp)}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">SHA-256 Hash</label>
                      <p className="text-xs font-mono text-muted-foreground break-all">
                        {selectedEvidence.hash}
                      </p>
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" className="flex-1">
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                      <Button size="sm" variant="outline" className="flex-1">
                        <Eye className="h-4 w-4 mr-2" />
                        Preview
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="flex items-center justify-center h-64">
                    <div className="text-center text-muted-foreground">
                      <FileText className="h-12 w-12 mx-auto mb-4" />
                      <p>Select evidence to view details</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="audit">
          <Card>
            <CardHeader>
              <CardTitle>Immutable Audit Trail</CardTitle>
              <CardDescription>
                Complete audit log with cryptographic signatures and hash chaining
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-96">
                <div className="space-y-4">
                  {auditTrail.map((entry, index) => (
                    <div key={entry.id} className="flex items-start space-x-4 p-4 border rounded-lg">
                      <div className="flex-shrink-0 mt-1">
                        <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                          <span className="text-xs font-medium">{index + 1}</span>
                        </div>
                      </div>
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium">{entry.action}</h4>
                          <span className="text-sm text-muted-foreground">
                            {formatTimestamp(entry.timestamp)}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">{entry.details}</p>
                        <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                          <div className="flex items-center space-x-1">
                            <User className="h-3 w-3" />
                            <span>{entry.actor}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Shield className="h-3 w-3" />
                            <span>{entry.role}</span>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <Hash className="h-3 w-3" />
                            <span className="text-xs font-mono">
                              Signature: {entry.signature.substring(0, 20)}...
                            </span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Link className="h-3 w-3" />
                            <span className="text-xs font-mono">
                              Prev Hash: {entry.previousHash.substring(0, 20)}...
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="blockchain">
          <Card>
            <CardHeader>
              <CardTitle>Blockchain Verification</CardTitle>
              <CardDescription>
                Cryptographic proof of evidence integrity and immutability
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <Shield className="h-4 w-4" />
                <AlertTitle>Immutable Evidence</AlertTitle>
                <AlertDescription>
                  This evidence bundle is cryptographically secured and stored on an immutable ledger.
                  Any tampering would invalidate the entire chain.
                </AlertDescription>
              </Alert>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Bundle Hash</label>
                  <p className="text-xs font-mono text-muted-foreground break-all mt-1">
                    sha256:7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">Block Height</label>
                  <p className="text-sm text-muted-foreground mt-1">1,234,567</p>
                </div>
                <div>
                  <label className="text-sm font-medium">Transaction ID</label>
                  <p className="text-xs font-mono text-muted-foreground break-all mt-1">
                    0x1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">Timestamp</label>
                  <p className="text-sm text-muted-foreground mt-1">
                    {formatTimestamp(auditTrail[auditTrail.length - 1].timestamp)}
                  </p>
                </div>
              </div>

              <div className="flex space-x-2">
                <Button size="sm">
                  <Shield className="h-4 w-4 mr-2" />
                  Verify on Blockchain
                </Button>
                <Button size="sm" variant="outline">
                  <Download className="h-4 w-4 mr-2" />
                  Download Certificate
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}