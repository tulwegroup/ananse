'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Eye, 
  Clock,
  TrendingUp,
  TrendingDown,
  Minus
} from 'lucide-react'

interface RiskModule {
  name: string
  score: number
  weight: number
  contribution: number
  status: 'normal' | 'warning' | 'critical'
  details: string
}

interface RiskScoreVisualizationProps {
  overallScore: number
  verdict: 'RELEASE' | 'INSPECT' | 'BLOCKED' | 'FROZEN'
  modules: RiskModule[]
  trend?: {
    direction: 'up' | 'down' | 'stable'
    change: number
    period: string
  }
}

export function RiskScoreVisualization({ 
  overallScore, 
  verdict, 
  modules, 
  trend 
}: RiskScoreVisualizationProps) {
  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-red-600'
    if (score >= 75) return 'text-orange-600'
    if (score >= 40) return 'text-yellow-600'
    return 'text-green-600'
  }

  const getScoreBgColor = (score: number) => {
    if (score >= 85) return 'bg-red-100'
    if (score >= 75) return 'bg-orange-100'
    if (score >= 40) return 'bg-yellow-100'
    return 'bg-green-100'
  }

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

  const getTrendIcon = (direction: string) => {
    switch (direction) {
      case 'up': return <TrendingUp className="h-4 w-4 text-red-500" />
      case 'down': return <TrendingDown className="h-4 w-4 text-green-500" />
      default: return <Minus className="h-4 w-4 text-gray-500" />
    }
  }

  const getModuleIcon = (status: string) => {
    switch (status) {
      case 'critical': return <XCircle className="h-4 w-4 text-red-500" />
      case 'warning': return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      default: return <CheckCircle className="h-4 w-4 text-green-500" />
    }
  }

  return (
    <div className="space-y-6">
      {/* Overall Score */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Overall Risk Assessment
            <Badge variant={getVerdictColor(verdict)} className="flex items-center space-x-1">
              {getVerdictIcon(verdict)}
              <span>{verdict}</span>
            </Badge>
          </CardTitle>
          <CardDescription>
            Comprehensive risk score based on multiple detection modules
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Score Display */}
            <div className="flex items-center justify-center">
              <div className={`relative w-32 h-32 rounded-full ${getScoreBgColor(overallScore)} flex items-center justify-center`}>
                <div className="text-center">
                  <div className={`text-3xl font-bold ${getScoreColor(overallScore)}`}>
                    {overallScore.toFixed(1)}
                  </div>
                  <div className="text-xs text-muted-foreground">Risk Score</div>
                </div>
              </div>
            </div>

            {/* Trend */}
            {trend && (
              <div className="flex items-center justify-center space-x-2">
                {getTrendIcon(trend.direction)}
                <span className="text-sm text-muted-foreground">
                  {trend.change > 0 ? '+' : ''}{trend.change}% {trend.period}
                </span>
              </div>
            )}

            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Risk Level</span>
                <span className={getScoreColor(overallScore)}>{overallScore.toFixed(1)}/100</span>
              </div>
              <Progress value={overallScore} className="h-2" />
            </div>

            {/* Risk Categories */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span>Low (0-40)</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                <span>Medium (40-75)</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                <span>High (75-85)</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                <span>Critical (85+)</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Module Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Module Breakdown</CardTitle>
          <CardDescription>
            Individual module scores and contributions to overall risk
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {modules.map((module, index) => (
              <div key={index} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {getModuleIcon(module.status)}
                    <span className="font-medium">{module.name}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-muted-foreground">
                      {module.contribution.toFixed(1)}%
                    </span>
                    <span className={`text-sm font-medium ${getScoreColor(module.score)}`}>
                      {module.score.toFixed(1)}
                    </span>
                  </div>
                </div>
                <Progress value={module.score} className="h-2" />
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Weight: {module.weight}%</span>
                  <span>{module.details}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Risk Factors */}
      <Card>
        <CardHeader>
          <CardTitle>Key Risk Factors</CardTitle>
          <CardDescription>
            Primary reasons contributing to the risk score
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {modules
              .filter(module => module.status !== 'normal')
              .sort((a, b) => b.contribution - a.contribution)
              .slice(0, 3)
              .map((module, index) => (
                <Alert key={index} variant={module.status === 'critical' ? 'destructive' : 'default'}>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle className="text-sm">{module.name}</AlertTitle>
                  <AlertDescription className="text-xs">
                    {module.details} - Contribution: {module.contribution.toFixed(1)}%
                  </AlertDescription>
                </Alert>
              ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}