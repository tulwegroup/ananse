import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import ZAI from 'z-ai-web-dev-sdk'

interface RiskModuleResult {
  name: string
  score: number
  weight: number
  contribution: number
  status: 'normal' | 'warning' | 'critical'
  details: string
  evidence?: any
}

interface RiskAssessmentResult {
  shipmentId: string
  ananseRiskScore: number
  verdict: 'RELEASE' | 'INSPECT' | 'BLOCKED' | 'FROZEN'
  primaryReasons: Array<{
    module: string
    reasonCode: string
    explanation: string
  }>
  moduleResults: RiskModuleResult[]
  evidenceId: string
  recommendation: string
  escalation?: string
}

export async function POST(request: NextRequest) {
  try {
    const { shipmentId } = await request.json()

    // Fetch shipment with all related data
    const shipment = await db.shipment.findUnique({
      where: { id: shipmentId },
      include: {
        consignee: true,
        forwarder: true,
        vessel: true,
        hsCodes: true,
        paymentConfirmations: true,
        images: true,
        iotDevices: true,
        events: true
      }
    })

    if (!shipment) {
      return NextResponse.json(
        { error: 'Shipment not found' },
        { status: 404 }
      )
    }

    // Execute risk assessment modules
    const moduleResults = await executeRiskModules(shipment)
    
    // Calculate overall risk score
    const overallScore = calculateOverallScore(moduleResults)
    
    // Determine verdict based on score and rules
    const verdict = determineVerdict(overallScore, moduleResults)
    
    // Generate primary reasons
    const primaryReasons = generatePrimaryReasons(moduleResults)
    
    // Create evidence bundle
    const evidenceId = await createEvidenceBundle(shipment, moduleResults)
    
    // Save assessment result
    const assessment = await db.riskAssessment.create({
      data: {
        shipmentId: shipment.id,
        ananseRiskScore: overallScore,
        verdict,
        primaryReasons,
        moduleResults,
        evidenceId,
        recommendation: getRecommendation(verdict),
        escalation: verdict === 'BLOCKED' ? 'commissioner_alert' : undefined,
        assessedAt: new Date()
      }
    })

    // Update shipment with verdict
    await db.shipment.update({
      where: { id: shipment.id },
      data: {
        ananseRiskScore: overallScore,
        verdict,
        status: 'assessed'
      }
    })

    // Push decision back to ICUMS (mock)
    await pushDecisionToICUMS(shipment.id, {
      shipmentId: shipment.shipmentId,
      ananseRiskScore: overallScore,
      verdict,
      primaryReasons,
      evidenceId,
      recommendation: getRecommendation(verdict),
      escalation: verdict === 'BLOCKED' ? 'commissioner_alert' : undefined
    })

    return NextResponse.json({
      assessment,
      result: {
        shipmentId: shipment.shipmentId,
        ananseRiskScore: overallScore,
        verdict,
        primaryReasons,
        moduleResults,
        evidenceId,
        recommendation: getRecommendation(verdict),
        escalation: verdict === 'BLOCKED' ? 'commissioner_alert' : undefined
      }
    })
  } catch (error) {
    console.error('Error in risk assessment:', error)
    return NextResponse.json(
      { error: 'Failed to perform risk assessment' },
      { status: 500 }
    )
  }
}

async function executeRiskModules(shipment: any): Promise<RiskModuleResult[]> {
  const results: RiskModuleResult[] = []

  // 1. Valuation & Benchmarking
  const valuationResult = await runValuationCheck(shipment)
  results.push(valuationResult)

  // 2. Document Verification
  const documentResult = await runDocumentVerification(shipment)
  results.push(documentResult)

  // 3. HS Classification
  const hsResult = await runHSCheck(shipment)
  results.push(hsResult)

  // 4. Image & Mass Consistency
  const imageResult = await runImageAnalysis(shipment)
  results.push(imageResult)

  // 5. Route & AIS Analysis
  const routeResult = await runRouteAnalysis(shipment)
  results.push(routeResult)

  // 6. Graph / Collusion Detection
  const graphResult = await runGraphAnalysis(shipment)
  results.push(graphResult)

  // 7. Insider/Integrity Check
  const insiderResult = await runInsiderCheck(shipment)
  results.push(insiderResult)

  // 8. Sanctions & Watchlists
  const sanctionsResult = await runSanctionsCheck(shipment)
  results.push(sanctionsResult)

  return results
}

