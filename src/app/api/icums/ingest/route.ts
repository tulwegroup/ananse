import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { ZAI } from 'z-ai-web-dev-sdk';

// ICUMS Data Ingestion Schema
const ICUMSShipmentSchema = z.object({
  declarationId: z.string(),
  shipmentId: z.string(),
  blAwb: z.string(),
  portOfLoading: z.string(),
  portOfDischarge: z.string(),
  eta: z.string(),
  consignee: z.object({
    name: z.string(),
    address: z.string().optional(),
    country: z.string(),
    taxId: z.string().optional(),
  }),
  forwarder: z.object({
    name: z.string(),
    address: z.string().optional(),
    country: z.string(),
    licenseNumber: z.string().optional(),
  }),
  vessel: z.object({
    imo: z.string(),
    mmsi: z.string().optional(),
    name: z.string().optional(),
    flag: z.string().optional(),
  }).optional(),
  hsCodes: z.array(z.object({
    code: z.string(),
    description: z.string().optional(),
    quantity: z.number(),
    value: z.number(),
    unit: z.string().optional(),
  })),
  paymentConfirmations: z.array(z.object({
    bankRef: z.string(),
    amount: z.number(),
    currency: z.string().default('USD'),
    date: z.string(),
  })).optional(),
  documents: z.array(z.object({
    type: z.string(),
    hash: z.string(),
    url: z.string(),
    metadata: z.record(z.any()).optional(),
  })).optional(),
  metadata: z.record(z.any()).optional(),
});

