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
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { 
  Users, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Eye,
  Search,
  Filter,
  RefreshCw,
  FileText,
  MessageSquare,
  Shield,
  TrendingUp,
  Activity,
  BarChart3,
  User,
  Calendar,
  Scale,
  Gavel,
  ThumbsUp,
  ThumbsDown,
  Send,
  Download,
  Zap,
  Target,
  AlertCircle
} from 'lucide-react'

interface DecisionRequest {
  id: string
  requestId: string
  shipmentId: string
  shipment: {
    shipmentId: string
    blAwb: string
    consignee: string
    value: number
    riskScore: number
    currentVerdict: string
  }
  requestType: 'OVERRIDE' | 'REVIEW' | 'ESCALATION' | 'APPEAL'
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'ESCALATED'
  requestedBy: {
    name: string
    role: string
    department: string
  }
  requestedAt: string
  reason: string
  justification: string
  evidence: Array<{
    type: string
    description: string
    url?: string
  }>
  reviewHistory: Array<{
    reviewedBy: string
    role: string
    decision: 'APPROVED' | 'REJECTED' | 'ESCALATED'
    comments: string
    reviewedAt: string
  }>
  assignedTo?: {
    name: string
    role: string
    department: string
  }
  deadline: string
  estimatedImpact: {
    financial: number
    operational: string
    compliance: string
  }
  tags: string[]
}

