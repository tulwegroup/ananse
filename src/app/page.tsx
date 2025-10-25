'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Progress } from '@/components/ui/progress'
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Eye,
  FileText,
  TrendingUp,
  Users,
  Ship,
  DollarSign,
  BarChart3,
  Bell,
  Search,
  Filter
} from 'lucide-react'
import { RiskScoreVisualization } from '@/components/risk-score-visualization'
import { EvidenceManagement } from '@/components/evidence-management'
import { DecisionManagement } from '@/components/decision-management'
import { NotificationSystem } from '@/components/notification-system'
import { AnalyticsDashboard } from '@/components/analytics-dashboard'

interface Shipment {
  id: string
  shipmentId: string
  blAwb: string
  riskScore: number
  verdict: 'RELEASE' | 'INSPECT' | 'BLOCKED' | 'FROZEN'
  primaryReasons: Array<{
    module: string
    reasonCode: string
    explanation: string
  }>
  consignee: {
    name: string
    country: string
  }
  portOfDischarge: string
  eta: string
  value: number
  status: 'processing' | 'completed' | 'pending'
}

interface SystemStats {
  totalProcessed: number
  blockedToday: number
  inspectedToday: number
  releasedToday: number
  averageRiskScore: number
  revenueProtected: number
}

export default function Home() {
  const [shipments, setShipments] = useState<Shipment[]>([])
  const [stats, setStats] = useState<SystemStats>({
    totalProcessed: 0,
    blockedToday: 0,
    inspectedToday: 0,
    releasedToday: 0,
    averageRiskScore: 0,
    revenueProtected: 0
  })
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Simulate real-time data
    const generateMockData = () => {
      const mockShipments: Shipment[] = [
        {
          id: '1',
          shipmentId: 'SHP-2025-001',
          blAwb: 'B/L-789012',
          riskScore: 87.3,
          verdict: 'BLOCKED',
          primaryReasons: [
            {
              module: 'ValuationAgent',
              reasonCode: 'VAL-50P',
              explanation: 'Invoice value 62% below market benchmark'
            },
            {
              module: 'GraphAgent',
              reasonCode: 'GNN-TRIAD',
              explanation: 'Repeated triadic pattern importer-forwarder-officer'
            }
          ],
          consignee: {
            name: 'Ghana Trading Co.',
            country: 'GH'
          },
          portOfDischarge: 'Tema',
          eta: '2025-06-23T08:00:00Z',
          value: 10000,
          status: 'completed'
        },
        {
          id: '2',
          shipmentId: 'SHP-2025-002',
          blAwb: 'B/L-789013',
          riskScore: 45.2,
          verdict: 'INSPECT',
          primaryReasons: [
            {
              module: 'ImageAgent',
              reasonCode: 'IMG-WEIGHT',
              explanation: 'Container weight mismatch detected'
            }
          ],
          consignee: {
            name: 'Accra Imports Ltd',
            country: 'GH'
          },
          portOfDischarge: 'Tema',
          eta: '2025-06-23T10:30:00Z',
          value: 25000,
          status: 'processing'
        },
        {
          id: '3',
          shipmentId: 'SHP-2025-003',
          blAwb: 'B/L-789014',
          riskScore: 23.8,
          verdict: 'RELEASE',
          primaryReasons: [],
          consignee: {
            name: 'Kumasi Distributors',
            country: 'GH'
          },
          portOfDischarge: 'Tema',
          eta: '2025-06-23T14:00:00Z',
          value: 15000,
          status: 'completed'
        },
        {
          id: '4',
          shipmentId: 'SHP-2025-004',
          blAwb: 'B/L-789015',
          riskScore: 78.9,
          verdict: 'FROZEN',
          primaryReasons: [
            {
              module: 'DocumentAgent',
              reasonCode: 'DOC-FORGE',
              explanation: 'High forgery probability detected'
            }
          ],
          consignee: {
            name: 'Tamale Trading',
            country: 'GH'
          },
          portOfDischarge: 'Tema',
          eta: '2025-06-23T16:00:00Z',
          value: 45000,
          status: 'pending'
        }
      ]

      const mockStats: SystemStats = {
        totalProcessed: 1247,
        blockedToday: 12,
        inspectedToday: 28,
        releasedToday: 156,
        averageRiskScore: 34.2,
        revenueProtected: 2450000
      }

      setShipments(mockShipments)
      setStats(mockStats)
      setIsLoading(false)
    }

    generateMockData()
    const interval = setInterval(generateMockData, 30000) // Update every 30 seconds

    return () => clearInterval(interval)
  }, [])

  const getVerdictColor = (verdict: string) => {
    switch (verdict) {
      case 'BLOCKED': return 'destructive'
      case 'FROZEN': return 'secondary'
      case 'INSPECT': return 'default'
      case 'RELEASE': return 'default'
      default: return 'default'
    }
  }

  const getVerdictIcon = (verdict: string) => {
    switch (verdict) {
      case 'BLOCKED': return <XCircle className="h-4 w-4" />
      case 'FROZEN': return <Clock className="h-4 w-4" />
      case 'INSPECT': return <Eye className="h-4 w-4" />
      case 'RELEASE': return <CheckCircle className="h-4 w-4" />
      default: return <AlertTriangle className="h-4 w-4" />
    }
  }

  const getRiskScoreColor = (score: number) => {
    if (score >= 85) return 'text-red-600'
    if (score >= 75) return 'text-orange-600'
    if (score >= 40) return 'text-yellow-600'
    return 'text-green-600'
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Shield className="h-12 w-12 mx-auto mb-4 animate-pulse" />
          <p className="text-lg font-medium">Loading Project Ananse...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Shield className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">Project Ananse</h1>
                <p className="text-sm text-muted-foreground">Heavy-Lifter Agent - Risk Detection System</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <NotificationSystem userId="user_123" userRole="commissioner" />
              <Button variant="outline" size="sm">
                <Search className="h-4 w-4 mr-2" />
                Search
              </Button>
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                Filter
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        {/* System Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Processed</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalProcessed.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">Last 24 hours</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Blocked Today</CardTitle>
              <XCircle className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{stats.blockedToday}</div>
              <p className="text-xs text-muted-foreground">High risk shipments</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Inspection Rate</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.inspectedToday}</div>
              <p className="text-xs text-muted-foreground">Secondary inspections</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Revenue Protected</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${(stats.revenueProtected / 1000000).toFixed(1)}M</div>
              <p className="text-xs text-muted-foreground">Estimated value</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="shipments" className="space-y-4">
          <TabsList>
            <TabsTrigger value="shipments">Active Shipments</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="evidence">Evidence & Audit</TabsTrigger>
            <TabsTrigger value="decisions">Decision Management</TabsTrigger>
          </TabsList>

          <TabsContent value="shipments" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Shipments List */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Shipments</CardTitle>
                    <CardDescription>Real-time risk assessment results</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {shipments.map((shipment) => (
                        <div
                          key={shipment.id}
                          className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                          onClick={() => setSelectedShipment(shipment)}
                        >
                          <div className="flex items-center space-x-4">
                            <div className="flex flex-col">
                              <span className="font-medium">{shipment.shipmentId}</span>
                              <span className="text-sm text-muted-foreground">{shipment.blAwb}</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-sm">{shipment.consignee.name}</span>
                              <span className="text-xs text-muted-foreground">{shipment.portOfDischarge}</span>
                            </div>
                          </div>
                          <div className="flex items-center space-x-4">
                            <div className="text-right">
                              <div className={`text-lg font-bold ${getRiskScoreColor(shipment.riskScore)}`}>
                                {shipment.riskScore.toFixed(1)}
                              </div>
                              <div className="text-xs text-muted-foreground">Risk Score</div>
                            </div>
                            <Badge variant={getVerdictColor(shipment.verdict)} className="flex items-center space-x-1">
                              {getVerdictIcon(shipment.verdict)}
                              <span>{shipment.verdict}</span>
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Shipment Details */}
              <div className="lg:col-span-1">
                {selectedShipment ? (
                  <div className="space-y-4">
                    <RiskScoreVisualization 
                      overallScore={selectedShipment.riskScore}
                      verdict={selectedShipment.verdict}
                      modules={[
                        {
                          name: 'ValuationAgent',
                          score: selectedShipment.riskScore * 0.3,
                          weight: 25,
                          contribution: selectedShipment.riskScore * 0.075,
                          status: selectedShipment.riskScore > 50 ? 'warning' : 'normal',
                          details: 'Market price comparison analysis'
                        },
                        {
                          name: 'DocumentAgent',
                          score: selectedShipment.riskScore * 0.2,
                          weight: 20,
                          contribution: selectedShipment.riskScore * 0.04,
                          status: selectedShipment.riskScore > 60 ? 'warning' : 'normal',
                          details: 'Document authenticity verification'
                        },
                        {
                          name: 'GraphAgent',
                          score: selectedShipment.riskScore * 0.15,
                          weight: 15,
                          contribution: selectedShipment.riskScore * 0.0225,
                          status: selectedShipment.riskScore > 70 ? 'critical' : 'normal',
                          details: 'Network graph analysis'
                        }
                      ]}
                    />
                    
                    <Card>
                      <CardHeader>
                        <CardTitle>Shipment Information</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <label className="text-sm font-medium">Shipment ID</label>
                          <p className="text-sm text-muted-foreground">{selectedShipment.shipmentId}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium">B/L AWB</label>
                          <p className="text-sm text-muted-foreground">{selectedShipment.blAwb}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium">Consignee</label>
                          <p className="text-sm text-muted-foreground">{selectedShipment.consignee.name}</p>
                          <p className="text-xs text-muted-foreground">{selectedShipment.consignee.country}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium">Port of Discharge</label>
                          <p className="text-sm text-muted-foreground">{selectedShipment.portOfDischarge}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium">ETA</label>
                          <p className="text-sm text-muted-foreground">
                            {new Date(selectedShipment.eta).toLocaleString()}
                          </p>
                        </div>
                        <div>
                          <label className="text-sm font-medium">Declared Value</label>
                          <p className="text-sm text-muted-foreground">${selectedShipment.value.toLocaleString()}</p>
                        </div>
                        
                        {selectedShipment.primaryReasons.length > 0 && (
                          <div>
                            <label className="text-sm font-medium">Risk Factors</label>
                            <div className="space-y-2 mt-2">
                              {selectedShipment.primaryReasons.map((reason, index) => (
                                <Alert key={index}>
                                  <AlertTriangle className="h-4 w-4" />
                                  <AlertTitle className="text-xs">{reason.module}</AlertTitle>
                                  <AlertDescription className="text-xs">
                                    {reason.explanation}
                                  </AlertDescription>
                                </Alert>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="flex space-x-2">
                          <Button size="sm" className="flex-1">
                            <FileText className="h-4 w-4 mr-2" />
                            View Evidence
                          </Button>
                          <Button size="sm" variant="outline" className="flex-1">
                            <Eye className="h-4 w-4 mr-2" />
                            Full Details
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                ) : (
                  <Card>
                    <CardContent className="flex items-center justify-center h-64">
                      <div className="text-center text-muted-foreground">
                        <Eye className="h-12 w-12 mx-auto mb-4" />
                        <p>Select a shipment to view details</p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="analytics">
            <AnalyticsDashboard />
          </TabsContent>

          <TabsContent value="evidence">
            <EvidenceManagement 
              shipmentId={selectedShipment?.shipmentId || ''} 
              evidenceId={`evidence_${Date.now()}`}
            />
          </TabsContent>

          <TabsContent value="decisions">
            <DecisionManagement userRole="commissioner" />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}