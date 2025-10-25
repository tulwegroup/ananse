'use client'

import { useState, useEffect, useRef } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { 
  Bell, 
  X, 
  AlertTriangle, 
  CheckCircle, 
  XCircle,
  Info,
  Shield,
  Eye,
  Clock,
  Zap,
  Brain,
  Search
} from 'lucide-react'

interface AnimatedNotification {
  id: string
  type: 'RISK_HIGH' | 'RISK_CRITICAL' | 'SANCTIONS_HIT' | 'DOCUMENT_FORGERY' | 'COLLUSION_DETECTED' | 'INSIDER_THREAT' | 'AGENT_ACTIVITY' | 'SYSTEM'
  title: string
  message: string
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  timestamp: string
  metadata?: any
  agentName?: string
  action?: string
}

interface AnimatedNotificationsProps {
  className?: string
}

export function AnimatedNotifications({ className }: AnimatedNotificationsProps) {
  const [notifications, setNotifications] = useState<AnimatedNotification[]>([])
  const [visibleNotifications, setVisibleNotifications] = useState<AnimatedNotification[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)

  // Mock notification data with consistent timestamps
  const getMockNotifications = (): AnimatedNotification[] => [
    {
      id: '1',
      type: 'AGENT_ACTIVITY',
      title: 'ValuationAgent Processing',
      message: 'Analyzing shipment SHP-2025-001 for price discrepancies',
      severity: 'LOW',
      timestamp: '2025-06-20T10:30:00.000Z',
      agentName: 'ValuationAgent',
      action: 'processing'
    },
    {
      id: '2',
      type: 'RISK_CRITICAL',
      title: 'Critical Risk Detected',
      message: 'Shipment SHP-2025-004 flagged for sanctions review',
      severity: 'CRITICAL',
      timestamp: '2025-06-20T10:25:00.000Z'
    },
    {
      id: '3',
      type: 'AGENT_ACTIVITY',
      title: 'DocumentAgent Complete',
      message: 'Document verification completed for SHP-2025-002',
      severity: 'LOW',
      timestamp: '2025-06-20T10:20:00.000Z',
      agentName: 'DocumentAgent',
      action: 'completed'
    },
    {
      id: '4',
      type: 'COLLUSION_DETECTED',
      title: 'Collusion Pattern Alert',
      message: 'Suspicious triadic pattern detected in network',
      severity: 'HIGH',
      timestamp: '2025-06-20T10:15:00.000Z'
    },
    {
      id: '5',
      type: 'AGENT_ACTIVITY',
      title: 'GraphAgent Running',
      message: 'Analyzing network relationships for shipment SHP-2025-003',
      severity: 'LOW',
      timestamp: '2025-06-20T10:10:00.000Z',
      agentName: 'GraphAgent',
      action: 'running'
    }
  ]

  useEffect(() => {
    const mockNotifications = getMockNotifications()
    setNotifications(mockNotifications)
    setVisibleNotifications(mockNotifications.slice(0, 3))

    // Simulate real-time notifications
    const interval = setInterval(() => {
      const agentTypes = ['ValuationAgent', 'DocumentAgent', 'GraphAgent', 'ImageAgent']
      const shipmentNumbers = ['001', '002', '003', '004', '005']
      const currentIndex = Math.floor(Date.now() / 4000) % agentTypes.length
      const shipmentIndex = Math.floor(Date.now() / 4000) % shipmentNumbers.length
      
      const newNotification: AnimatedNotification = {
        id: Date.now().toString(),
        type: 'AGENT_ACTIVITY',
        title: `${agentTypes[currentIndex]} Activity`,
        message: `Processing shipment SHP-2025-${shipmentNumbers[shipmentIndex]}`,
        severity: 'LOW',
        timestamp: '2025-06-20T10:30:00.000Z',
        agentName: agentTypes[currentIndex],
        action: 'processing'
      }
      
      setNotifications(prev => [newNotification, ...prev].slice(0, 20))
    }, 4000)

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    // Auto-scroll notifications
    const scrollInterval = setInterval(() => {
      if (scrollRef.current) {
        const scrollElement = scrollRef.current
        if (scrollElement.scrollTop >= scrollElement.scrollHeight - scrollElement.clientHeight - 100) {
          // Load more notifications when near bottom
          setVisibleNotifications(prev => {
            const currentLength = prev.length
            const newLength = Math.min(currentLength + 1, notifications.length)
            return notifications.slice(0, newLength)
          })
        }
      }
    }, 2000)

    return () => clearInterval(scrollInterval)
  }, [notifications])

  const getNotificationIcon = (type: string, action?: string) => {
    switch (type) {
      case 'RISK_CRITICAL':
      case 'RISK_HIGH':
        return <AlertTriangle className="h-4 w-4 text-red-500" />
      case 'SANCTIONS_HIT':
        return <XCircle className="h-4 w-4 text-red-500" />
      case 'COLLUSION_DETECTED':
        return <Shield className="h-4 w-4 text-orange-500" />
      case 'DOCUMENT_FORGERY':
        return <XCircle className="h-4 w-4 text-red-500" />
      case 'INSIDER_THREAT':
        return <Shield className="h-4 w-4 text-orange-500" />
      case 'AGENT_ACTIVITY':
        if (action === 'processing') return <Brain className="h-4 w-4 text-blue-500 animate-pulse" />
        if (action === 'running') return <Zap className="h-4 w-4 text-yellow-500 animate-pulse" />
        if (action === 'completed') return <CheckCircle className="h-4 w-4 text-green-500" />
        return <Brain className="h-4 w-4 text-blue-500" />
      default:
        return <Info className="h-4 w-4 text-blue-500" />
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return 'border-red-500 bg-red-50'
      case 'HIGH': return 'border-orange-500 bg-orange-50'
      case 'MEDIUM': return 'border-yellow-500 bg-yellow-50'
      case 'LOW': return 'border-blue-500 bg-blue-50'
      default: return 'border-gray-500 bg-gray-50'
    }
  }

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffSecs = Math.floor(diffMs / 1000)
    
    if (diffSecs < 60) return 'just now'
    if (diffSecs < 3600) return `${Math.floor(diffSecs / 60)}m ago`
    return date.toLocaleTimeString()
  }

  const dismissNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id))
    setVisibleNotifications(prev => prev.filter(n => n.id !== id))
  }

  return (
    <div className={`relative ${className}`}>
      <Card className="h-32 overflow-hidden">
        <CardContent className="p-0 h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-3 border-b bg-gradient-to-r from-blue-50 to-purple-50">
            <div className="flex items-center space-x-2">
              <Bell className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium">Live Activity Feed</span>
              <Badge variant="secondary" className="text-xs">
                {notifications.length}
              </Badge>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-xs text-muted-foreground">LIVE</span>
            </div>
          </div>

          {/* Scrolling Notifications */}
          <div 
            ref={scrollRef}
            className="h-24 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100"
          >
            <div className="space-y-1 p-2">
              {visibleNotifications.map((notification, index) => (
                <div
                  key={notification.id}
                  className={cn(
                    'flex items-start space-x-2 p-2 rounded-lg border text-xs animate-in slide-in-from-top-2 duration-300',
                    getSeverityColor(notification.severity),
                    index === 0 && 'border-l-4'
                  )}
                >
                  <div className="flex-shrink-0 mt-0.5">
                    {getNotificationIcon(notification.type, notification.action)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="font-medium truncate">{notification.title}</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => dismissNotification(notification.id)}
                        className="h-4 w-4 p-0 ml-1"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                    <p className="text-muted-foreground truncate">{notification.message}</p>
                    <div className="flex items-center space-x-2 mt-1">
                      <span className="text-muted-foreground">{formatTimestamp(notification.timestamp)}</span>
                      {notification.agentName && (
                        <>
                          <span>•</span>
                          <span className="text-blue-600">{notification.agentName}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Scroll Indicator */}
          {visibleNotifications.length < notifications.length && (
            <div className="absolute bottom-0 left-0 right-0 h-4 bg-gradient-to-t from-white to-transparent pointer-events-none"></div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}