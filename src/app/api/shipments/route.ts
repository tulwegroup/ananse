import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const status = searchParams.get('status')
    const verdict = searchParams.get('verdict')
    const minRiskScore = searchParams.get('minRiskScore')
    const maxRiskScore = searchParams.get('maxRiskScore')

    const skip = (page - 1) * limit

    // Build where clause
    const where: any = {}
    if (status) where.status = status
    if (verdict) where.verdict = verdict
    if (minRiskScore || maxRiskScore) {
      where.ananseRiskScore = {}
      if (minRiskScore) where.ananseRiskScore.gte = parseFloat(minRiskScore)
      if (maxRiskScore) where.ananseRiskScore.lte = parseFloat(maxRiskScore)
    }

    // Fetch shipments
    const shipments = await db.shipment.findMany({
      where,
      include: {
        consignee: true,
        forwarder: true,
        vessel: true,
        hsCodes: true,
        paymentConfirmations: true,
        images: true,
        iotDevices: true,
        events: true,
        decisions: {
          include: {
            reviewer: true
          },
          orderBy: { createdAt: 'desc' }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit
    })

    // Get total count
    const total = await db.shipment.count({ where })

    return NextResponse.json({
      shipments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching shipments:', error)
    return NextResponse.json(
      { error: 'Failed to fetch shipments' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Create new shipment
    const shipment = await db.shipment.create({
      data: {
        shipmentId: body.shipmentId,
        unipassDeclarationId: body.unipassDeclarationId,
        blAwb: body.blAwb,
        portOfLoading: body.portOfLoading,
        portOfDischarge: body.portOfDischarge,
        eta: new Date(body.eta),
        status: 'processing',
        consignee: {
          connectOrCreate: {
            where: { id: body.consignee.id },
            create: body.consignee
          }
        },
        forwarder: body.forwarder?.id ? {
          connectOrCreate: {
            where: { id: body.forwarder.id },
            create: body.forwarder
          }
        } : undefined,
        vessel: body.vessel?.imo ? {
          connectOrCreate: {
            where: { imo: body.vessel.imo },
            create: body.vessel
          }
        } : undefined,
        hsCodes: {
          create: body.hsCodes
        },
        paymentConfirmations: {
          create: body.paymentConfirmations || []
        },
        images: {
          create: body.images || []
        },
        iotDevices: {
          create: body.iot || []
        },
        events: {
          create: {
            source: 'ICUMS',
            type: 'declaration',
            payload: body
          }
        }
      },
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

    // Trigger risk assessment
    const riskAssessment = await triggerRiskAssessment(shipment.id)

    return NextResponse.json({
      shipment,
      riskAssessment
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating shipment:', error)
    return NextResponse.json(
      { error: 'Failed to create shipment' },
      { status: 500 }
    )
  }
}

async function triggerRiskAssessment(shipmentId: string) {
  try {
    // Call the risk assessment endpoint
    const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/risk-assessment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ shipmentId })
    })

    if (!response.ok) {
      throw new Error('Failed to trigger risk assessment')
    }

    return await response.json()
  } catch (error) {
    console.error('Error triggering risk assessment:', error)
    throw error
  }
}