# 🛃 Project Ananse - Heavy-Lifter Agent

A comprehensive AI-powered risk detection system for customs and border protection, built with cutting-edge web technologies and designed for real-time monitoring and intelligent decision-making.

## 🎯 Project Overview

Project Ananse is an advanced heavy-lifter agent system that leverages multiple AI detection modules to analyze shipment data, identify risks, and provide actionable insights for customs and border protection operations.

## ✨ Technology Stack

This application is built with a robust, modern technology stack:

### 🎯 Core Framework
- **⚡ Next.js 15** - The React framework for production with App Router
- **📘 TypeScript 5** - Type-safe JavaScript for better developer experience
- **🎨 Tailwind CSS 4** - Utility-first CSS framework for rapid UI development

### 🧩 UI Components & Styling
- **🧩 shadcn/ui** - High-quality, accessible components built on Radix UI
- **🎯 Lucide React** - Beautiful & consistent icon library
- **🌈 Framer Motion** - Production-ready motion library for React
- **🎨 Next Themes** - Perfect dark mode in 2 lines of code

### 🔄 Real-time Features
- **🔌 Socket.IO** - Real-time bidirectional communication
- **📊 Real-time Monitoring** - Live agent activity tracking
- **🔔 Animated Notifications** - Dynamic alert system

### 🗄️ Database & Backend
- **🗄️ Prisma** - Next-generation Node.js and TypeScript ORM
- **🔐 NextAuth.js** - Complete open-source authentication solution
- **🤖 Z.ai Web Dev SDK** - AI integration for intelligent processing

## 🚀 Key Features

### 🤖 AI Detection Agents
- **ValuationAgent** - Market price analysis and valuation discrepancies
- **DocumentAgent** - Document authenticity verification and OCR processing
- **GraphAgent** - Network relationship analysis and pattern detection
- **ImageAgent** - Container image analysis and weight verification
- **RouteAgent** - AIS tracking and route validation
- **HSCheckAgent** - HS code classification and compliance checking
- **InsiderAgent** - Insider threat detection and behavioral analysis
- **SanctionsAgent** - Sanctions screening and watchlist matching

### 📊 Real-time Monitoring
- **Live Agent Status** - Real-time health monitoring of all AI agents
- **Performance Metrics** - CPU, memory usage, and response time tracking
- **Activity Feed** - Animated notifications system with color-coded severity
- **System Statistics** - Processing rates and success metrics

### 🎯 Risk Management
- **Risk Scoring** - Comprehensive risk assessment with visual breakdown
- **Verdict System** - RELEASE, INSPECT, BLOCKED, FROZEN classifications
- **Evidence Management** - Document storage and audit trail
- **Decision Override** - Human review and approval workflows

### 📈 Analytics & Reporting
- **Performance Dashboard** - Real-time analytics and trend analysis
- **Shipment Tracking** - Complete lifecycle monitoring
- **Alert Management** - Priority-based alert system
- **Audit Trail** - Comprehensive logging and compliance reporting

## 🎯 Why Project Ananse?

- **🛡️ Enhanced Security** - Multi-layered AI-powered risk detection
- **⚡ Real-time Processing** - Live monitoring and instant alerts
- **🎨 Modern Interface** - Intuitive command center experience
- **🔒 Type Safety** - Full TypeScript configuration with robust validation
- **📱 Responsive Design** - Mobile-first design with smooth animations
- **🗄️ Database Ready** - Prisma ORM configured for rapid backend development
- **🔐 Auth Included** - NextAuth.js for secure authentication flows
- **🤖 AI-Powered** - Intelligent decision support and automation
- **🚀 Production Ready** - Optimized build and deployment settings

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

Open [http://localhost:3000](http://localhost:3000) to access the Project Ananse command center.

## 🤖 Powered by Z.ai

This application is optimized for use with [Z.ai](https://chat.z.ai) - your AI assistant for:

- **💻 Code Generation** - Generate components, pages, and features instantly
- **🎨 UI Development** - Create beautiful interfaces with AI assistance  
- **🔧 Bug Fixing** - Identify and resolve issues with intelligent suggestions
- **📝 Documentation** - Auto-generate comprehensive documentation
- **🚀 Optimization** - Performance improvements and best practices

## 📁 Project Structure

```
src/
├── app/                 # Next.js App Router pages
│   ├── page.tsx        # Main dashboard
│   ├── layout.tsx      # Root layout with sidebar
│   └── globals.css     # Global styles
├── components/          # Reusable React components
│   ├── ui/             # shadcn/ui components
│   ├── sidebar-navigation.tsx
│   ├── animated-notifications.tsx
│   ├── agent-activity-monitor.tsx
│   ├── risk-score-visualization.tsx
│   ├── evidence-management.tsx
│   ├── decision-management.tsx
│   ├── analytics-dashboard.tsx
│   └── notification-system.tsx
├── hooks/              # Custom React hooks
├── lib/                # Utility functions and configurations
└── prisma/             # Database schema and migrations
```

## 🎨 Available Features & Components

### 🤖 AI Agent System
- **8 Specialized Agents** - Each focused on specific risk detection areas
- **Real-time Health Monitoring** - Live status and performance metrics
- **Interactive Agent Cards** - Detailed views with resource usage
- **Agent Control Panel** - Start/stop and configuration management

### 📊 Real-time Dashboard
- **Live Statistics** - Processing rates, success metrics, revenue protection
- **Risk Visualization** - Comprehensive risk scoring with module breakdown
- **Shipment Monitoring** - Active shipment tracking with verdict system
- **Alert System** - Color-coded notifications with severity levels

### 🎨 Interactive Features
- **Animated Notifications** - Real-time activity feed with auto-scroll
- **Responsive Sidebar** - Collapsible navigation with system stats
- **Interactive Cards** - Hover effects and detailed information panels
- **Smooth Transitions** - Micro-interactions and state changes

### 🔐 Backend Integration
- **Socket.IO Integration** - Real-time bidirectional communication
- **Database Ready** - Prisma ORM for data persistence
- **API Architecture** - RESTful endpoints for all operations
- **Type Safety** - End-to-end TypeScript with Zod validation

## 🛠️ Development Notes

### Hydration Error Resolution
This application has been optimized to prevent hydration errors by:
- Using consistent static timestamps for server-side rendering
- Implementing deterministic patterns for real-time updates
- Adding proper null checks and fallbacks
- Ensuring server-client rendering consistency

### Performance Optimizations
- Efficient state management with minimal re-renders
- Optimized real-time updates with controlled intervals
- Responsive design with mobile-first approach
- Component lazy loading where appropriate

## 🤝 Get Started with Z.ai

1. **Clone this repository** to start your customs protection system
2. **Visit [chat.z.ai](https://chat.z.ai)** to access your AI coding assistant
3. **Start building** with intelligent code generation and assistance
4. **Deploy with confidence** using the production-ready setup

---

Built with ❤️ for customs and border protection. Supercharged by [Z.ai](https://chat.z.ai) 🚀