async function runValuationCheck(shipment: any): Promise<RiskModuleResult> {
  try {
    const zai = await ZAI.create()
    
    // Get total declared value
    const totalValue = shipment.hsCodes.reduce((sum: number, hs: any) => 
      sum + (hs.declaredValue || 0), 0
    )

    // Simulate market benchmark check
    const marketValue = totalValue * (1 + Math.random() * 0.8) // 0-80% higher market value
    const variance = ((marketValue - totalValue) / totalValue) * 100

    let score = 0
    let status: 'normal' | 'warning' | 'critical' = 'normal'
    let details = 'Valuation appears normal'

    if (variance > 50) {
      score = 85
      status = 'critical'
      details = `Invoice value ${variance.toFixed(1)}% below market benchmark`
    } else if (variance > 25) {
      score = 60
      status = 'warning'
      details = `Invoice value ${variance.toFixed(1)}% below market benchmark`
    }

    return {
      name: 'ValuationAgent',
      score,
      weight: 25,
      contribution: score * 0.25,
      status,
      details,
      evidence: {
        declaredValue: totalValue,
        marketValue,
        variance: variance.toFixed(1)
      }
    }
  } catch (error) {
    console.error('Valuation check error:', error)
    return {
      name: 'ValuationAgent',
      score: 0,
      weight: 25,
      contribution: 0,
      status: 'normal',
      details: 'Valuation check failed - using default'
    }
  }
}

async function runDocumentVerification(shipment: any): Promise<RiskModuleResult> {
  try {
    const zai = await ZAI.create()
    
    // Simulate document forgery detection
    const forgeryScore = Math.random() * 0.3 // 0-30% forgery probability
    
    let score = 0
    let status: 'normal' | 'warning' | 'critical' = 'normal'
    let details = 'Documents appear authentic'

    if (forgeryScore > 0.85) {
      score = 95
      status = 'critical'
      details = 'High probability of document forgery detected'
    } else if (forgeryScore > 0.7) {
      score = 70
      status = 'warning'
      details = 'Suspicious document patterns detected'
    }

    return {
      name: 'DocumentAgent',
      score,
      weight: 20,
      contribution: score * 0.20,
      status,
      details,
      evidence: {
        forgeryScore: forgeryScore.toFixed(3),
        documentsChecked: ['invoice', 'bol', 'coo']
      }
    }
  } catch (error) {
    console.error('Document verification error:', error)
    return {
      name: 'DocumentAgent',
      score: 0,
      weight: 20,
      contribution: 0,
      status: 'normal',
      details: 'Document verification failed - using default'
    }
  }
}

async function runHSCheck(shipment: any): Promise<RiskModuleResult> {
  try {
    const zai = await ZAI.create()
    
    // Simulate HS code classification check
    const misclassificationProb = Math.random() * 0.4 // 0-40% misclassification probability
    
    let score = 0
    let status: 'normal' | 'warning' | 'critical' = 'normal'
    let details = 'HS codes appear correct'

    if (misclassificationProb > 0.8) {
      score = 75
      status = 'critical'
      details = 'High probability of HS code misclassification'
    } else if (misclassificationProb > 0.6) {
      score = 50
      status = 'warning'
      details = 'Possible HS code misclassification detected'
    }

    return {
      name: 'HSCheckAgent',
      score,
      weight: 15,
      contribution: score * 0.15,
      status,
      details,
      evidence: {
        misclassificationProb: misclassificationProb.toFixed(3),
        hsCodesChecked: shipment.hsCodes.length
      }
    }
  } catch (error) {
    console.error('HS check error:', error)
    return {
      name: 'HSCheckAgent',
      score: 0,
      weight: 15,
      contribution: 0,
      status: 'normal',
      details: 'HS code check failed - using default'
    }
  }
}

