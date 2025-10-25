'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  TrendingUp, 
  TrendingDown, 
  BarChart3, 
  PieChart, 
  Activity,
  Shield,
  XCircle,
  CheckCircle,
  Eye,
  DollarSign,
  Users,
  Ship,
  Calendar,
  Download,
  Filter
} from 'lucide-react'

interface AnalyticsData {
  overview: {
    totalProcessed: number
    averageRiskScore: number
    blockedRate: number
    inspectedRate: number
    releasedRate: number
    revenueProtected: number
    falsePositiveRate: number
    detectionRate: number
  }
  trends: {
    daily: Array<{
      date: string
      processed: number
      blocked: number
      inspected: number
      released: number
      avgRiskScore: number
    }>
    weekly: Array<{
      week: string
      processed: number
      blocked: number
      inspected: number
      released: number
      avgRiskScore: number
    }>
    monthly: Array<{
      month: string
      processed: number
      blocked: number
      inspected: number
      released: number
      avgRiskScore: number
    }>
  }
  modulePerformance: Array<{
    name: string
    accuracy: number
    precision: number
    recall: number
    falsePositiveRate: number
    avgProcessingTime: number
    totalProcessed: number
  }>
  riskDistribution: {
    low: number
    medium: number
    high: number
    critical: number
  }
  topRiskFactors: Array<{
    factor: string
    count: number
    percentage: number
    avgRiskScore: number
  }>
  consigneeAnalytics: Array<{
    name: string
    shipments: number
    avgRiskScore: number
    blockedCount: number
    revenueProtected: number
  }>
}