const ICUMSEventSchema = z.object({
  eventId: z.string(),
  eventType: z.enum(['DECLARATION', 'ARRIVAL', 'DEPARTURE', 'INSPECTION', 'RELEASE', 'BLOCK']),
  shipmentId: z.string(),
  timestamp: z.string(),
  source: z.string().default('ICUMS'),
  payload: z.record(z.any()),
  metadata: z.record(z.any()).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, data } = body;

    // Validate incoming data
    if (type === 'SHIPMENT') {
      const validatedData = ICUMSShipmentSchema.parse(data);
      
      // Process shipment data
      const result = await processShipmentData(validatedData);
      
      return NextResponse.json({
        success: true,
        message: 'Shipment data ingested successfully',
        shipmentId: result.shipmentId,
        ananseRiskScore: result.ananseRiskScore,
        verdict: result.verdict,
      });
    } else if (type === 'EVENT') {
      const validatedData = ICUMSEventSchema.parse(data);
      
      // Process event data
      await processEventData(validatedData);
      
      return NextResponse.json({
        success: true,
        message: 'Event data ingested successfully',
        eventId: validatedData.eventId,
      });
    } else {
      return NextResponse.json(
        { error: 'Invalid data type. Must be SHIPMENT or EVENT' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('ICUMS ingestion error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function processShipmentData(data: any) {
  // Start transaction
  const result = await db.$transaction(async (tx) => {
    // Create or get consignee
    let consignee = await tx.consignee.findFirst({
      where: { name: data.consignee.name, country: data.consignee.country },
    });

    if (!consignee) {
      consignee = await tx.consignee.create({
        data: {
          name: data.consignee.name,
          address: data.consignee.address,
          country: data.consignee.country,
          meta: data.consignee,
        },
      });
    }

    // Create or get forwarder
    let forwarder = await tx.forwarder.findFirst({
      where: { name: data.forwarder.name, country: data.forwarder.country },
    });

    if (!forwarder) {
      forwarder = await tx.forwarder.create({
        data: {
          name: data.forwarder.name,
          address: data.forwarder.address,
          country: data.forwarder.country,
          meta: data.forwarder,
        },
      });
    }

    // Create or get vessel if provided
    let vessel = null;
    if (data.vessel) {
      vessel = await tx.vessel.findFirst({
        where: { imo: data.vessel.imo },
      });

      if (!vessel) {
        vessel = await tx.vessel.create({
          data: {
            imo: data.vessel.imo,
            mmsi: data.vessel.mmsi,
            name: data.vessel.name,
            flag: data.vessel.flag,
            meta: data.vessel,
          },
        });
      }
    }

    // Create shipment
    const shipment = await tx.shipment.create({
      data: {
        shipmentId: data.shipmentId,
        unipassDeclarationId: data.declarationId,
        blAwb: data.blAwb,
        portOfLoading: data.portOfLoading,
        portOfDischarge: data.portOfDischarge,
        eta: new Date(data.eta),
        consigneeId: consignee.id,
        forwarderId: forwarder.id,
        vesselId: vessel?.id,
        meta: data.metadata,
      },
    });

    // Create HS codes
    for (const hsCode of data.hsCodes) {
      await tx.hsCode.create({
        data: {
          code: hsCode.code,
          description: hsCode.description,
          declaredQuantity: hsCode.quantity,
          declaredValue: hsCode.value,
          unit: hsCode.unit,
          shipmentId: shipment.id,
        },
      });
    }

    // Create payment confirmations if provided
    if (data.paymentConfirmations) {
      for (const payment of data.paymentConfirmations) {
        await tx.paymentConfirmation.create({
          data: {
            bankRef: payment.bankRef,
            amount: payment.amount,
            currency: payment.currency,
            date: new Date(payment.date),
            shipmentId: shipment.id,
          },
        });
      }
    }

    // Create shipment images if documents provided
    if (data.documents) {
      for (const doc of data.documents) {
        await tx.shipmentImage.create({
          data: {
            type: doc.type,
            url: doc.url,
            hash: doc.hash,
            analysis: doc.metadata,
            shipmentId: shipment.id,
          },
        });
      }
    }

    return shipment;
  });

  // Trigger risk assessment
  const riskAssessment = await performRiskAssessment(result.id);
  
  // Update shipment with risk assessment results
  await db.shipment.update({
    where: { id: result.id },
    data: {
      ananseRiskScore: riskAssessment.ananseRiskScore,
      verdict: riskAssessment.verdict,
      status: 'ASSESSED',
    },
  });

  return {
    shipmentId: result.shipmentId,
    ananseRiskScore: riskAssessment.ananseRiskScore,
    verdict: riskAssessment.verdict,
  };
}

async function processEventData(data: any) {
  // Find shipment
  const shipment = await db.shipment.findFirst({
    where: { shipmentId: data.shipmentId },
  });

  if (!shipment) {
    throw new Error(`Shipment not found: ${data.shipmentId}`);
  }

  // Create event
  await db.event.create({
    data: {
      source: data.source,
      type: data.eventType,
      payload: data.payload,
      timestamp: new Date(data.timestamp),
      meta: data.metadata,
      shipmentId: shipment.id,
    },
  });

  // Update shipment status based on event type
  let newStatus: any = shipment.status;
  switch (data.eventType) {
    case 'ARRIVAL':
      newStatus = 'PROCESSING';
      break;
    case 'INSPECTION':
      newStatus = 'INSPECTED';
      break;
    case 'RELEASE':
      newStatus = 'RELEASED';
      break;
    case 'BLOCK':
      newStatus = 'BLOCKED';
      break;
  }

  if (newStatus !== shipment.status) {
    await db.shipment.update({
      where: { id: shipment.id },
      data: { status: newStatus },
    });
  }
}

async function performRiskAssessment(shipmentId: string) {
  try {
    const zai = await ZAI.create();
    
    // Get shipment data with relations
    const shipment = await db.shipment.findUnique({
      where: { id: shipmentId },
      include: {
        consignee: true,
        forwarder: true,
        vessel: true,
        hsCodes: true,
        paymentConfirmations: true,
        images: true,
      },
    });

    if (!shipment) {
      throw new Error('Shipment not found');
    }

    // Prepare data for AI analysis
    const analysisData = {
      shipment: {
        id: shipment.shipmentId,
        ports: {
          loading: shipment.portOfLoading,
          discharge: shipment.portOfDischarge,
        },
        eta: shipment.eta,
      },
      consignee: {
        name: shipment.consignee.name,
        country: shipment.consignee.country,
        trustScore: shipment.consignee.trustScore,
        isAEO: shipment.consignee.isAEO,
      },
      forwarder: {
        name: shipment.forwarder.name,
        country: shipment.forwarder.country,
        trustScore: shipment.forwarder.trustScore,
      },
      hsCodes: shipment.hsCodes.map(hs => ({
        code: hs.code,
        value: hs.declaredValue,
        quantity: hs.declaredQuantity,
      })),
      payments: shipment.paymentConfirmations.map(p => ({
        amount: p.amount,
        currency: p.currency,
        date: p.date,
      })),
    };

    // Perform AI risk assessment
    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: 'You are an expert customs risk assessment AI. Analyze the provided shipment data and calculate a risk score between 0 and 100. Consider factors like consignee trustworthiness, route risk, HS code sensitivity, payment patterns, and document authenticity. Provide a detailed risk assessment with specific reasons and a recommended verdict (RELEASE, INSPECT, BLOCKED, or FROZEN).',
        },
        {
          role: 'user',
          content: JSON.stringify(analysisData),
        },
      ],
    });

    const assessment = completion.choices[0]?.message?.content;
    
    // Parse AI response (in real implementation, this would be more structured)
    let riskScore = 50; // Default medium risk
    let verdict = 'INSPECT' as const;
    let reasons = [];
    
    try {
      // Simple parsing - in production, use structured AI responses
      if (assessment) {
        const scoreMatch = assessment.match(/risk score[:\s]+(\d+)/i);
        if (scoreMatch) {
          riskScore = parseInt(scoreMatch[1]);
        }
        
        if (riskScore < 30) verdict = 'RELEASE';
        else if (riskScore < 70) verdict = 'INSPECT';
        else if (riskScore < 90) verdict = 'BLOCKED';
        else verdict = 'FROZEN';
        
        // Extract reasons
        const reasonMatches = assessment.match(/(?:reason|risk|concern)[:\s]+([^.]+)/gi);
        if (reasonMatches) {
          reasons = reasonMatches.map(match => match.replace(/(?:reason|risk|concern)[:\s]+/i, '').trim());
        }
      }
    } catch (parseError) {
      console.error('Error parsing AI assessment:', parseError);
    }

    // Create risk assessment record
    const riskAssessment = await db.riskAssessment.create({
      data: {
        shipmentId,
        ananseRiskScore: riskScore,
        verdict,
        primaryReasons: reasons,
        moduleResults: { aiAssessment: assessment },
        recommendation: `Risk score: ${riskScore}/100 - ${verdict}`,
        assessedAt: new Date(),
      },
    });

    // Create evidence bundle
    await db.evidenceBundle.create({
      data: {
        shipmentId,
        moduleResults: { riskAssessment: riskAssessment.id },
        rawData: analysisData,
        hash: `sha256_${Date.now()}_${shipmentId}`,
      },
    });

    return {
      ananseRiskScore: riskScore,
      verdict,
      assessment,
    };
  } catch (error) {
    console.error('Risk assessment error:', error);
    
    // Fallback risk assessment
    return {
      ananseRiskScore: 50,
      verdict: 'INSPECT' as const,
      assessment: 'Risk assessment failed - defaulting to medium risk',
    };
  }
}