'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Eye,
  Search,
  Filter,
  Download,
  RefreshCw,
  Ship,
  Calendar,
  DollarSign,
  MapPin,
  FileText,
  TrendingUp,
  Activity,
  BarChart3,
  Package,
  Users,
  Globe,
  Zap,
  Target
} from 'lucide-react'
import { RiskScoreVisualization } from '@/components/risk-score-visualization'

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
    address: string
    taxId: string
  }
  forwarder: {
    name: string
    contact: string
  }
  shipper: {
    name: string
    country: string
  }
  portOfLoading: string
  portOfDischarge: string
  eta: string
  value: number
  weight: number
  containerCount: number
  status: 'processing' | 'completed' | 'pending' | 'held' | 'released'
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  createdAt: string
  updatedAt: string
  processingTime?: number
  assignedAgent?: string
  inspectionRequired: boolean
  documents: Array<{
    type: string
    status: 'PENDING' | 'VERIFIED' | 'REJECTED'
    uploadedAt: string
  }>
}

export default function ShipmentsPage() {
  const [shipments, setShipments] = useState<Shipment[]>([])
  const [filteredShipments, setFilteredShipments] = useState<Shipment[]>([])
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [verdictFilter, setVerdictFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('all')

  // Enhanced mock data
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
        country: 'GH',
        address: '123 Market Street, Accra, Ghana',
        taxId: 'GH-123456789'
      },
      forwarder: {
        name: 'Global Logistics Ltd',
        contact: '+233-30-1234567'
      },
      shipper: {
        name: 'Shanghai Manufacturing Co.',
        country: 'CN'
      },
      portOfLoading: 'Shanghai',
      portOfDischarge: 'Tema',
      eta: '2025-06-23T08:00:00Z',
      value: 10000,
      weight: 2500,
      containerCount: 2,
      status: 'held',
      priority: 'CRITICAL',
      createdAt: '2025-06-22T14:30:00Z',
      updatedAt: '2025-06-23T06:15:00Z',
      processingTime: 124,
      assignedAgent: 'ValuationAgent',
      inspectionRequired: true,
      documents: [
        { type: 'Commercial Invoice', status: 'VERIFIED', uploadedAt: '2025-06-22T15:00:00Z' },
        { type: 'Packing List', status: 'PENDING', uploadedAt: '2025-06-22T15:30:00Z' },
        { type: 'Bill of Lading', status: 'VERIFIED', uploadedAt: '2025-06-22T16:00:00Z' }
      ]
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
        country: 'GH',
        address: '456 Industrial Area, Accra, Ghana',
        taxId: 'GH-987654321'
      },
      forwarder: {
        name: 'Fast Freight Solutions',
        contact: '+233-30-9876543'
      },
      shipper: {
        name: 'Dubai Trading House',
        country: 'AE'
      },
      portOfLoading: 'Dubai',
      portOfDischarge: 'Tema',
      eta: '2025-06-23T10:30:00Z',
      value: 25000,
      weight: 5000,
      containerCount: 4,
      status: 'processing',
      priority: 'HIGH',
      createdAt: '2025-06-22T16:45:00Z',
      updatedAt: '2025-06-23T07:30:00Z',
      processingTime: 210,
      assignedAgent: 'ImageAgent',
      inspectionRequired: true,
      documents: [
        { type: 'Commercial Invoice', status: 'VERIFIED', uploadedAt: '2025-06-22T17:00:00Z' },
        { type: 'Certificate of Origin', status: 'PENDING', uploadedAt: '2025-06-22T17:30:00Z' }
      ]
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
        country: 'GH',
        address: '789 Central Market, Kumasi, Ghana',
        taxId: 'GH-456789123'
      },
      forwarder: {
        name: 'Regional Express Logistics',
        contact: '+233-50-1234567'
      },
      shipper: {
        name: 'Nigeria Exporters Ltd',
        country: 'NG'
      },
      portOfLoading: 'Lagos',
      portOfDischarge: 'Tema',
      eta: '2025-06-23T14:00:00Z',
      value: 15000,
      weight: 3000,
      containerCount: 3,
      status: 'released',
      priority: 'LOW',
      createdAt: '2025-06-22T18:20:00Z',
      updatedAt: '2025-06-23T08:45:00Z',
      processingTime: 95,
      assignedAgent: 'RouteAgent',
      inspectionRequired: false,
      documents: [
        { type: 'Commercial Invoice', status: 'VERIFIED', uploadedAt: '2025-06-22T18:30:00Z' },
        { type: 'Packing List', status: 'VERIFIED', uploadedAt: '2025-06-22T19:00:00Z' },
        { type: 'Bill of Lading', status: 'VERIFIED', uploadedAt: '2025-06-22T19:30:00Z' }
      ]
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
        },
        {
          module: 'SanctionsAgent',
          reasonCode: 'SANC-HIT',
          explanation: 'Consignee on sanctions watchlist'
        }
      ],
      consignee: {
        name: 'Tamale Trading',
        country: 'GH',
        address: '321 North Road, Tamale, Ghana',
        taxId: 'GH-789123456'
      },
      forwarder: {
        name: 'Northern Haulage Co.',
        contact: '+233-37-9876543'
      },
      shipper: {
        name: 'Unknown Entity',
        country: 'XX'
      },
      portOfLoading: 'Unknown',
      portOfDischarge: 'Tema',
      eta: '2025-06-23T16:00:00Z',
      value: 45000,
      weight: 8000,
      containerCount: 6,
      status: 'held',
      priority: 'CRITICAL',
      createdAt: '2025-06-22T20:10:00Z',
      updatedAt: '2025-06-23T09:15:00Z',
      processingTime: 180,
      assignedAgent: 'SanctionsAgent',
      inspectionRequired: true,
      documents: [
        { type: 'Commercial Invoice', status: 'REJECTED', uploadedAt: '2025-06-22T20:20:00Z' }
      ]
    },
    {
      id: '5',
      shipmentId: 'SHP-2025-005',
      blAwb: 'B/L-789016',
      riskScore: 34.7,
      verdict: 'RELEASE',
      primaryReasons: [],
      consignee: {
        name: 'Takoradi Port Services',
        country: 'GH',
        address: '555 Harbor Road, Takoradi, Ghana',
        taxId: 'GH-321654987'
      },
      forwarder: {
        name: 'Coastal Logistics',
        contact: '+233-31-4567890'
      },
      shipper: {
        name: 'Germany Manufacturing GmbH',
        country: 'DE'
      },
      portOfLoading: 'Hamburg',
      portOfDischarge: 'Tema',
      eta: '2025-06-23T18:00:00Z',
      value: 35000,
      weight: 4500,
      containerCount: 4,
      status: 'pending',
      priority: 'MEDIUM',
      createdAt: '2025-06-22T22:30:00Z',
      updatedAt: '2025-06-23T10:00:00Z',
      processingTime: 145,
      assignedAgent: 'HSCheckAgent',
      inspectionRequired: false,
      documents: [
        { type: 'Commercial Invoice', status: 'VERIFIED', uploadedAt: '2025-06-22T22:40:00Z' },
        { type: 'Packing List', status: 'VERIFIED', uploadedAt: '2025-06-22T23:00:00Z' },
        { type: 'Certificate of Origin', status: 'VERIFIED', uploadedAt: '2025-06-22T23:20:00Z' }
      ]
    }
  ]

  useEffect(() => {
    setShipments(mockShipments)
    setFilteredShipments(mockShipments)
    setIsLoading(false)
  }, [])

  useEffect(() => {
    let filtered = shipments

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(shipment =>
        shipment.shipmentId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        shipment.blAwb.toLowerCase().includes(searchTerm.toLowerCase()) ||
        shipment.consignee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        shipment.forwarder.name.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(shipment => shipment.status === statusFilter)
    }

    // Verdict filter
    if (verdictFilter !== 'all') {
      filtered = filtered.filter(shipment => shipment.verdict === verdictFilter)
    }

    // Priority filter
    if (priorityFilter !== 'all') {
      filtered = filtered.filter(shipment => shipment.priority === priorityFilter)
    }

    // Tab filter
    if (activeTab === 'high-risk') {
      filtered = filtered.filter(shipment => shipment.riskScore >= 50)
    } else if (activeTab === 'pending') {
      filtered = filtered.filter(shipment => shipment.status === 'pending' || shipment.status === 'processing')
    } else if (activeTab === 'critical') {
      filtered = filtered.filter(shipment => shipment.priority === 'CRITICAL')
    }

    setFilteredShipments(filtered)
  }, [shipments, searchTerm, statusFilter, verdictFilter, priorityFilter, activeTab])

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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'released': return 'bg-green-500'
      case 'held': return 'bg-red-500'
      case 'processing': return 'bg-blue-500'
      case 'pending': return 'bg-yellow-500'
      default: return 'bg-gray-500'
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'CRITICAL': return 'text-red-600 bg-red-50'
      case 'HIGH': return 'text-orange-600 bg-orange-50'
      case 'MEDIUM': return 'text-yellow-600 bg-yellow-50'
      case 'LOW': return 'text-green-600 bg-green-50'
      default: return 'text-gray-600 bg-gray-50'
    }
  }

  const stats = {
    total: shipments.length,
    highRisk: shipments.filter(s => s.riskScore >= 50).length,
    pending: shipments.filter(s => s.status === 'pending' || s.status === 'processing').length,
    critical: shipments.filter(s => s.priority === 'CRITICAL').length,
    totalValue: shipments.reduce((sum, s) => sum + s.value, 0),
    avgRiskScore: shipments.length > 0 ? shipments.reduce((sum, s) => sum + s.riskScore, 0) / shipments.length : 0
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-full">
        <div className="text-center">
          <Ship className="h-12 w-12 mx-auto mb-4 animate-pulse" />
          <p className="text-lg font-medium">Loading Active Shipments...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="border-b bg-card px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h1 className="text-xl font-semibold">Active Shipments</h1>
            <Badge variant="outline" className="flex items-center space-x-1">
              <Activity className="h-3 w-3" />
              <span>{filteredShipments.length} Active</span>
            </Badge>
          </div>
          <div className="flex items-center space-x-2">
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-auto p-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Shipments</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
              <p className="text-xs text-muted-foreground">Active shipments</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">High Risk</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{stats.highRisk}</div>
              <p className="text-xs text-muted-foreground">Risk score ≥ 50</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <Clock className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
              <p className="text-xs text-muted-foreground">Awaiting processing</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Critical</CardTitle>
              <Target className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{stats.critical}</div>
              <p className="text-xs text-muted-foreground">Critical priority</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Value</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${(stats.totalValue / 1000).toFixed(0)}K</div>
              <p className="text-xs text-muted-foreground">Total shipment value</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg">Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              <div className="flex-1 min-w-[200px]">
                <Input
                  placeholder="Search shipments..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="processing">Processing</SelectItem>
                  <SelectItem value="held">Held</SelectItem>
                  <SelectItem value="released">Released</SelectItem>
                </SelectContent>
              </Select>
              <Select value={verdictFilter} onValueChange={setVerdictFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Verdict" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Verdicts</SelectItem>
                  <SelectItem value="RELEASE">Release</SelectItem>
                  <SelectItem value="INSPECT">Inspect</SelectItem>
                  <SelectItem value="BLOCKED">Blocked</SelectItem>
                  <SelectItem value="FROZEN">Frozen</SelectItem>
                </SelectContent>
              </Select>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="CRITICAL">Critical</SelectItem>
                  <SelectItem value="HIGH">High</SelectItem>
                  <SelectItem value="MEDIUM">Medium</SelectItem>
                  <SelectItem value="LOW">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Shipments Table */}
        <Card>
          <CardHeader>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="all">All Shipments</TabsTrigger>
                <TabsTrigger value="high-risk">High Risk</TabsTrigger>
                <TabsTrigger value="pending">Pending</TabsTrigger>
                <TabsTrigger value="critical">Critical</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[600px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Shipment</TableHead>
                    <TableHead>Consignee</TableHead>
                    <TableHead>Route</TableHead>
                    <TableHead>Risk Score</TableHead>
                    <TableHead>Verdict</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredShipments.map((shipment) => (
                    <TableRow key={shipment.id} className="hover:bg-muted/50">
                      <TableCell>
                        <div>
                          <div className="font-medium">{shipment.shipmentId}</div>
                          <div className="text-sm text-muted-foreground">{shipment.blAwb}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{shipment.consignee.name}</div>
                          <div className="text-sm text-muted-foreground">{shipment.consignee.country}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-1">
                          <MapPin className="h-3 w-3 text-muted-foreground" />
                          <span className="text-sm">{shipment.portOfLoading}</span>
                          <span className="text-muted-foreground">→</span>
                          <span className="text-sm">{shipment.portOfDischarge}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className={`text-lg font-bold ${getRiskScoreColor(shipment.riskScore)}`}>
                          {shipment.riskScore.toFixed(1)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getVerdictColor(shipment.verdict)} className="flex items-center space-x-1">
                          {getVerdictIcon(shipment.verdict)}
                          <span>{shipment.verdict}</span>
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <div className={`w-2 h-2 rounded-full ${getStatusColor(shipment.status)}`}></div>
                          <span className="text-sm capitalize">{shipment.status}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={getPriorityColor(shipment.priority)}>
                          {shipment.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">${shipment.value.toLocaleString()}</div>
                      </TableCell>
                      <TableCell>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => setSelectedShipment(shipment)}
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              View
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                            <DialogHeader>
                              <DialogTitle>Shipment Details: {shipment.shipmentId}</DialogTitle>
                              <DialogDescription>
                                Comprehensive shipment information and risk assessment
                              </DialogDescription>
                            </DialogHeader>
                            {selectedShipment && (
                              <div className="space-y-6">
                                {/* Basic Information */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <Card>
                                    <CardHeader>
                                      <CardTitle className="text-base">Basic Information</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                      <div className="flex justify-between">
                                        <span className="text-sm font-medium">Shipment ID:</span>
                                        <span className="text-sm">{selectedShipment.shipmentId}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-sm font-medium">B/L AWB:</span>
                                        <span className="text-sm">{selectedShipment.blAwb}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-sm font-medium">Created:</span>
                                        <span className="text-sm">{new Date(selectedShipment.createdAt).toLocaleString()}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-sm font-medium">Updated:</span>
                                        <span className="text-sm">{new Date(selectedShipment.updatedAt).toLocaleString()}</span>
                                      </div>
                                    </CardContent>
                                  </Card>

                                  <Card>
                                    <CardHeader>
                                      <CardTitle className="text-base">Value & Weight</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                      <div className="flex justify-between">
                                        <span className="text-sm font-medium">Declared Value:</span>
                                        <span className="text-sm font-bold">${selectedShipment.value.toLocaleString()}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-sm font-medium">Weight:</span>
                                        <span className="text-sm">{selectedShipment.weight.toLocaleString()} kg</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-sm font-medium">Containers:</span>
                                        <span className="text-sm">{selectedShipment.containerCount}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-sm font-medium">ETA:</span>
                                        <span className="text-sm">{new Date(selectedShipment.eta).toLocaleString()}</span>
                                      </div>
                                    </CardContent>
                                  </Card>
                                </div>

                                {/* Parties Information */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                  <Card>
                                    <CardHeader>
                                      <CardTitle className="text-base">Consignee</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-2">
                                      <div>
                                        <span className="text-sm font-medium">Name:</span>
                                        <p className="text-sm">{selectedShipment.consignee.name}</p>
                                      </div>
                                      <div>
                                        <span className="text-sm font-medium">Country:</span>
                                        <p className="text-sm">{selectedShipment.consignee.country}</p>
                                      </div>
                                      <div>
                                        <span className="text-sm font-medium">Address:</span>
                                        <p className="text-sm">{selectedShipment.consignee.address}</p>
                                      </div>
                                      <div>
                                        <span className="text-sm font-medium">Tax ID:</span>
                                        <p className="text-sm">{selectedShipment.consignee.taxId}</p>
                                      </div>
                                    </CardContent>
                                  </Card>

                                  <Card>
                                    <CardHeader>
                                      <CardTitle className="text-base">Shipper</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-2">
                                      <div>
                                        <span className="text-sm font-medium">Name:</span>
                                        <p className="text-sm">{selectedShipment.shipper.name}</p>
                                      </div>
                                      <div>
                                        <span className="text-sm font-medium">Country:</span>
                                        <p className="text-sm">{selectedShipment.shipper.country}</p>
                                      </div>
                                    </CardContent>
                                  </Card>

                                  <Card>
                                    <CardHeader>
                                      <CardTitle className="text-base">Forwarder</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-2">
                                      <div>
                                        <span className="text-sm font-medium">Name:</span>
                                        <p className="text-sm">{selectedShipment.forwarder.name}</p>
                                      </div>
                                      <div>
                                        <span className="text-sm font-medium">Contact:</span>
                                        <p className="text-sm">{selectedShipment.forwarder.contact}</p>
                                      </div>
                                    </CardContent>
                                  </Card>
                                </div>

                                {/* Risk Assessment */}
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                                      <CardTitle className="text-base">Risk Factors</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                      {selectedShipment.primaryReasons.length > 0 ? (
                                        <div className="space-y-3">
                                          {selectedShipment.primaryReasons.map((reason, index) => (
                                            <div key={index} className="p-3 border rounded-lg">
                                              <div className="flex items-center justify-between mb-2">
                                                <span className="font-medium text-sm">{reason.module}</span>
                                                <Badge variant="outline">{reason.reasonCode}</Badge>
                                              </div>
                                              <p className="text-sm text-muted-foreground">{reason.explanation}</p>
                                            </div>
                                          ))}
                                        </div>
                                      ) : (
                                        <p className="text-sm text-muted-foreground">No risk factors detected</p>
                                      )}
                                    </CardContent>
                                  </Card>
                                </div>

                                {/* Documents */}
                                <Card>
                                  <CardHeader>
                                    <CardTitle className="text-base">Documents</CardTitle>
                                  </CardHeader>
                                  <CardContent>
                                    <div className="space-y-2">
                                      {selectedShipment.documents.map((doc, index) => (
                                        <div key={index} className="flex items-center justify-between p-2 border rounded">
                                          <div className="flex items-center space-x-2">
                                            <FileText className="h-4 w-4 text-muted-foreground" />
                                            <span className="text-sm font-medium">{doc.type}</span>
                                          </div>
                                          <div className="flex items-center space-x-2">
                                            <Badge variant={doc.status === 'VERIFIED' ? 'default' : doc.status === 'REJECTED' ? 'destructive' : 'secondary'}>
                                              {doc.status}
                                            </Badge>
                                            <span className="text-xs text-muted-foreground">
                                              {new Date(doc.uploadedAt).toLocaleString()}
                                            </span>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </CardContent>
                                </Card>
                              </div>
                            )}
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}