export function AnalyticsDashboard() {
  const [timeRange, setTimeRange] = useState('7d')
  const [selectedMetric, setSelectedMetric] = useState('overview')

  // Mock analytics data
  const analyticsData: AnalyticsData = {
    overview: {
      totalProcessed: 1247,
      averageRiskScore: 34.2,
      blockedRate: 3.2,
      inspectedRate: 18.5,
      releasedRate: 78.3,
      revenueProtected: 2450000,
      falsePositiveRate: 8.7,
      detectionRate: 92.3
    },
    trends: {
      daily: [
        { date: '2025-06-17', processed: 145, blocked: 5, inspected: 28, released: 112, avgRiskScore: 35.2 },
        { date: '2025-06-18', processed: 162, blocked: 7, inspected: 31, released: 124, avgRiskScore: 36.8 },
        { date: '2025-06-19', processed: 138, blocked: 4, inspected: 25, released: 109, avgRiskScore: 33.1 },
        { date: '2025-06-20', processed: 175, blocked: 8, inspected: 32, released: 135, avgRiskScore: 37.5 },
        { date: '2025-06-21', processed: 153, blocked: 6, inspected: 29, released: 118, avgRiskScore: 34.9 },
        { date: '2025-06-22', processed: 167, blocked: 5, inspected: 30, released: 132, avgRiskScore: 35.7 },
        { date: '2025-06-23', processed: 189, blocked: 9, inspected: 35, released: 145, avgRiskScore: 38.2 }
      ],
      weekly: [
        { week: 'Week 24', processed: 892, blocked: 28, inspected: 165, released: 699, avgRiskScore: 34.8 },
        { week: 'Week 25', processed: 945, blocked: 32, inspected: 178, released: 735, avgRiskScore: 35.9 }
      ],
      monthly: [
        { month: 'May', processed: 3680, blocked: 118, inspected: 682, released: 2880, avgRiskScore: 34.5 },
        { month: 'June', processed: 2837, blocked: 89, inspected: 525, released: 2223, avgRiskScore: 35.2 }
      ]
    },
    modulePerformance: [
      {
        name: 'ValuationAgent',
        accuracy: 94.2,
        precision: 89.7,
        recall: 91.3,
        falsePositiveRate: 5.8,
        avgProcessingTime: 125,
        totalProcessed: 1247
      },
      {
        name: 'DocumentAgent',
        accuracy: 91.8,
        precision: 87.2,
        recall: 88.9,
        falsePositiveRate: 8.2,
        avgProcessingTime: 210,
        totalProcessed: 1247
      },
      {
        name: 'GraphAgent',
        accuracy: 88.5,
        precision: 84.1,
        recall: 86.7,
        falsePositiveRate: 11.5,
        avgProcessingTime: 180,
        totalProcessed: 1247
      },
      {
        name: 'ImageAgent',
        accuracy: 86.9,
        precision: 82.3,
        recall: 85.1,
        falsePositiveRate: 13.1,
        avgProcessingTime: 350,
        totalProcessed: 892
      },
      {
        name: 'RouteAgent',
        accuracy: 92.1,
        precision: 88.6,
        recall: 90.2,
        falsePositiveRate: 7.9,
        avgProcessingTime: 95,
        totalProcessed: 1247
      }
    ],
    riskDistribution: {
      low: 65.2,
      medium: 24.8,
      high: 7.3,
      critical: 2.7
    },
    topRiskFactors: [
      { factor: 'Valuation Discrepancy', count: 89, percentage: 35.6, avgRiskScore: 67.8 },
      { factor: 'Document Forgery', count: 67, percentage: 26.8, avgRiskScore: 78.9 },
      { factor: 'HS Misclassification', count: 45, percentage: 18.0, avgRiskScore: 58.2 },
      { factor: 'Collusion Patterns', count: 32, percentage: 12.8, avgRiskScore: 72.4 },
      { factor: 'Route Anomalies', count: 17, percentage: 6.8, avgRiskScore: 52.1 }
    ],
    consigneeAnalytics: [
      { name: 'Ghana Trading Co.', shipments: 45, avgRiskScore: 28.3, blockedCount: 2, revenueProtected: 125000 },
      { name: 'Accra Imports Ltd', shipments: 38, avgRiskScore: 31.7, blockedCount: 3, revenueProtected: 189000 },
      { name: 'Kumasi Distributors', shipments: 32, avgRiskScore: 25.9, blockedCount: 1, revenueProtected: 78000 },
      { name: 'Tamale Trading', shipments: 28, avgRiskScore: 42.1, blockedCount: 5, revenueProtected: 234000 },
      { name: 'Tema Logistics', shipments: 24, avgRiskScore: 29.8, blockedCount: 2, revenueProtected: 156000 }
    ]
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat().format(num)
  }

  const getTrendIcon = (current: number, previous: number) => {
    if (current > previous) return <TrendingUp className="h-4 w-4 text-green-500" />
    if (current < previous) return <TrendingDown className="h-4 w-4 text-red-500" />
    return <Activity className="h-4 w-4 text-gray-500" />
  }

  const getPerformanceColor = (score: number) => {
    if (score >= 90) return 'text-green-600'
    if (score >= 80) return 'text-yellow-600'
    if (score >= 70) return 'text-orange-600'
    return 'text-red-600'
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Analytics & Reporting</h2>
          <p className="text-muted-foreground">Comprehensive analytics for Project Ananse</p>
        </div>
        <div className="flex items-center space-x-4">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="24h">Last 24h</SelectItem>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Processed</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNumber(analyticsData.overview.totalProcessed)}</div>
            <p className="text-xs text-muted-foreground">
              +12% from last period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Risk Score</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData.overview.averageRiskScore.toFixed(1)}</div>
            <p className="text-xs text-muted-foreground">
              +2.3 from last period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Revenue Protected</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(analyticsData.overview.revenueProtected)}</div>
            <p className="text-xs text-muted-foreground">
              +18% from last period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Detection Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData.overview.detectionRate.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              +1.2% from last period
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Analytics */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="modules">Module Performance</TabsTrigger>
          <TabsTrigger value="risk">Risk Analysis</TabsTrigger>
          <TabsTrigger value="consignees">Top Consignees</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Verdict Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Verdict Distribution</CardTitle>
                <CardDescription>Distribution of shipment decisions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Released</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Progress value={analyticsData.overview.releasedRate} className="w-24" />
                      <span className="text-sm font-medium">{analyticsData.overview.releasedRate.toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Eye className="h-4 w-4 text-yellow-500" />
                      <span className="text-sm">Inspected</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Progress value={analyticsData.overview.inspectedRate} className="w-24" />
                      <span className="text-sm font-medium">{analyticsData.overview.inspectedRate.toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <XCircle className="h-4 w-4 text-red-500" />
                      <span className="text-sm">Blocked</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Progress value={analyticsData.overview.blockedRate} className="w-24" />
                      <span className="text-sm font-medium">{analyticsData.overview.blockedRate.toFixed(1)}%</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Risk Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Risk Score Distribution</CardTitle>
                <CardDescription>Distribution of risk scores across all shipments</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Low Risk (0-40)</span>
                    <div className="flex items-center space-x-2">
                      <Progress value={analyticsData.riskDistribution.low} className="w-24" />
                      <span className="text-sm font-medium">{analyticsData.riskDistribution.low.toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Medium Risk (40-75)</span>
                    <div className="flex items-center space-x-2">
                      <Progress value={analyticsData.riskDistribution.medium} className="w-24" />
                      <span className="text-sm font-medium">{analyticsData.riskDistribution.medium.toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">High Risk (75-85)</span>
                    <div className="flex items-center space-x-2">
                      <Progress value={analyticsData.riskDistribution.high} className="w-24" />
                      <span className="text-sm font-medium">{analyticsData.riskDistribution.high.toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Critical Risk (85+)</span>
                    <div className="flex items-center space-x-2">
                      <Progress value={analyticsData.riskDistribution.critical} className="w-24" />
                      <span className="text-sm font-medium">{analyticsData.riskDistribution.critical.toFixed(1)}%</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Top Risk Factors */}
          <Card>
            <CardHeader>
              <CardTitle>Top Risk Factors</CardTitle>
              <CardDescription>Most common risk factors identified</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analyticsData.topRiskFactors.map((factor, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium">{index + 1}</span>
                      </div>
                      <div>
                        <p className="font-medium">{factor.factor}</p>
                        <p className="text-sm text-muted-foreground">
                          {factor.count} occurrences • Avg risk: {factor.avgRiskScore.toFixed(1)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold">{factor.percentage.toFixed(1)}%</div>
                      <Progress value={factor.percentage} className="w-20 mt-1" />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trends">
          <Card>
            <CardHeader>
              <CardTitle>Processing Trends</CardTitle>
              <CardDescription>Daily processing volumes and outcomes</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analyticsData.trends.daily.map((day, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-4">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="font-medium">{new Date(day.date).toLocaleDateString()}</p>
                        <p className="text-sm text-muted-foreground">
                          Avg risk: {day.avgRiskScore.toFixed(1)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-6 text-sm">
                      <div className="text-center">
                        <p className="font-medium">{day.processed}</p>
                        <p className="text-muted-foreground">Total</p>
                      </div>
                      <div className="text-center">
                        <p className="font-medium text-green-600">{day.released}</p>
                        <p className="text-muted-foreground">Released</p>
                      </div>
                      <div className="text-center">
                        <p className="font-medium text-yellow-600">{day.inspected}</p>
                        <p className="text-muted-foreground">Inspected</p>
                      </div>
                      <div className="text-center">
                        <p className="font-medium text-red-600">{day.blocked}</p>
                        <p className="text-muted-foreground">Blocked</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="modules">
          <Card>
            <CardHeader>
              <CardTitle>Module Performance</CardTitle>
              <CardDescription>Performance metrics for each detection module</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analyticsData.modulePerformance.map((module, index) => (
                  <div key={index} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-medium">{module.name}</h4>
                      <Badge variant="outline">{module.totalProcessed} processed</Badge>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Accuracy</p>
                        <p className={`font-medium ${getPerformanceColor(module.accuracy)}`}>
                          {module.accuracy.toFixed(1)}%
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Precision</p>
                        <p className={`font-medium ${getPerformanceColor(module.precision)}`}>
                          {module.precision.toFixed(1)}%
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Recall</p>
                        <p className={`font-medium ${getPerformanceColor(module.recall)}`}>
                          {module.recall.toFixed(1)}%
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Avg Time</p>
                        <p className="font-medium">{module.avgProcessingTime}ms</p>
                      </div>
                    </div>
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">False Positive Rate</span>
                        <span className={`font-medium ${getPerformanceColor(100 - module.falsePositiveRate)}`}>
                          {module.falsePositiveRate.toFixed(1)}%
                        </span>
                      </div>
                      <Progress value={module.falsePositiveRate} className="mt-1" />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="risk">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Risk Score Analysis</CardTitle>
                <CardDescription>Detailed breakdown of risk scores</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold">{analyticsData.overview.averageRiskScore.toFixed(1)}</div>
                    <p className="text-muted-foreground">Average Risk Score</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">False Positive Rate</p>
                      <p className="font-medium">{analyticsData.overview.falsePositiveRate.toFixed(1)}%</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Detection Rate</p>
                      <p className="font-medium">{analyticsData.overview.detectionRate.toFixed(1)}%</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Risk Mitigation</CardTitle>
                <CardDescription>Impact of risk detection</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold">{formatCurrency(analyticsData.overview.revenueProtected)}</div>
                    <p className="text-muted-foreground">Revenue Protected</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Shipments Blocked</p>
                      <p className="font-medium">
                        {Math.round(analyticsData.overview.totalProcessed * analyticsData.overview.blockedRate / 100)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Shipments Inspected</p>
                      <p className="font-medium">
                        {Math.round(analyticsData.overview.totalProcessed * analyticsData.overview.inspectedRate / 100)}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="consignees">
          <Card>
            <CardHeader>
              <CardTitle>Top Consignees</CardTitle>
              <CardDescription>Analytics for top importers by volume</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analyticsData.consigneeAnalytics.map((consignee, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium">{index + 1}</span>
                      </div>
                      <div>
                        <p className="font-medium">{consignee.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {consignee.shipments} shipments • Avg risk: {consignee.avgRiskScore.toFixed(1)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium">{formatCurrency(consignee.revenueProtected)}</div>
                      <div className="text-xs text-muted-foreground">
                        {consignee.blockedCount} blocked
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}