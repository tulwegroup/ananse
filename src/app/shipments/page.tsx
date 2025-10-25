'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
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
  RefreshCw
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
  }
  forwarder: {
    name: string
  }
  portOfLoading: string
  portOfDischarge: string
  eta: string
  value: number
  status: 'processing' | 'completed' | 'pending'
  createdAt: string
}

export default function ShipmentsPage() {
  const [shipments, setShipments] = useState<Shipment[]>([])
  const [filteredShipments, setFilteredShipments] = useState<Shipment[]>([])
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [verdictFilter, setVerdictFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(true)

  // Mock data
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
        }
      ],
      consignee: {
        name: 'Ghana Trading Co.',
        country: 'GH'
      },
      forwarder: {
        name: 'Global Logistics Ltd'
      },
      portOfLoading: 'Shanghai',
      portOfDischarge: 'Tema',
      eta: '2025-06-23T08:00:00Z',
      value: 10000,
      status: 'completed',
      createdAt: '2025-06-22T14:30:00Z'
    }
  ]

  useEffect(() => {
    setShipments(mockShipments)
    setFilteredShipments(mockShipments)
    setIsLoading(false)
  }, [])

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Shipments</h1>
      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground">Shipments management page - under construction</p>
        </CardContent>
      </Card>
    </div>
  )
}