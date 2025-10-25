'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Clock,
  User,
  Calendar,
  FileText,
  MessageSquare,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  Eye,
  Send
} from 'lucide-react'

interface DecisionRequest {
  id: string
  shipmentId: string
  shipmentInfo: {
    blAwb: string
    consignee: string
    value: number
    riskScore: number
    originalVerdict: string
  }
  requestType: 'override' | 'appeal' | 'review'
  requestor: {
    name: string
    role: string
    organization: string
  }
  reason: string
  justification: string
  urgency: 'low' | 'medium' | 'high' | 'critical'
  status: 'pending' | 'approved' | 'rejected' | 'escalated'
  timestamp: string
  reviewedBy?: string
  reviewDate?: string
  reviewNotes?: string
}

interface DecisionManagementProps {
  userRole: 'commissioner' | 'investigator' | 'auditor' | 'operator'
}

export function DecisionManagement({ userRole }: DecisionManagementProps) {
  const [selectedRequest, setSelectedRequest] = useState<DecisionRequest | null>(null)
  const [reviewNotes, setReviewNotes] = useState('')
  const [reviewDecision, setReviewDecision] = useState<'approve' | 'reject' | 'escalate'>('approve')

  // Mock data
  const decisionRequests: DecisionRequest[] = [
    {
      id: '1',
      shipmentId: 'SHP-2025-001',
      shipmentInfo: {
        blAwb: 'B/L-789012',
        consignee: 'Ghana Trading Co.',
        value: 10000,
        riskScore: 87.3,
        originalVerdict: 'BLOCKED'
      },
      requestType: 'appeal',
      requestor: {
        name: 'Kwame Asante',
        role: 'Import Manager',
        organization: 'Ghana Trading Co.'
      },
      reason: 'Valuation discrepancy due to special discount',
      justification: 'The invoice value reflects a legitimate bulk discount from supplier. Market price analysis doesn\'t account for our long-term supplier relationship and volume commitments.',
      urgency: 'high',
      status: 'pending',
      timestamp: '2025-06-23T09:30:00Z'
    },
    {
      id: '2',
      shipmentId: 'SHP-2025-004',
      shipmentInfo: {
        blAwb: 'B/L-789015',
        consignee: 'Tamale Trading',
        value: 45000,
        riskScore: 78.9,
        originalVerdict: 'FROZEN'
      },
      requestType: 'override',
      requestor: {
        name: 'Ama Mensah',
        role: 'Senior Officer',
        organization: 'Ghana Revenue Authority'
      },
      reason: 'AEO status with clean history',
      justification: 'Importer has AEO certification and 5-year clean compliance record. Recommend release with minimal inspection.',
      urgency: 'medium',
      status: 'pending',
      timestamp: '2025-06-23T11:15:00Z'
    },
    {
      id: '3',
      shipmentId: 'SHP-2025-007',
      shipmentInfo: {
        blAwb: 'B/L-789018',
        consignee: 'Kumasi Distributors',
        value: 25000,
        riskScore: 45.2,
        originalVerdict: 'INSPECT'
      },
      requestType: 'review',
      requestor: {
        name: 'Kojo Owusu',
        role: 'Investigation Team Lead',
        organization: 'Customs Investigation Unit'
      },
      reason: 'Suspicious pattern detected',
      justification: 'Multiple shipments from same supplier showing similar valuation patterns. Recommend thorough investigation.',
      urgency: 'critical',
      status: 'approved',
      timestamp: '2025-06-22T16:45:00Z',
      reviewedBy: 'Commissioner Smith',
      reviewDate: '2025-06-22T18:30:00Z',
      reviewNotes: 'Approved for full investigation. Coordinate with MPS for physical inspection.'
    }
  ]

  const getRequestTypeColor = (type: string) => {
    switch (type) {
      case 'override': return 'default'
      case 'appeal': return 'secondary'
      case 'review': return 'outline'
      default: return 'default'
    }
  }

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'critical': return 'destructive'
      case 'high': return 'destructive'
      case 'medium': return 'default'
      case 'low': return 'secondary'
      default: return 'default'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'default'
      case 'approved': return 'default'
      case 'rejected': return 'destructive'
      case 'escalated': return 'secondary'
      default: return 'default'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4" />
      case 'approved': return <CheckCircle className="h-4 w-4" />
      case 'rejected': return <XCircle className="h-4 w-4" />
      case 'escalated': return <AlertTriangle className="h-4 w-4" />
      default: return <Clock className="h-4 w-4" />
    }
  }

  const canReview = () => {
    return userRole === 'commissioner' || userRole === 'investigator'
  }

  const handleReview = () => {
    if (!selectedRequest || !canReview()) return
    
    // In a real implementation, this would call an API
    console.log('Review decision:', {
      requestId: selectedRequest.id,
      decision: reviewDecision,
      notes: reviewNotes,
      reviewer: userRole
    })
    
    // Reset form
    setReviewNotes('')
    setReviewDecision('approve')
    setSelectedRequest(null)
  }

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString()
  }

  const pendingRequests = decisionRequests.filter(req => req.status === 'pending')
  const completedRequests = decisionRequests.filter(req => req.status !== 'pending')

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Decision Management
            <Badge variant="outline" className="flex items-center space-x-1">
              <Shield className="h-3 w-3" />
              <span>{userRole}</span>
            </Badge>
          </CardTitle>
          <CardDescription>
            Review and manage override requests, appeals, and special reviews
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Pending Review:</span>
              <p className="font-medium text-orange-600">{pendingRequests.length}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Approved Today:</span>
              <p className="font-medium text-green-600">3</p>
            </div>
            <div>
              <span className="text-muted-foreground">Rejected Today:</span>
              <p className="font-medium text-red-600">1</p>
            </div>
            <div>
              <span className="text-muted-foreground">Escalated:</span>
              <p className="font-medium text-blue-600">2</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Decision Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Requests List */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Pending Requests</CardTitle>
              <CardDescription>
                Requests requiring your attention and review
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-96">
                <div className="space-y-3">
                  {pendingRequests.map((request) => (
                    <div
                      key={request.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                      onClick={() => setSelectedRequest(request)}
                    >
                      <div className="flex items-center space-x-4">
                        <div className="flex flex-col">
                          <div className="flex items-center space-x-2">
                            <span className="font-medium">{request.shipmentId}</span>
                            <Badge variant={getRequestTypeColor(request.requestType)}>
                              {request.requestType}
                            </Badge>
                            <Badge variant={getUrgencyColor(request.urgency)}>
                              {request.urgency}
                            </Badge>
                          </div>
                          <span className="text-sm text-muted-foreground">{request.shipmentInfo.consignee}</span>
                          <div className="flex items-center space-x-2 mt-1">
                            <span className="text-xs text-muted-foreground">
                              Risk Score: {request.shipmentInfo.riskScore.toFixed(1)}
                            </span>
                            <span className="text-xs text-muted-foreground">•</span>
                            <span className="text-xs text-muted-foreground">
                              {request.shipmentInfo.originalVerdict}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="text-right">
                          <div className="text-xs text-muted-foreground">
                            {formatTimestamp(request.timestamp)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {request.requestor.name}
                          </div>
                        </div>
                        {getStatusIcon(request.status)}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Completed Requests */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Completed Requests</CardTitle>
              <CardDescription>
                Recently processed requests and their outcomes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-64">
                <div className="space-y-3">
                  {completedRequests.map((request) => (
                    <div
                      key={request.id}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div className="flex items-center space-x-4">
                        <div className="flex flex-col">
                          <div className="flex items-center space-x-2">
                            <span className="font-medium text-sm">{request.shipmentId}</span>
                            <Badge variant={getStatusColor(request.status)} className="text-xs">
                              {request.status}
                            </Badge>
                          </div>
                          <span className="text-xs text-muted-foreground">{request.shipmentInfo.consignee}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-muted-foreground">
                          Reviewed by {request.reviewedBy}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {request.reviewDate && formatTimestamp(request.reviewDate)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Review Panel */}
        <div className="lg:col-span-1">
          {selectedRequest ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Review Request
                  <Badge variant={getUrgencyColor(selectedRequest.urgency)}>
                    {selectedRequest.urgency}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-medium">Shipment</Label>
                  <p className="text-sm text-muted-foreground">{selectedRequest.shipmentId}</p>
                  <p className="text-xs text-muted-foreground">{selectedRequest.shipmentInfo.blAwb}</p>
                </div>

                <div>
                  <Label className="text-sm font-medium">Request Type</Label>
                  <Badge variant={getRequestTypeColor(selectedRequest.requestType)}>
                    {selectedRequest.requestType}
                  </Badge>
                </div>

                <div>
                  <Label className="text-sm font-medium">Requestor</Label>
                  <p className="text-sm text-muted-foreground">{selectedRequest.requestor.name}</p>
                  <p className="text-xs text-muted-foreground">{selectedRequest.requestor.role}</p>
                  <p className="text-xs text-muted-foreground">{selectedRequest.requestor.organization}</p>
                </div>

                <div>
                  <Label className="text-sm font-medium">Reason</Label>
                  <p className="text-sm text-muted-foreground">{selectedRequest.reason}</p>
                </div>

                <div>
                  <Label className="text-sm font-medium">Justification</Label>
                  <p className="text-sm text-muted-foreground">{selectedRequest.justification}</p>
                </div>

                <div>
                  <Label className="text-sm font-medium">Original Decision</Label>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-muted-foreground">
                      Risk Score: {selectedRequest.shipmentInfo.riskScore.toFixed(1)}
                    </span>
                    <Badge variant="outline">{selectedRequest.shipmentInfo.originalVerdict}</Badge>
                  </div>
                </div>

                {canReview() && (
                  <div className="space-y-3 pt-4 border-t">
                    <Label className="text-sm font-medium">Your Decision</Label>
                    <Select value={reviewDecision} onValueChange={(value: any) => setReviewDecision(value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="approve">Approve Request</SelectItem>
                        <SelectItem value="reject">Reject Request</SelectItem>
                        <SelectItem value="escalate">Escalate to Commissioner</SelectItem>
                      </SelectContent>
                    </Select>

                    <Label className="text-sm font-medium">Review Notes</Label>
                    <Textarea
                      placeholder="Provide justification for your decision..."
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                      rows={4}
                    />

                    <div className="flex space-x-2">
                      <Button size="sm" className="flex-1" onClick={handleReview}>
                        <Send className="h-4 w-4 mr-2" />
                        Submit Review
                      </Button>
                      <Button size="sm" variant="outline" className="flex-1">
                        <Eye className="h-4 w-4 mr-2" />
                        View Full Details
                      </Button>
                    </div>
                  </div>
                )}

                {!canReview() && (
                  <Alert>
                    <Shield className="h-4 w-4" />
                    <AlertTitle>View Only Access</AlertTitle>
                    <AlertDescription>
                      Your role ({userRole}) can view requests but cannot approve or reject them.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="flex items-center justify-center h-64">
                <div className="text-center text-muted-foreground">
                  <MessageSquare className="h-12 w-12 mx-auto mb-4" />
                  <p>Select a request to review</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}