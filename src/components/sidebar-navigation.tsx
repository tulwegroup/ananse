'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { 
  Shield, 
  BarChart3, 
  FileText, 
  Users, 
  Settings, 
  Activity,
  Bell,
  ChevronLeft,
  ChevronRight,
  Home,
  Eye,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Brain,
  Search,
  Filter,
  Database
} from 'lucide-react'

interface NavigationItem {
  title: string
  href: string
  icon: any
  badge?: string
  description?: string
}

interface SidebarNavigationProps {
  className?: string
}

export function SidebarNavigation({ className }: SidebarNavigationProps) {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const pathname = usePathname()

  const navigationItems: NavigationItem[] = [
    {
      title: 'Dashboard',
      href: '/',
      icon: Home,
      description: 'Main dashboard overview'
    },
    {
      title: 'Active Shipments',
      href: '/shipments',
      icon: Activity,
      description: 'Monitor active shipments'
    },
    {
      title: 'Agent Activity',
      href: '/agents',
      icon: Brain,
      badge: 'LIVE',
      description: 'Real-time agent monitoring'
    },
    {
      title: 'Analytics',
      href: '/analytics',
      icon: BarChart3,
      description: 'Performance analytics'
    },
    {
      title: 'Evidence & Audit',
      href: '/evidence',
      icon: FileText,
      description: 'Evidence management'
    },
    {
      title: 'Decision Management',
      href: '/decisions',
      icon: Users,
      description: 'Override requests'
    },
    {
      title: 'Alerts',
      href: '/alerts',
      icon: Bell,
      badge: '3',
      description: 'System alerts'
    },
    {
      title: 'Settings',
      href: '/settings',
      icon: Settings,
      description: 'System configuration'
    }
  ]

  const systemStats = {
    totalAgents: 8,
    activeAgents: 7,
    processingRate: '98.2%',
    avgResponseTime: '124ms'
  }

  return (
    <div className={cn(
      'relative flex flex-col bg-card border-r transition-all duration-300',
      isCollapsed ? 'w-16' : 'w-64',
      className
    )}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        {!isCollapsed && (
          <div className="flex items-center space-x-2">
            <Shield className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-lg font-bold">Ananse</h1>
              <p className="text-xs text-muted-foreground">Heavy-Lifter</p>
            </div>
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="h-8 w-8 p-0"
        >
          {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 p-2">
        <nav className="space-y-2">
          {navigationItems.map((item) => {
            const isActive = pathname === item.href
            const Icon = item.icon
            
            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={isActive ? 'secondary' : 'ghost'}
                  className={cn(
                    'w-full justify-start',
                    isCollapsed ? 'h-10 px-2' : 'h-12 px-3',
                    isActive && 'bg-primary/10 text-primary border-r-2 border-primary'
                  )}
                >
                  <Icon className={cn(
                    'h-4 w-4',
                    isCollapsed ? 'mr-0' : 'mr-3'
                  )} />
                  {!isCollapsed && (
                    <>
                      <span className="flex-1 text-left">{item.title}</span>
                      {item.badge && (
                        <Badge variant={item.badge === 'LIVE' ? 'default' : 'destructive'} className="text-xs">
                          {item.badge}
                        </Badge>
                      )}
                    </>
                  )}
                </Button>
                {!isCollapsed && item.description && (
                  <p className="text-xs text-muted-foreground ml-11 mb-2">
                    {item.description}
                  </p>
                )}
              </Link>
            )
          })}
        </nav>
      </ScrollArea>

      {/* System Stats */}
      {!isCollapsed && (
        <div className="p-4 border-t space-y-3">
          <div className="text-sm font-medium">System Status</div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <div className="text-muted-foreground">Agents</div>
              <div className="font-medium">{systemStats.activeAgents}/{systemStats.totalAgents}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Processing</div>
              <div className="font-medium text-green-600">{systemStats.processingRate}</div>
            </div>
            <div className="col-span-2">
              <div className="text-muted-foreground">Avg Response</div>
              <div className="font-medium">{systemStats.avgResponseTime}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}