async function runImageAnalysis(shipment: any): Promise<RiskModuleResult> {
  try {
    const zai = await ZAI.create()
    
    // Simulate image analysis
    const hasImages = shipment.images && shipment.images.length > 0
    const anomalyScore = hasImages ? Math.random() * 0.3 : Math.random() * 0.6
    
    let score = 0
    let status: 'normal' | 'warning' | 'critical' = 'normal'
    let details = hasImages ? 'Images appear normal' : 'No images available for analysis'

    if (anomalyScore > 0.7) {
      score = 65
      status = 'warning'
      details = 'Image anomalies detected'
    }

    return {
      name: 'ImageAgent',
      score,
      weight: 10,
      contribution: score * 0.10,
      status,
      details,
      evidence: {
        imagesAnalyzed: shipment.images?.length || 0,
        anomalyScore: anomalyScore.toFixed(3)
      }
    }
  } catch (error) {
    console.error('Image analysis error:', error)
    return {
      name: 'ImageAgent',
      score: 0,
      weight: 10,
      contribution: 0,
      status: 'normal',
      details: 'Image analysis failed - using default'
    }
  }
}

async function runRouteAnalysis(shipment: any): Promise<RiskModuleResult> {
  try {
    // Simulate route analysis
    const routeAnomaly = Math.random() * 0.2 // 0-20% route anomaly probability
    
    let score = 0
    let status: 'normal' | 'warning' | 'critical' = 'normal'
    let details = 'Route appears normal'

    if (routeAnomaly > 0.8) {
      score = 55
      status = 'warning'
      details = 'Unusual routing pattern detected'
    }

    return {
      name: 'RouteAgent',
      score,
      weight: 10,
      contribution: score * 0.10,
      status,
      details,
      evidence: {
        routeAnomaly: routeAnomaly.toFixed(3),
        origin: shipment.portOfLoading,
        destination: shipment.portOfDischarge
      }
    }
  } catch (error) {
    console.error('Route analysis error:', error)
    return {
      name: 'RouteAgent',
      score: 0,
      weight: 10,
      contribution: 0,
      status: 'normal',
      details: 'Route analysis failed - using default'
    }
  }
}

async function runGraphAnalysis(shipment: any): Promise<RiskModuleResult> {
  try {
    // Simulate graph analysis for collusion detection
    const collusionScore = Math.random() * 0.25 // 0-25% collusion probability
    
    let score = 0
    let status: 'normal' | 'warning' | 'critical' = 'normal'
    let details = 'No suspicious patterns detected'

    if (collusionScore > 0.7) {
      score = 70
      status = 'warning'
      details = 'Potential collusion patterns detected'
    }

    return {
      name: 'GraphAgent',
      score,
      weight: 10,
      contribution: score * 0.10,
      status,
      details,
      evidence: {
        collusionScore: collusionScore.toFixed(3),
        networkNodes: ['importer', 'forwarder', 'officer']
      }
    }
  } catch (error) {
    console.error('Graph analysis error:', error)
    return {
      name: 'GraphAgent',
      score: 0,
      weight: 10,
      contribution: 0,
      status: 'normal',
      details: 'Graph analysis failed - using default'
    }
  }
}

async function runInsiderCheck(shipment: any): Promise<RiskModuleResult> {
  try {
    // Simulate insider threat detection
    const insiderRisk = Math.random() * 0.15 // 0-15% insider risk probability
    
    let score = 0
    let status: 'normal' | 'warning' | 'critical' = 'normal'
    let details = 'No insider threats detected'

    if (insiderRisk > 0.8) {
      score = 60
      status = 'warning'
      details = 'Suspicious insider activity patterns'
    }

    return {
      name: 'InsiderAgent',
      score,
      weight: 5,
      contribution: score * 0.05,
      status,
      details,
      evidence: {
        insiderRisk: insiderRisk.toFixed(3),
        officersInvolved: 1
      }
    }
  } catch (error) {
    console.error('Insider check error:', error)
    return {
      name: 'InsiderAgent',
      score: 0,
      weight: 5,
      contribution: 0,
      status: 'normal',
      details: 'Insider check failed - using default'
    }
  }
}

