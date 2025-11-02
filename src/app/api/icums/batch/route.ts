import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';

const BatchIngestionSchema = z.object({
  batchId: z.string(),
  shipments: z.array(z.object({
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
    }),
    forwarder: z.object({
      name: z.string(),
      address: z.string().optional(),
      country: z.string(),
    }),
    hsCodes: z.array(z.object({
      code: z.string(),
      quantity: z.number(),
      value: z.number(),
    })),
  })),
  events: z.array(z.object({
    eventId: z.string(),
    eventType: z.string(),
    shipmentId: z.string(),
    timestamp: z.string(),
    payload: z.record(z.any()),
  })).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = BatchIngestionSchema.parse(body);

    // Process batch with transaction
    const result = await db.$transaction(async (tx) => {
      const processedShipments = [];
      const processedEvents = [];
      const errors = [];

      // Process shipments
      for (const shipmentData of validatedData.shipments) {
        try {
          const result = await processSingleShipment(tx, shipmentData);
          processedShipments.push(result);
        } catch (error) {
          errors.push({
            type: 'SHIPMENT',
            shipmentId: shipmentData.shipmentId,
            error: error.message,
          });
        }
      }

      // Process events if provided
      if (validatedData.events) {
        for (const eventData of validatedData.events) {
          try {
            const result = await processSingleEvent(tx, eventData);
            processedEvents.push(result);
          } catch (error) {
            errors.push({
              type: 'EVENT',
              eventId: eventData.eventId,
              error: error.message,
            });
          }
        }
      }

      return {
        batchId: validatedData.batchId,
        processedShipments: processedShipments.length,
        processedEvents: processedEvents.length,
        errors: errors.length,
        errorDetails: errors,
      };
    });

    return NextResponse.json({
      success: true,
      batchId: result.batchId,
      summary: {
        shipmentsProcessed: result.processedShipments,
        eventsProcessed: result.processedEvents,
        errors: result.errors,
      },
      errors: result.errorDetails,
    });
  } catch (error) {
    console.error('Batch ingestion error:', error);
    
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

async function processSingleShipment(tx: any, data: any) {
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
      },
    });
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
    },
  });

  // Create HS codes
  for (const hsCode of data.hsCodes) {
    await tx.hsCode.create({
      data: {
        code: hsCode.code,
        declaredQuantity: hsCode.quantity,
        declaredValue: hsCode.value,
        shipmentId: shipment.id,
      },
    });
  }

  return {
    shipmentId: data.shipmentId,
    databaseId: shipment.id,
    status: 'CREATED',
  };
}

async function processSingleEvent(tx: any, data: any) {
  // Find shipment
  const shipment = await tx.shipment.findFirst({
    where: { shipmentId: data.shipmentId },
  });

  if (!shipment) {
    throw new Error(`Shipment not found: ${data.shipmentId}`);
  }

  // Create event
  const event = await tx.event.create({
    data: {
      source: 'ICUMS',
      type: data.eventType,
      payload: data.payload,
      timestamp: new Date(data.timestamp),
      shipmentId: shipment.id,
    },
  });

  return {
    eventId: data.eventId,
    databaseId: event.id,
    shipmentId: data.shipmentId,
  };
}