export default function DecisionsPage() {
  const [requests, setRequests] = useState<DecisionRequest[]>([])
  const [filteredRequests, setFilteredRequests] = useState<DecisionRequest[]>([])
  const [selectedRequest, setSelectedRequest] = useState<DecisionRequest | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [activeTab, setActiveTab] = useState('pending')
  const [isLoading, setIsLoading] = useState(true)
  const [reviewComment, setReviewComment] = useState('')
  const [showReviewDialog, setShowReviewDialog] = useState(false)

  // Mock decision requests
  const mockRequests: DecisionRequest[] = [
    {
      id: '1',
      requestId: 'REQ-2025-001',
      shipmentId: 'SHP-2025-001',
      shipment: {
        shipmentId: 'SHP-2025-001',
        blAwb: 'B/L-789012',
        consignee: 'Ghana Trading Co.',
        value: 10000,
        riskScore: 87.3,
        currentVerdict: 'BLOCKED'
      },
      requestType: 'OVERRIDE',
      priority: 'HIGH',
      status: 'PENDING',
      requestedBy: {
        name: 'John Smith',
        role: 'Senior Customs Officer',
        department: 'Revenue Authority'
      },
      requestedAt: '2025-06-23T06:00:00Z',
      reason: 'Legitimate trade relationship verified',
      justification: 'Consignee has been importing similar goods for over 5 years with no compliance issues. Market analysis confirms the declared value is appropriate for the specific product category and market conditions.',
      evidence: [
        {
          type: 'Trade History',
          description: '5-year import history showing consistent patterns'
        },
        {
          type: 'Market Analysis',
          description: 'Independent market valuation report'
        },
        {
          type: 'Supplier Verification',
          description: 'Verified supplier credentials and certifications'
        }
      ],
      reviewHistory: [],
      assignedTo: {
        name: 'Sarah Johnson',
        role: 'Compliance Manager',
        department: 'Risk Management'
      },
      deadline: '2025-06-25T18:00:00Z',
      estimatedImpact: {
        financial: 10000,
        operational: 'Normal processing time',
        compliance: 'Low risk - documented justification'
      },
      tags: ['valuation', 'market-analysis', 'trade-history']
    },
    {
      id: '2',
      requestId: 'REQ-2025-002',
      shipmentId: 'SHP-2025-002',
      shipment: {
        shipmentId: 'SHP-2025-002',
        blAwb: 'B/L-789013',
        consignee: 'Accra Imports Ltd',
        value: 25000,
        riskScore: 45.2,
        currentVerdict: 'INSPECT'
      },
      requestType: 'REVIEW',
      priority: 'MEDIUM',
      status: 'UNDER_REVIEW',
      requestedBy: {
        name: 'Michael Brown',
        role: 'Inspection Supervisor',
        department: 'Physical Inspection'
      },
      requestedAt: '2025-06-23T07:30:00Z',
      reason: 'Weight discrepancy within acceptable tolerance',
      justification: 'Container weight shows 2.3% variance from declared weight, which is within the standard industry tolerance of 5%. Physical inspection may cause unnecessary delays.',
      evidence: [
        {
          type: 'Weight Certificate',
          description: 'Certified weight from port weighing scale'
        },
        {
          type: 'Tolerance Analysis',
          description: 'Industry standard tolerance documentation'
        }
      ],
      reviewHistory: [
        {
          reviewedBy: 'David Lee',
          role: 'Risk Analyst',
          decision: 'ESCALATED',
          comments: 'Requesting additional documentation for weight variance justification.',
          reviewedAt: '2025-06-23T09:15:00Z'
        }
      ],
      assignedTo: {
        name: 'Emily Chen',
        role: 'Senior Risk Analyst',
        department: 'Risk Assessment'
      },
      deadline: '2025-06-24T12:00:00Z',
      estimatedImpact: {
        financial: 25000,
        operational: '2-3 days delay if inspection proceeds',
        compliance: 'Minimal risk - weight variance within tolerance'
      },
      tags: ['weight-discrepancy', 'inspection', 'tolerance']
    },
    {
      id: '3',
      requestId: 'REQ-2025-003',
      shipmentId: 'SHP-2025-004',
      shipment: {
        shipmentId: 'SHP-2025-004',
        blAwb: 'B/L-789015',
        consignee: 'Tamale Trading',
        value: 45000,
        riskScore: 78.9,
        currentVerdict: 'FROZEN'
      },
      requestType: 'ESCALATION',
      priority: 'CRITICAL',
      status: 'PENDING',
      requestedBy: {
        name: 'Robert Wilson',
        role: 'Head of Security',
        department: 'Border Security'
      },
      requestedAt: '2025-06-23T08:45:00Z',
      reason: 'Potential sanctions violation requires immediate attention',
      justification: 'Sanctions screening has identified potential match with watchlist. Immediate escalation required for national security considerations. Recommend engaging international liaison.',
      evidence: [
        {
          type: 'Sanctions Alert',
          description: 'Automated sanctions screening results'
        },
        {
          type: 'Watchlist Match',
          description: 'Detailed match analysis and confidence score'
        },
        {
          type: 'Security Assessment',
          description: 'Preliminary security threat assessment'
        }
      ],
      reviewHistory: [],
      deadline: '2025-06-23T18:00:00Z',
      estimatedImpact: {
        financial: 45000,
        operational: 'High priority - immediate attention required',
        compliance: 'Critical - potential sanctions violation'
      },
      tags: ['sanctions', 'security', 'critical', 'escalation']
    },
    {
      id: '4',
      requestId: 'REQ-2025-004',
      shipmentId: 'SHP-2025-003',
      shipment: {
        shipmentId: 'SHP-2025-003',
        blAwb: 'B/L-789014',
        consignee: 'Kumasi Distributors',
        value: 15000,
        riskScore: 23.8,
        currentVerdict: 'RELEASE'
      },
      requestType: 'APPEAL',
      priority: 'LOW',
      status: 'APPROVED',
      requestedBy: {
        name: 'Alice Thompson',
        role: 'Import Manager',
        department: 'Logistics'
      },
      requestedAt: '2025-06-22T16:20:00Z',
      reason: 'Request for expedited release',
      justification: 'Time-sensitive medical supplies required for regional hospital. Low risk score and clean compliance history support expedited processing.',
      evidence: [
        {
          type: 'Medical Certificate',
          description: 'Certificate of medical necessity'
        },
        {
          type: 'Hospital Order',
          description: 'Urgent purchase order from regional hospital'
        },
        {
          type: 'Compliance History',
          description: 'Clean compliance record for past 3 years'
        }
      ],
      reviewHistory: [
        {
          reviewedBy: 'James Miller',
          role: 'Operations Manager',
          decision: 'APPROVED',
          comments: 'Expedited release approved based on humanitarian grounds and low risk profile.',
          reviewedAt: '2025-06-22T18:30:00Z'
        }
      ],
      deadline: '2025-06-23T12:00:00Z',
      estimatedImpact: {
        financial: 15000,
        operational: 'Expedited processing - 2 hours',
        compliance: 'Very low risk - humanitarian goods'
      },
      tags: ['medical', 'expedited', 'humanitarian']
    }
  ]

  useEffect(() => {
    setRequests(mockRequests)
    setFilteredRequests(mockRequests)
    setIsLoading(false)
  }, [])

  useEffect(() => {
    let filtered = requests

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(request =>
        request.requestId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.shipment.shipmentId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.shipment.consignee.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.requestedBy.name.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(request => request.status === statusFilter)
    }

    // Priority filter
    if (priorityFilter !== 'all') {
      filtered = filtered.filter(request => request.priority === priorityFilter)
    }

    // Type filter
    if (typeFilter !== 'all') {
      filtered = filtered.filter(request => request.requestType === typeFilter)
    }

    // Tab filter
    if (activeTab === 'pending') {
      filtered = filtered.filter(request => request.status === 'PENDING')
    } else if (activeTab === 'review') {
      filtered = filtered.filter(request => request.status === 'UNDER_REVIEW')
    } else if (activeTab === 'completed') {
      filtered = filtered.filter(request => request.status === 'APPROVED' || request.status === 'REJECTED')
    } else if (activeTab === 'critical') {
      filtered = filtered.filter(request => request.priority === 'CRITICAL')
    }

    setFilteredRequests(filtered)
  }, [requests, searchTerm, statusFilter, priorityFilter, typeFilter, activeTab])

  const getRequestTypeColor = (type: string) => {
    switch (type) {
      case 'OVERRIDE': return 'bg-blue-500'
      case 'REVIEW': return 'bg-yellow-500'
      case 'ESCALATION': return 'bg-red-500'
      case 'APPEAL': return 'bg-green-500'
      default: return 'bg-gray-500'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'bg-yellow-500'
      case 'UNDER_REVIEW': return 'bg-blue-500'
      case 'APPROVED': return 'bg-green-500'
      case 'REJECTED': return 'bg-red-500'
      case 'ESCALATED': return 'bg-orange-500'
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

  const handleReview = (decision: 'APPROVED' | 'REJECTED' | 'ESCALATED') => {
    if (!selectedRequest || !reviewComment.trim()) return

    const updatedRequest = {
      ...selectedRequest,
      status: decision === 'ESCALATED' ? 'ESCALATED' : decision,
      reviewHistory: [
        ...selectedRequest.reviewHistory,
        {
          reviewedBy: 'Current User',
          role: 'Review Officer',
          decision,
          comments: reviewComment,
          reviewedAt: new Date().toISOString()
        }
      ]
    }

    setRequests(prev => prev.map(req => req.id === selectedRequest.id ? updatedRequest : req))
    setSelectedRequest(updatedRequest)
    setReviewComment('')
    setShowReviewDialog(false)
  }

  const stats = {
    total: requests.length,
    pending: requests.filter(r => r.status === 'PENDING').length,
    underReview: requests.filter(r => r.status === 'UNDER_REVIEW').length,
    completed: requests.filter(r => r.status === 'APPROVED' || r.status === 'REJECTED').length,
    critical: requests.filter(r => r.priority === 'CRITICAL').length,
    totalValue: requests.reduce((sum, r) => sum + r.shipment.value, 0)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-full">
        <div className="text-center">
          <Users className="h-12 w-12 mx-auto mb-4 animate-pulse" />
          <p className="text-lg font-medium">Loading Decision Management...</p>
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
            <h1 className="text-xl font-semibold">Decision Management</h1>
            <Badge variant="outline" className="flex items-center space-x-1">
              <Scale className="h-3 w-3" />
              <span>{filteredRequests.length} Requests</span>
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
              <p className="text-xs text-muted-foreground">All decision requests</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <Clock className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
              <p className="text-xs text-muted-foreground">Awaiting review</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Under Review</CardTitle>
              <Eye className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{stats.underReview}</div>
              <p className="text-xs text-muted-foreground">In progress</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.completed}</div>
              <p className="text-xs text-muted-foreground">Decisions made</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Critical</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{stats.critical}</div>
              <p className="text-xs text-muted-foreground">High priority</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Value</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${(stats.totalValue / 1000).toFixed(0)}K</div>
              <p className="text-xs text-muted-foreground">At stake</p>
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
                  placeholder="Search requests..."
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
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
                  <SelectItem value="APPROVED">Approved</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                  <SelectItem value="ESCALATED">Escalated</SelectItem>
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
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="OVERRIDE">Override</SelectItem>
                  <SelectItem value="REVIEW">Review</SelectItem>
                  <SelectItem value="ESCALATION">Escalation</SelectItem>
                  <SelectItem value="APPEAL">Appeal</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Requests Table */}
        <Card>
          <CardHeader>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="pending">Pending</TabsTrigger>
                <TabsTrigger value="review">Under Review</TabsTrigger>
                <TabsTrigger value="completed">Completed</TabsTrigger>
                <TabsTrigger value="critical">Critical</TabsTrigger>
                <TabsTrigger value="all">All Requests</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[600px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Request ID</TableHead>
                    <TableHead>Shipment</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Requested By</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Deadline</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRequests.map((request) => (
                    <TableRow key={request.id} className="hover:bg-muted/50">
                      <TableCell>
                        <div>
                          <div className="font-medium">{request.requestId}</div>
                          <div className="text-sm text-muted-foreground">
                            {new Date(request.requestedAt).toLocaleDateString()}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{request.shipment.shipmentId}</div>
                          <div className="text-sm text-muted-foreground">{request.shipment.consignee}</div>
                          <div className="text-xs text-muted-foreground">Risk: {request.shipment.riskScore.toFixed(1)}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <div className={`w-2 h-2 rounded-full ${getRequestTypeColor(request.requestType)}`}></div>
                          <span className="text-sm">{request.requestType}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium text-sm">{request.requestedBy.name}</div>
                          <div className="text-xs text-muted-foreground">{request.requestedBy.role}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={getPriorityColor(request.priority)}>
                          {request.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <div className={`w-2 h-2 rounded-full ${getStatusColor(request.status)}`}></div>
                          <span className="text-sm">{request.status}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">${request.shipment.value.toLocaleString()}</div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {new Date(request.deadline).toLocaleDateString()}
                          {new Date(request.deadline) < new Date() && (
                            <span className="text-red-600 ml-1">⚠</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => setSelectedRequest(request)}
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              Review
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
                            <DialogHeader>
                              <DialogTitle>Decision Request: {selectedRequest?.requestId}</DialogTitle>
                              <DialogDescription>
                                Review and decide on override request
                              </DialogDescription>
                            </DialogHeader>
                            {selectedRequest && (
                              <div className="space-y-6">
                                {/* Request Overview */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                  <Card>
                                    <CardHeader>
                                      <CardTitle className="text-base">Request Details</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                      <div className="flex justify-between">
                                        <span className="text-sm font-medium">Request ID:</span>
                                        <span className="text-sm">{selectedRequest.requestId}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-sm font-medium">Type:</span>
                                        <Badge variant="outline">{selectedRequest.requestType}</Badge>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-sm font-medium">Priority:</span>
                                        <Badge variant="outline" className={getPriorityColor(selectedRequest.priority)}>
                                          {selectedRequest.priority}
                                        </Badge>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-sm font-medium">Status:</span>
                                        <Badge variant="outline">{selectedRequest.status}</Badge>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-sm font-medium">Requested:</span>
                                        <span className="text-sm">{new Date(selectedRequest.requestedAt).toLocaleString()}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-sm font-medium">Deadline:</span>
                                        <span className="text-sm font-medium">
                                          {new Date(selectedRequest.deadline).toLocaleString()}
                                        </span>
                                      </div>
                                    </CardContent>
                                  </Card>

                                  <Card>
                                    <CardHeader>
                                      <CardTitle className="text-base">Requested By</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                      <div>
                                        <span className="text-sm font-medium">Name:</span>
                                        <p className="text-sm">{selectedRequest.requestedBy.name}</p>
                                      </div>
                                      <div>
                                        <span className="text-sm font-medium">Role:</span>
                                        <p className="text-sm">{selectedRequest.requestedBy.role}</p>
                                      </div>
                                      <div>
                                        <span className="text-sm font-medium">Department:</span>
                                        <p className="text-sm">{selectedRequest.requestedBy.department}</p>
                                      </div>
                                      {selectedRequest.assignedTo && (
                                        <>
                                          <div className="pt-2 border-t">
                                            <span className="text-sm font-medium">Assigned To:</span>
                                            <p className="text-sm">{selectedRequest.assignedTo.name}</p>
                                            <p className="text-xs text-muted-foreground">{selectedRequest.assignedTo.role}</p>
                                          </div>
                                        </>
                                      )}
                                    </CardContent>
                                  </Card>

                                  <Card>
                                    <CardHeader>
                                      <CardTitle className="text-base">Impact Assessment</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                      <div className="flex justify-between">
                                        <span className="text-sm font-medium">Financial:</span>
                                        <span className="text-sm font-bold">${selectedRequest.estimatedImpact.financial.toLocaleString()}</span>
                                      </div>
                                      <div>
                                        <span className="text-sm font-medium">Operational:</span>
                                        <p className="text-sm">{selectedRequest.estimatedImpact.operational}</p>
                                      </div>
                                      <div>
                                        <span className="text-sm font-medium">Compliance:</span>
                                        <p className="text-sm">{selectedRequest.estimatedImpact.compliance}</p>
                                      </div>
                                    </CardContent>
                                  </Card>
                                </div>

                                {/* Shipment Information */}
                                <Card>
                                  <CardHeader>
                                    <CardTitle className="text-base">Shipment Information</CardTitle>
                                  </CardHeader>
                                  <CardContent>
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                      <div>
                                        <span className="text-sm font-medium">Shipment ID:</span>
                                        <p className="text-sm">{selectedRequest.shipment.shipmentId}</p>
                                      </div>
                                      <div>
                                        <span className="text-sm font-medium">B/L AWB:</span>
                                        <p className="text-sm">{selectedRequest.shipment.blAwb}</p>
                                      </div>
                                      <div>
                                        <span className="text-sm font-medium">Consignee:</span>
                                        <p className="text-sm">{selectedRequest.shipment.consignee}</p>
                                      </div>
                                      <div>
                                        <span className="text-sm font-medium">Value:</span>
                                        <p className="text-sm font-bold">${selectedRequest.shipment.value.toLocaleString()}</p>
                                      </div>
                                      <div>
                                        <span className="text-sm font-medium">Risk Score:</span>
                                        <p className="text-sm font-bold text-orange-600">{selectedRequest.shipment.riskScore.toFixed(1)}</p>
                                      </div>
                                      <div>
                                        <span className="text-sm font-medium">Current Verdict:</span>
                                        <Badge variant="outline">{selectedRequest.shipment.currentVerdict}</Badge>
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>

                                {/* Request Details */}
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                  <Card>
                                    <CardHeader>
                                      <CardTitle className="text-base">Request Reason</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                      <div className="space-y-4">
                                        <div>
                                          <span className="text-sm font-medium">Reason:</span>
                                          <p className="text-sm mt-1">{selectedRequest.reason}</p>
                                        </div>
                                        <div>
                                          <span className="text-sm font-medium">Justification:</span>
                                          <p className="text-sm mt-1">{selectedRequest.justification}</p>
                                        </div>
                                        <div>
                                          <span className="text-sm font-medium">Tags:</span>
                                          <div className="flex flex-wrap gap-1 mt-1">
                                            {selectedRequest.tags.map((tag, index) => (
                                              <Badge key={index} variant="secondary" className="text-xs">
                                                {tag}
                                              </Badge>
                                            ))}
                                          </div>
                                        </div>
                                      </div>
                                    </CardContent>
                                  </Card>

                                  <Card>
                                    <CardHeader>
                                      <CardTitle className="text-base">Supporting Evidence</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                      <div className="space-y-3">
                                        {selectedRequest.evidence.map((evidence, index) => (
                                          <div key={index} className="p-3 border rounded-lg">
                                            <div className="flex items-center space-x-2 mb-2">
                                              <FileText className="h-4 w-4 text-muted-foreground" />
                                              <span className="font-medium text-sm">{evidence.type}</span>
                                            </div>
                                            <p className="text-sm text-muted-foreground">{evidence.description}</p>
                                            {evidence.url && (
                                              <Button variant="link" size="sm" className="p-0 h-auto mt-2">
                                                View Document
                                              </Button>
                                            )}
                                          </div>
                                        ))}
                                      </div>
                                    </CardContent>
                                  </Card>
                                </div>

                                {/* Review History */}
                                {selectedRequest.reviewHistory.length > 0 && (
                                  <Card>
                                    <CardHeader>
                                      <CardTitle className="text-base">Review History</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                      <div className="space-y-4">
                                        {selectedRequest.reviewHistory.map((review, index) => (
                                          <div key={index} className="p-4 border rounded-lg">
                                            <div className="flex items-center justify-between mb-2">
                                              <div className="flex items-center space-x-2">
                                                <User className="h-4 w-4 text-muted-foreground" />
                                                <span className="font-medium text-sm">{review.reviewedBy}</span>
                                                <Badge variant="outline">{review.role}</Badge>
                                              </div>
                                              <div className="flex items-center space-x-2">
                                                <Badge variant={review.decision === 'APPROVED' ? 'default' : review.decision === 'REJECTED' ? 'destructive' : 'secondary'}>
                                                  {review.decision}
                                                </Badge>
                                                <span className="text-xs text-muted-foreground">
                                                  {new Date(review.reviewedAt).toLocaleString()}
                                                </span>
                                              </div>
                                            </div>
                                            <p className="text-sm text-muted-foreground">{review.comments}</p>
                                          </div>
                                        ))}
                                      </div>
                                    </CardContent>
                                  </Card>
                                )}

                                {/* Action Buttons */}
                                {selectedRequest.status === 'PENDING' || selectedRequest.status === 'UNDER_REVIEW' ? (
                                  <Card>
                                    <CardHeader>
                                      <CardTitle className="text-base">Review Decision</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                      <div className="space-y-4">
                                        <div>
                                          <label className="text-sm font-medium">Review Comments</label>
                                          <Textarea
                                            placeholder="Enter your review comments and decision rationale..."
                                            value={reviewComment}
                                            onChange={(e) => setReviewComment(e.target.value)}
                                            className="mt-1"
                                            rows={4}
                                          />
                                        </div>
                                        <div className="flex items-center space-x-2">
                                          <Button 
                                            onClick={() => handleReview('APPROVED')}
                                            disabled={!reviewComment.trim()}
                                            className="flex items-center space-x-2"
                                          >
                                            <ThumbsUp className="h-4 w-4" />
                                            <span>Approve</span>
                                          </Button>
                                          <Button 
                                            variant="destructive"
                                            onClick={() => handleReview('REJECTED')}
                                            disabled={!reviewComment.trim()}
                                            className="flex items-center space-x-2"
                                          >
                                            <ThumbsDown className="h-4 w-4" />
                                            <span>Reject</span>
                                          </Button>
                                          <Button 
                                            variant="outline"
                                            onClick={() => handleReview('ESCALATED')}
                                            disabled={!reviewComment.trim()}
                                            className="flex items-center space-x-2"
                                          >
                                            <AlertTriangle className="h-4 w-4" />
                                            <span>Escalate</span>
                                          </Button>
                                        </div>
                                      </div>
                                    </CardContent>
                                  </Card>
                                ) : (
                                  <Alert>
                                    <CheckCircle className="h-4 w-4" />
                                    <AlertTitle>Request Completed</AlertTitle>
                                    <AlertDescription>
                                      This request has been {selectedRequest.status.toLowerCase()} and no further action is required.
                                    </AlertDescription>
                                  </Alert>
                                )}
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