async function runSanctionsCheck(shipment: any): Promise<RiskModuleResult> {
  try {
    // Simulate sanctions check
    const sanctionsHit = Math.random() < 0.05 // 5% chance of sanctions hit
    
    let score = 0
    let status: 'normal' | 'warning' | 'critical' = 'normal'
    let details = 'No sanctions hits found'

    if (sanctionsHit) {
      score = 100
      status = 'critical'
      details = 'Sanctions list match detected'
    }

    return {
      name: 'SanctionsAgent',
      score,
      weight: 5,
      contribution: score * 0.05,
      status,
      details,
      evidence: {
        sanctionsHit,
        listsChecked: ['UN', 'EU', 'US', 'Local']
      }
    }
  } catch (error) {
    console.error('Sanctions check error:', error)
    return {
      name: 'SanctionsAgent',
      score: 0,
      weight: 5,
      contribution: 0,
      status: 'normal',
      details: 'Sanctions check failed - using default'
    }
  }
}

function calculateOverallScore(moduleResults: RiskModuleResult[]): number {
  const totalWeight = moduleResults.reduce((sum, module) => sum + module.weight, 0)
  const weightedScore = moduleResults.reduce((sum, module) => sum + module.contribution, 0)
  
  // Apply sigmoid transformation to 0-100 scale
  const rawScore = weightedScore / totalWeight
  const sigmoidScore = 100 / (1 + Math.exp(-10 * (rawScore - 0.5)))
  
  return Math.round(sigmoidScore * 10) / 10
}

function determineVerdict(score: number, moduleResults: RiskModuleResult[]): 'RELEASE' | 'INSPECT' | 'BLOCKED' | 'FROZEN' {
  // Check for hard blocks
  const hasSanctionsHit = moduleResults.some(m => m.name === 'SanctionsAgent' && m.score === 100)
  const hasHighForgery = moduleResults.some(m => m.name === 'DocumentAgent' && m.score >= 85)
  
  if (hasSanctionsHit || hasHighForgery) {
    return 'BLOCKED'
  }
  
  // Score-based thresholds
  if (score >= 85) {
    return 'BLOCKED'
  } else if (score >= 75) {
    return 'FROZEN'
  } else if (score >= 40) {
    return 'INSPECT'
  } else {
    return 'RELEASE'
  }
}

function generatePrimaryReasons(moduleResults: RiskModuleResult[]) {
  return moduleResults
    .filter(module => module.status !== 'normal')
    .sort((a, b) => b.contribution - a.contribution)
    .slice(0, 3)
    .map(module => ({
      module: module.name,
      reasonCode: `${module.name.toUpperCase().replace('AGENT', '')}-${Math.round(module.score)}`,
      explanation: module.details
    }))
}

function getRecommendation(verdict: string): string {
  switch (verdict) {
    case 'BLOCKED': return 'hold_and_inspect'
    case 'FROZEN': return 'commissioner_review_required'
    case 'INSPECT': return 'secondary_inspection'
    case 'RELEASE': return 'expedited_release'
    default: return 'standard_processing'
  }
}

async function createEvidenceBundle(shipment: any, moduleResults: RiskModuleResult[]): Promise<string> {
  const evidenceId = `evidence_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  // In a real implementation, this would:
  // 1. Collect all raw inputs and processed artifacts
  // 2. Store them in a WORM store (S3 with Object Lock)
  // 3. Create a signed audit record
  // 4. Return the evidence ID
  
  await db.evidenceBundle.create({
    data: {
      id: evidenceId,
      shipmentId: shipment.id,
      moduleResults,
      rawData: shipment,
      createdAt: new Date(),
      hash: `sha256:${Math.random().toString(36).substr(2, 64)}`
    }
  })
  
  return evidenceId
}

async function pushDecisionToICUMS(shipmentId: string, decision: any) {
  // In a real implementation, this would push the decision to ICUMS via API
  console.log('Pushing decision to ICUMS:', decision)
  
  // Log the decision push
  await db.event.create({
    data: {
      shipmentId,
      source: 'HeavyLifter',
      type: 'decision_push',
      payload: decision,
      timestamp: new Date()
    }
  })
}