'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { 
  Bell, 
  X, 
  CheckCircle, 
  AlertTriangle, 
  XCircle,
  Info,
  Shield,
  Eye,
  Clock,
  User,
  Ship,
  DollarSign
} from 'lucide-react'

interface Notification {
  id: string
  type: 'RISK_HIGH' | 'RISK_CRITICAL' | 'SANCTIONS_HIT' | 'DOCUMENT_FORGERY' | 'COLLUSION_DETECTED' | 'INSIDER_THREAT' | 'DECISION_REQUIRED' | 'ESCALATION' | 'SYSTEM'
  title: string
  message: string
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  status: 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED' | 'DISMISSED'
  shipmentId?: string
  shipmentInfo?: {
    shipmentId: string
    consignee: string
    riskScore: number
    verdict: string
  }
  timestamp: string
  metadata?: any
}

interface NotificationSystemProps {
  userId: string
  userRole: string
}

export function NotificationSystem({ userId, userRole }: NotificationSystemProps) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

  // Mock notifications
  const mockNotifications: Notification[] = [
    {
      id: '1',
      type: 'RISK_CRITICAL',
      title: 'Critical Risk Detected',
      message: 'Shipment SHP-2025-001 has critical risk score of 87.3. Immediate attention required.',
      severity: 'CRITICAL',
      status: 'ACTIVE',
      shipmentId: 'SHP-2025-001',
      shipmentInfo: {
        shipmentId: 'SHP-2025-001',
        consignee: 'Ghana Trading Co.',
        riskScore: 87.3,
        verdict: 'BLOCKED'
      },
      timestamp: '2025-06-23T12:30:00Z',
      metadata: {
        requiresAction: true,
        actionType: 'review',
        escalation: 'commissioner'
      }
    },
    {
      id: '2',
      type: 'SANCTIONS_HIT',
      title: 'Sanctions List Match',
      message: 'Potential sanctions hit detected for shipment SHP-2025-004. Auto-block initiated.',
      severity: 'CRITICAL',
      status: 'ACTIVE',
      shipmentId: 'SHP-2025-004',
      shipmentInfo: {
        shipmentId: 'SHP-2025-004',
        consignee: 'Tamale Trading',
        riskScore: 78.9,
        verdict: 'BLOCKED'
      },
      timestamp: '2025-06-23T11:45:00Z',
      metadata: {
        requiresAction: true,
        actionType: 'investigation',
        autoBlocked: true
      }
    },
    {
      id: '3',
      type: 'DECISION_REQUIRED',
      title: 'Override Request Pending',
      message: 'Commissioner approval required for shipment SHP-2025-002 override request.',
      severity: 'HIGH',
      status: 'ACTIVE',
      shipmentId: 'SHP-2025-002',
      shipmentInfo: {
        shipmentId: 'SHP-2025-002',
        consignee: 'Accra Imports Ltd',
        riskScore: 45.2,
        verdict: 'INSPECT'
      },
      timestamp: '2025-06-23T10:15:00Z',
      metadata: {
        requiresAction: true,
        actionType: 'override',
        requestor: 'Ama Mensah'
      }
    },
    {
      id: '4',
      type: 'COLLUSION_DETECTED',
      title: 'Collusion Pattern Alert',
      message: 'Suspicious triadic pattern detected between importer, forwarder, and officer.',
      severity: 'HIGH',
      status: 'ACKNOWLEDGED',
      shipmentId: 'SHP-2025-003',
      shipmentInfo: {
        shipmentId: 'SHP-2025-003',
        consignee: 'Kumasi Distributors',
        riskScore: 52.1,
        verdict: 'INSPECT'
      },
      timestamp: '2025-06-23T09:30:00Z',
      metadata: {
        requiresAction: false,
        patternType: 'triadic',
        entities: ['importer', 'forwarder', 'officer']
      }
    },
    {
      id: '5',
      type: 'SYSTEM',
      title: 'System Maintenance',
      message: 'Scheduled maintenance will begin at 02:00 UTC. System may be unavailable for 30 minutes.',
      severity: 'LOW',
      status: 'ACTIVE',
      timestamp: '2025-06-23T08:00:00Z',
      metadata: {
        requiresAction: false,
        maintenanceWindow: '02:00-02:30 UTC'
      }
    }
  ]

  useEffect(() => {
    setNotifications(mockNotifications)
    setUnreadCount(mockNotifications.filter(n => n.status === 'ACTIVE').length)

    // Simulate real-time updates
    const interval = setInterval(() => {
      const newNotification: Notification = {
        id: Date.now().toString(),
        type: 'RISK_HIGH',
        title: 'New High Risk Shipment',
        message: `Shipment SHP-2025-${Math.floor(Math.random() * 1000)} flagged for inspection.`,
        severity: 'HIGH',
        status: 'ACTIVE',
        timestamp: new Date().toISOString(),
        metadata: {
          requiresAction: false
        }
      }
      
      setNotifications(prev => [newNotification, ...prev].slice(0, 50))
      setUnreadCount(prev => prev + 1)
    }, 30000) // New notification every 30 seconds

    return () => clearInterval(interval)
  }, [])

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'RISK_CRITICAL':
      case 'RISK_HIGH':
        return <AlertTriangle className="h-4 w-4" />
      case 'SANCTIONS_HIT':
        return <XCircle className="h-4 w-4" />
      case 'DECISION_REQUIRED':
        return <User className="h-4 w-4" />
      case 'COLLUSION_DETECTED':
        return <Shield className="h-4 w-4" />
      case 'DOCUMENT_FORGERY':
        return <XCircle className="h-4 w-4" />
      case 'INSIDER_THREAT':
        return <Shield className="h-4 w-4" />
      case 'ESCALATION':
        return <AlertTriangle className="h-4 w-4" />
      default:
        return <Info className="h-4 w-4" />
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return 'destructive'
      case 'HIGH': return 'destructive'
      case 'MEDIUM': return 'default'
      case 'LOW': return 'secondary'
      default: return 'default'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'default'
      case 'ACKNOWLEDGED': return 'secondary'
      case 'RESOLVED': return 'outline'
      case 'DISMISSED': return 'outline'
      default: return 'default'
    }
  }

  const handleAcknowledge = (notificationId: string) => {
    setNotifications(prev => 
      prev.map(n => n.id === notificationId ? { ...n, status: 'ACKNOWLEDGED' } : n)
    )
    setUnreadCount(prev => Math.max(0, prev - 1))
  }

  const handleDismiss = (notificationId: string) => {
    setNotifications(prev => 
      prev.map(n => n.id === notificationId ? { ...n, status: 'DISMISSED' } : n)
    )
    setUnreadCount(prev => Math.max(0, prev - 1))
  }

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    
    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`
    return date.toLocaleDateString()
  }

  const activeNotifications = notifications.filter(n => n.status !== 'DISMISSED')
  const unreadNotifications = notifications.filter(n => n.status === 'ACTIVE')

  return (
    <div className="relative">
      {/* Notification Bell */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className="relative"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <Badge 
            variant="destructive" 
            className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 text-xs"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </Badge>
        )}
      </Button>

      {/* Notification Panel */}
      {isOpen && (
        <Card className="absolute right-0 top-12 w-96 max-h-96 shadow-lg z-50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Notifications</CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <CardDescription>
              {unreadCount} unread notifications
            </CardDescription>
          </CardHeader>
          
          <CardContent className="p-0">
            <ScrollArea className="h-80">
              <div className="space-y-2 p-4">
                {activeNotifications.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <CheckCircle className="h-12 w-12 mx-auto mb-4" />
                    <p>All caught up!</p>
                    <p className="text-sm">No new notifications</p>
                  </div>
                ) : (
                  activeNotifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`p-3 border rounded-lg space-y-2 ${
                        notification.status === 'ACTIVE' ? 'bg-muted/50' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-2">
                          {getNotificationIcon(notification.type)}
                          <div className="flex-1">
                            <div className="flex items-center space-x-2">
                              <h4 className="font-medium text-sm">{notification.title}</h4>
                              <Badge variant={getSeverityColor(notification.severity)} className="text-xs">
                                {notification.severity}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              {notification.message}
                            </p>
                            
                            {notification.shipmentInfo && (
                              <div className="mt-2 p-2 bg-background rounded text-xs">
                                <div className="flex items-center justify-between">
                                  <span className="font-medium">{notification.shipmentInfo.shipmentId}</span>
                                  <span className="text-muted-foreground">
                                    Risk: {notification.shipmentInfo.riskScore.toFixed(1)}
                                  </span>
                                </div>
                                <div className="text-muted-foreground">
                                  {notification.shipmentInfo.consignee}
                                </div>
                              </div>
                            )}
                            
                            <div className="flex items-center justify-between mt-2">
                              <span className="text-xs text-muted-foreground">
                                {formatTimestamp(notification.timestamp)}
                              </span>
                              <div className="flex space-x-1">
                                {notification.status === 'ACTIVE' && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 px-2 text-xs"
                                    onClick={() => handleAcknowledge(notification.id)}
                                  >
                                    <CheckCircle className="h-3 w-3 mr-1" />
                                    Ack
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 px-2 text-xs"
                                  onClick={() => handleDismiss(notification.id)}
                                >
                                  <X className="h-3 w-3 mr-1" />
                                  Dismiss
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  )
}