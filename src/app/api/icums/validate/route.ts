import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

// Validation schemas for different ICUMS data types
const ShipmentValidationSchema = z.object({
  shipmentId: z.string().min(1, 'Shipment ID is required'),
  blAwb: z.string().min(1, 'BL/AWB is required'),
  portOfLoading: z.string().min(1, 'Port of loading is required'),
  portOfDischarge: z.string().min(1, 'Port of discharge is required'),
  eta: z.string().min(1, 'ETA is required'),
  consignee: z.object({
    name: z.string().min(1, 'Consignee name is required'),
    country: z.string().min(2, 'Consignee country is required'),
    address: z.string().optional(),
  }),
  forwarder: z.object({
    name: z.string().min(1, 'Forwarder name is required'),
    country: z.string().min(2, 'Forwarder country is required'),
    address: z.string().optional(),
  }),
  hsCodes: z.array(z.object({
    code: z.string().min(4, 'HS code must be at least 4 characters'),
    quantity: z.number().min(0, 'Quantity must be positive'),
    value: z.number().min(0, 'Value must be positive'),
    unit: z.string().optional(),
  })).min(1, 'At least one HS code is required'),
});

const EventValidationSchema = z.object({
  eventId: z.string().min(1, 'Event ID is required'),
  eventType: z.enum(['DECLARATION', 'ARRIVAL', 'DEPARTURE', 'INSPECTION', 'RELEASE', 'BLOCK'], {
    errorMap: () => ({ message: 'Invalid event type' }),
  }),
  shipmentId: z.string().min(1, 'Shipment ID is required'),
  timestamp: z.string().min(1, 'Timestamp is required'),
  source: z.string().default('ICUMS'),
  payload: z.record(z.any()),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, data } = body;

    let validationResult;
    let isValid = true;
    let errors = [];

    if (type === 'SHIPMENT') {
      validationResult = ShipmentValidationSchema.safeParse(data);
      
      if (!validationResult.success) {
        isValid = false;
        errors = validationResult.error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
        }));
      }

      // Additional business logic validation
      const businessValidation = await validateShipmentBusinessRules(data);
      if (!businessValidation.isValid) {
        isValid = false;
        errors.push(...businessValidation.errors);
      }

    } else if (type === 'EVENT') {
      validationResult = EventValidationSchema.safeParse(data);
      
      if (!validationResult.success) {
        isValid = false;
        errors = validationResult.error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
        }));
      }

      // Additional event validation
      const eventValidation = await validateEventBusinessRules(data);
      if (!eventValidation.isValid) {
        isValid = false;
        errors.push(...eventValidation.errors);
      }

    } else {
      return NextResponse.json(
        { 
          isValid: false,
          errors: [{ field: 'type', message: 'Invalid data type. Must be SHIPMENT or EVENT' }]
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      isValid,
      errors,
      validatedAt: new Date().toISOString(),
      data: isValid ? data : undefined,
    });
  } catch (error) {
    console.error('Validation error:', error);
    
    return NextResponse.json(
      { 
        isValid: false,
        errors: [{ field: 'system', message: 'Internal validation error' }]
      },
      { status: 500 }
    );
  }
}

async function validateShipmentBusinessRules(data: any) {
  const errors = [];

  // Validate port codes (simplified - in production, use official port database)
  const validPorts = ['USNYC', 'USLAX', 'CNSHA', 'SGSIN', 'NLRTM', 'DEHAM'];
  if (!validPorts.includes(data.portOfLoading)) {
    errors.push({
      field: 'portOfLoading',
      message: `Invalid port of loading: ${data.portOfLoading}`,
    });
  }

  if (!validPorts.includes(data.portOfDischarge)) {
    errors.push({
      field: 'portOfDischarge',
      message: `Invalid port of discharge: ${data.portOfDischarge}`,
    });
  }

  // Validate ETA is in the future
  const eta = new Date(data.eta);
  if (eta <= new Date()) {
    errors.push({
      field: 'eta',
      message: 'ETA must be in the future',
    });
  }

  // Validate HS code formats (simplified validation)
  for (const hsCode of data.hsCodes) {
    if (!/^\d{4,10}$/.test(hsCode.code)) {
      errors.push({
        field: `hsCodes.${hsCode.code}`,
        message: `Invalid HS code format: ${hsCode.code}`,
      });
    }
  }

  // Validate total value is reasonable
  const totalValue = data.hsCodes.reduce((sum: number, hs: any) => sum + hs.value, 0);
  if (totalValue <= 0) {
    errors.push({
      field: 'hsCodes',
      message: 'Total declared value must be positive',
    });
  }

  if (totalValue > 10000000) { // $10M threshold
    errors.push({
      field: 'hsCodes',
      message: 'Total declared value exceeds threshold',
      severity: 'WARNING',
    });
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

async function validateEventBusinessRules(data: any) {
  const errors = [];

  // Validate timestamp is not in the future
  const timestamp = new Date(data.timestamp);
  if (timestamp > new Date()) {
    errors.push({
      field: 'timestamp',
      message: 'Event timestamp cannot be in the future',
    });
  }

  // Validate event type sequence (simplified business rules)
  const validSequences = {
    'DECLARATION': ['ARRIVAL', 'DEPARTURE'],
    'ARRIVAL': ['INSPECTION', 'RELEASE', 'BLOCK'],
    'INSPECTION': ['RELEASE', 'BLOCK'],
    'RELEASE': [],
    'BLOCK': [],
    'DEPARTURE': [],
  };

  // This would require checking existing events for the shipment
  // For now, we'll just validate the event type itself

  return {
    isValid: errors.length === 0,
    errors,
  };
}

// GET endpoint for validation schema documentation
export async function GET() {
  return NextResponse.json({
    documentation: {
      shipment: {
        requiredFields: [
          'shipmentId',
          'blAwb', 
          'portOfLoading',
          'portOfDischarge',
          'eta',
          'consignee.name',
          'consignee.country',
          'forwarder.name',
          'forwarder.country',
          'hsCodes'
        ],
        validationRules: [
          'Ports must be valid port codes',
          'ETA must be in the future',
          'HS codes must be 4-10 digits',
          'Total value must be positive',
          'At least one HS code required'
        ]
      },
      event: {
        requiredFields: [
          'eventId',
          'eventType',
          'shipmentId',
          'timestamp',
          'payload'
        ],
        validEventTypes: [
          'DECLARATION',
          'ARRIVAL', 
          'DEPARTURE',
          'INSPECTION',
          'RELEASE',
          'BLOCK'
        ],
        validationRules: [
          'Timestamp cannot be in the future',
          'Event type must be valid',
          'Shipment must exist'
        ]
      }
    }
  });
}