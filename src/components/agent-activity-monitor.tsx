'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import { 
  Brain, 
  Activity, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  Zap,
  BarChart3,
  Eye,
  Settings,
  Play,
  Pause,
  RefreshCw
} from 'lucide-react'

interface AgentActivity {
  id: string
  name: string
  type: 'VALUATION' | 'DOCUMENT' | 'HS_CHECK' | 'IMAGE' | 'ROUTE' | 'GRAPH' | 'INSIDER' | 'SANCTIONS'
  status: 'ACTIVE' | 'IDLE' | 'PROCESSING' | 'ERROR' | 'MAINTENANCE'
  currentTask?: string
  processingTime?: number
  successRate: number
  avgResponseTime: number
  tasksProcessed: number
  lastActivity: string
  health: number // 0-100
  memoryUsage: number
  cpuUsage: number
}

interface AgentActivityMonitorProps {
  className?: string
}

export function AgentActivityMonitor({ className }: AgentActivityMonitorProps) {
  const [agents, setAgents] = useState<AgentActivity[]>([])
  const [isAutoRefresh, setIsAutoRefresh] = useState(true)
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null)

  // Mock agent data with consistent timestamps
  const getMockAgents = (): AgentActivity[] => [
    {
      id: '1',
      name: 'ValuationAgent',
      type: 'VALUATION',
      status: 'PROCESSING',
      currentTask: 'SHP-2025-001 - Price analysis',
      processingTime: 124,
      successRate: 94.2,
      avgResponseTime: 125,
      tasksProcessed: 1247,
      lastActivity: '2025-06-20T10:30:00.000Z',
      health: 95,
      memoryUsage: 67,
      cpuUsage: 42
    },
    {
      id: '2',
      name: 'DocumentAgent',
      type: 'DOCUMENT',
      status: 'ACTIVE',
      currentTask: 'SHP-2025-002 - OCR processing',
      processingTime: 210,
      successRate: 91.8,
      avgResponseTime: 210,
      tasksProcessed: 1198,
      lastActivity: '2025-06-20T10:29:00.000Z',
      health: 88,
      memoryUsage: 73,
      cpuUsage: 58
    },
    {
      id: '3',
      name: 'GraphAgent',
      type: 'GRAPH',
      status: 'PROCESSING',
      currentTask: 'SHP-2025-003 - Network analysis',
      processingTime: 180,
      successRate: 88.5,
      avgResponseTime: 180,
      tasksProcessed: 892,
      lastActivity: '2025-06-20T10:28:00.000Z',
      health: 92,
      memoryUsage: 61,
      cpuUsage: 71
    },
    {
      id: '4',
      name: 'ImageAgent',
      type: 'IMAGE',
      status: 'IDLE',
      successRate: 86.9,
      avgResponseTime: 350,
      tasksProcessed: 654,
      lastActivity: '2025-06-20T10:26:00.000Z',
      health: 85,
      memoryUsage: 45,
      cpuUsage: 12
    },
    {
      id: '5',
      name: 'RouteAgent',
      type: 'ROUTE',
      status: 'ACTIVE',
      currentTask: 'SHP-2025-004 - AIS verification',
      processingTime: 95,
      successRate: 92.1,
      avgResponseTime: 95,
      tasksProcessed: 1247,
      lastActivity: '2025-06-20T10:27:00.000Z',
      health: 97,
      memoryUsage: 52,
      cpuUsage: 38
    },
    {
      id: '6',
      name: 'HSCheckAgent',
      type: 'HS_CHECK',
      status: 'PROCESSING',
      currentTask: 'SHP-2025-005 - Classification',
      processingTime: 145,
      successRate: 89.7,
      avgResponseTime: 145,
      tasksProcessed: 1123,
      lastActivity: '2025-06-20T10:25:00.000Z',
      health: 90,
      memoryUsage: 58,
      cpuUsage: 65
    },
    {
      id: '7',
      name: 'InsiderAgent',
      type: 'INSIDER',
      status: 'ACTIVE',
      successRate: 93.1,
      avgResponseTime: 110,
      tasksProcessed: 987,
      lastActivity: '2025-06-20T10:24:00.000Z',
      health: 94,
      memoryUsage: 49,
      cpuUsage: 29
    },
    {
      id: '8',
      name: 'SanctionsAgent',
      type: 'SANCTIONS',
      status: 'MAINTENANCE',
      successRate: 99.8,
      avgResponseTime: 45,
      tasksProcessed: 2341,
      lastActivity: '2025-06-20T10:20:00.000Z',
      health: 75,
      memoryUsage: 31,
      cpuUsage: 8
    }
  ]

  useEffect(() => {
    const mockAgents = getMockAgents()
    setAgents(mockAgents)

    if (isAutoRefresh) {
      const interval = setInterval(() => {
        setAgents(prevAgents => 
          prevAgents.map((agent, index) => ({
            ...agent,
            processingTime: agent.status === 'PROCESSING' ? 
              Math.max(0, (agent.processingTime || 0) - 1) : undefined,
            health: Math.max(0, Math.min(100, agent.health + (index % 2 === 0 ? 1 : -1) * 2)),
            memoryUsage: Math.max(0, Math.min(100, agent.memoryUsage + (index % 3 === 0 ? 5 : -3))),
            cpuUsage: Math.max(0, Math.min(100, agent.cpuUsage + (index % 2 === 0 ? 8 : -5))),
            lastActivity: agent.status !== 'IDLE' ? '2025-06-20T10:30:00.000Z' : agent.lastActivity
          }))
        )
      }, 1000)

      return () => clearInterval(interval)
    }
  }, [isAutoRefresh])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-500'
      case 'PROCESSING': return 'bg-blue-500 animate-pulse'
      case 'IDLE': return 'bg-gray-500'
      case 'ERROR': return 'bg-red-500'
      case 'MAINTENANCE': return 'bg-yellow-500'
      default: return 'bg-gray-500'
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'default'
      case 'PROCESSING': return 'default'
      case 'IDLE': return 'secondary'
      case 'ERROR': return 'destructive'
      case 'MAINTENANCE': return 'secondary'
      default: return 'secondary'
    }
  }

  const getHealthColor = (health: number) => {
    if (health >= 90) return 'text-green-600'
    if (health >= 75) return 'text-yellow-600'
    if (health >= 60) return 'text-orange-600'
    return 'text-red-600'
  }

  const formatLastActivity = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffSecs = Math.floor(diffMs / 1000)
    
    if (diffSecs < 60) return 'just now'
    if (diffSecs < 3600) return `${Math.floor(diffSecs / 60)}m ago`
    return date.toLocaleTimeString()
  }

  const activeAgents = agents.filter(a => a.status === 'ACTIVE' || a.status === 'PROCESSING').length
  const avgHealth = agents.reduce((sum, a) => sum + a.health, 0) / agents.length
  const totalTasksProcessed = agents.reduce((sum, a) => sum + a.tasksProcessed, 0)

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Agent Activity Monitor</h2>
          <p className="text-muted-foreground">Real-time monitoring of AI detection agents</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsAutoRefresh(!isAutoRefresh)}
          >
            {isAutoRefresh ? <Pause className="h-4 w-4 mr-2" /> : <Play className="h-4 w-4 mr-2" />}
            {isAutoRefresh ? 'Pause' : 'Resume'}
          </Button>
          <Button variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Agents</CardTitle>
            <Brain className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeAgents}/{agents.length}</div>
            <p className="text-xs text-muted-foreground">
              {isAutoRefresh ? 'Live monitoring' : 'Paused'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Health</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getHealthColor(avgHealth)}`}>
              {avgHealth.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">System health</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tasks Processed</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalTasksProcessed.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Total tasks</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Response</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Math.round(agents.reduce((sum, a) => sum + a.avgResponseTime, 0) / agents.length)}ms
            </div>
            <p className="text-xs text-muted-foreground">Response time</p>
          </CardContent>
        </Card>
      </div>

      {/* Agent Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {agents.map((agent) => (
          <Card 
            key={agent.id} 
            className={`cursor-pointer transition-all hover:shadow-md ${
              selectedAgent === agent.id ? 'ring-2 ring-primary' : ''
            }`}
            onClick={() => setSelectedAgent(selectedAgent === agent.id ? null : agent.id)}
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className={`w-3 h-3 rounded-full ${getStatusColor(agent.status)}`}></div>
                  <CardTitle className="text-sm">{agent.name}</CardTitle>
                </div>
                <Badge variant={getStatusBadge(agent.status)} className="text-xs">
                  {agent.status}
                </Badge>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-3">
              {agent.currentTask && (
                <div>
                  <p className="text-xs text-muted-foreground">Current Task</p>
                  <p className="text-xs font-medium truncate">{agent.currentTask}</p>
                  {agent.processingTime !== undefined && (
                    <div className="flex items-center space-x-2 mt-1">
                      <div className="flex-1">
                        <Progress value={Math.max(0, 100 - agent.processingTime)} className="h-1" />
                      </div>
                      <span className="text-xs text-muted-foreground">{agent.processingTime}s</span>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <p className="text-muted-foreground">Success Rate</p>
                  <p className="font-medium">{agent.successRate.toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Response</p>
                  <p className="font-medium">{agent.avgResponseTime}ms</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Health</span>
                  <span className={`font-medium ${getHealthColor(agent.health)}`}>
                    {agent.health.toFixed(1)}%
                  </span>
                </div>
                <Progress value={agent.health} className="h-1" />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <p className="text-muted-foreground">Memory</p>
                  <div className="flex items-center space-x-1">
                    <Progress value={agent.memoryUsage} className="flex-1 h-1" />
                    <span>{agent.memoryUsage}%</span>
                  </div>
                </div>
                <div>
                  <p className="text-muted-foreground">CPU</p>
                  <div className="flex items-center space-x-1">
                    <Progress value={agent.cpuUsage} className="flex-1 h-1" />
                    <span>{agent.cpuUsage}%</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{agent.tasksProcessed.toLocaleString()} tasks</span>
                <span>{formatLastActivity(agent.lastActivity)}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Selected Agent Details */}
      {selectedAgent && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Agent Details: {agents.find(a => a.id === selectedAgent)?.name}
              <Button variant="outline" size="sm" onClick={() => setSelectedAgent(null)}>
                <Eye className="h-4 w-4 mr-2" />
                Close
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <h4 className="font-medium mb-3">Performance Metrics</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Success Rate:</span>
                    <span>{agents.find(a => a.id === selectedAgent)?.successRate.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Avg Response Time:</span>
                    <span>{agents.find(a => a.id === selectedAgent)?.avgResponseTime}ms</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tasks Processed:</span>
                    <span>{agents.find(a => a.id === selectedAgent)?.tasksProcessed.toLocaleString()}</span>
                  </div>
                </div>
              </div>
              
              <div>
                <h4 className="font-medium mb-3">Resource Usage</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Memory Usage:</span>
                    <span>{agents.find(a => a.id === selectedAgent)?.memoryUsage}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>CPU Usage:</span>
                    <span>{agents.find(a => a.id === selectedAgent)?.cpuUsage}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Health Status:</span>
                    <span className={getHealthColor(agents.find(a => a.id === selectedAgent)?.health || 0)}>
                      {agents.find(a => a.id === selectedAgent)?.health.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>
              
              <div>
                <h4 className="font-medium mb-3">Actions</h4>
                <div className="space-y-2">
                  <Button variant="outline" size="sm" className="w-full">
                    <Settings className="h-4 w-4 mr-2" />
                    Configure
                  </Button>
                  <Button variant="outline" size="sm" className="w-full">
                    <Activity className="h-4 w-4 mr-2" />
                    View Logs
                  </Button>
                  <Button variant="outline" size="sm" className="w-full">
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Restart
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}