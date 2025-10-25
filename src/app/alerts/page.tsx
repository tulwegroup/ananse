'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Bell, AlertTriangle, CheckCircle, XCircle, Info, Shield } from 'lucide-react'

export default function AlertsPage() {
  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">System Alerts</h1>
          <p className="text-muted-foreground">Monitor and manage system alerts and notifications</p>
        </div>
        <Badge variant="destructive" className="flex items-center space-x-1">
          <Bell className="h-3 w-3" />
          <span>3 Active</span>
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              <span>Critical Alerts</span>
            </CardTitle>
            <CardDescription>Immediate attention required</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert variant="destructive">
              <XCircle className="h-4 w-4" />
              <AlertTitle>Sanctions Hit Detected</AlertTitle>
              <AlertDescription>
                Shipment SHP-2025-004 matches sanctions watchlist. Auto-block initiated.
              </AlertDescription>
            </Alert>
            <Alert variant="destructive">
              <Shield className="h-4 w-4" />
              <AlertTitle>System Performance Degradation</AlertTitle>
              <AlertDescription>
                ValuationAgent response time exceeded threshold. Investigation required.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Info className="h-5 w-5 text-blue-500" />
              <span>Information</span>
            </CardTitle>
            <CardDescription>System updates and notifications</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertTitle>Model Update Complete</AlertTitle>
              <AlertDescription>
                GraphAgent model updated to version 2.1.3 with improved accuracy.
              </AlertDescription>
            </Alert>
            <Alert>
              <Info className="h-4 w-4" />
              <AlertTitle>Scheduled Maintenance</AlertTitle>
              <AlertDescription>
                System maintenance scheduled for 02:00 UTC tomorrow.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}