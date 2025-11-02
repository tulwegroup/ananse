/**
 * FRIS Price Banding Service
 * 
 * Calculates and maintains dynamic reference price bands for valuation analysis.
 * Bands are computed as [P10, P50, P90] per HS6×Origin×Incoterm combination.
 */

import { PrismaClient } from "@prisma/client";
import {
  PRICE_BAND_CONFIG,
  RISK_THRESHOLDS,
} from "@/lib/fris/constants";
import {
  calculatePercentile,
  calculateMedian,
  isPriceOutlier,
  calculatePriceGap,
  getISOTimestamp,
} from "@/lib/fris/utils";
import type { PriceBandV1 } from "@/lib/fris/schemas";

const prisma = new PrismaClient();

export interface PriceBandKey {
  hs6: string;
  origin: string;
  incoterm: string;
}

export interface PriceBandData {
  p10: number;
  p50: number;
  p90: number;
  sampleCount: number;
  qualityScore: number;
}

export interface PriceAnalysisResult {
  declaredPrice: number;
  band: PriceBandData | null;
  gapPct: number;
  isOutlier: boolean;
  outlierType: "UNDER" | "OVER" | null;
  outlierSeverity: "MODERATE" | "SEVERE" | null;
  riskScore: number;
}

/**
 * Price Band Service
 */
export class PriceBandService {
  /**
   * Calculate price bands from historical declaration data
   */
  async calculateBands(
    hs6: string,
    origin: string,
    incoterm: string,
    lookbackMonths: number = PRICE_BAND_CONFIG.LOOKBACK_MONTHS
  ): Promise<PriceBandData | null> {
    const lookbackDate = new Date();
    lookbackDate.setMonth(lookbackDate.getMonth() - lookbackMonths);

    // Fetch historical declaration items
    const items = await prisma.declarationItem.findMany({
      where: {
        declaredHs: {
          startsWith: hs6,
        },
        countryOrigin: origin,
        incoterm: incoterm,
        declaration: {
          lodgementTs: {
            gte: lookbackDate,
          },
          status: {
            in: ["RELEASED", "FILED", "SELECTED"],
          },
        },
      },
      select: {
        invoiceValueUsd: true,
        qty: true,
      },
    });

    if (items.length < PRICE_BAND_CONFIG.MIN_SAMPLE_SIZE) {
      return null; // Insufficient data
    }

    // Calculate unit prices
    const unitPrices = items
      .filter((item) => item.qty > 0)
      .map((item) => item.invoiceValueUsd / item.qty)
      .filter((price) => price > 0)
      .sort((a, b) => a - b);

    if (unitPrices.length < PRICE_BAND_CONFIG.MIN_SAMPLE_SIZE) {
      return null;
    }

    // Calculate percentiles
    const p10 = calculatePercentile(unitPrices, PRICE_BAND_CONFIG.PERCENTILES.P10);
    const p50 = calculateMedian(unitPrices);
    const p90 = calculatePercentile(unitPrices, PRICE_BAND_CONFIG.PERCENTILES.P90);

    // Calculate quality score based on sample size and variance
    const qualityScore = this.calculateQualityScore(unitPrices.length, p10, p50, p90);

    return {
      p10,
      p50,
      p90,
      sampleCount: unitPrices.length,
      qualityScore,
    };
  }

  /**
   * Calculate quality score for a price band
   */
  private calculateQualityScore(sampleCount: number, p10: number, p50: number, p90: number): number {
    // Sample size score (0-0.5)
    const sampleScore = Math.min(sampleCount / 100, 1.0) * 0.5;

    // Variance score (0-0.5) - lower variance is better
    const iqr = p90 - p10;
    const coefficientOfVariation = p50 > 0 ? iqr / p50 : 1.0;
    const varianceScore = Math.max(0, 1.0 - coefficientOfVariation) * 0.5;

    return Math.min(1.0, sampleScore + varianceScore);
  }

  /**
   * Store or update price band in database
   */
  async storeBand(key: PriceBandKey, data: PriceBandData, validityDays: number = 90): Promise<void> {
    const validFrom = new Date();
    const validTo = new Date();
    validTo.setDate(validTo.getDate() + validityDays);

    await prisma.priceBand.upsert({
      where: {
        hs6_origin_incoterm_validFrom: {
          hs6: key.hs6,
          origin: key.origin,
          incoterm: key.incoterm,
          validFrom,
        },
      },
      create: {
        hs6: key.hs6,
        origin: key.origin,
        incoterm: key.incoterm,
        p10: data.p10,
        p50: data.p50,
        p90: data.p90,
        sampleCount: data.sampleCount,
        qualityScore: data.qualityScore,
        validFrom,
        validTo,
      },
      update: {
        p10: data.p10,
        p50: data.p50,
        p90: data.p90,
        sampleCount: data.sampleCount,
        qualityScore: data.qualityScore,
        validTo,
      },
    });
  }

  /**
   * Get current price band from database
   */
  async getBand(key: PriceBandKey): Promise<PriceBandData | null> {
    const now = new Date();

    const band = await prisma.priceBand.findFirst({
      where: {
        hs6: key.hs6,
        origin: key.origin,
        incoterm: key.incoterm,
        validFrom: { lte: now },
        validTo: { gte: now },
      },
      orderBy: {
        validFrom: "desc",
      },
    });

    if (!band) {
      return null;
    }

    return {
      p10: band.p10,
      p50: band.p50,
      p90: band.p90,
      sampleCount: band.sampleCount,
      qualityScore: band.qualityScore || 0,
    };
  }

  /**
   * Analyze a declared price against reference band
   */
  async analyzePrice(
    declaredPrice: number,
    hs6: string,
    origin: string,
    incoterm: string
  ): Promise<PriceAnalysisResult> {
    // Get or calculate band
    let band = await this.getBand({ hs6, origin, incoterm });

    if (!band) {
      // Try to calculate new band
      const calculatedBand = await this.calculateBands(hs6, origin, incoterm);
      if (calculatedBand && calculatedBand.qualityScore >= PRICE_BAND_CONFIG.QUALITY_THRESHOLD) {
        await this.storeBand({ hs6, origin, incoterm }, calculatedBand);
        band = calculatedBand;
      }
    }

    if (!band) {
      // No band available
      return {
        declaredPrice,
        band: null,
        gapPct: 0,
        isOutlier: false,
        outlierType: null,
        outlierSeverity: null,
        riskScore: 0,
      };
    }

    // Calculate gap and outlier status
    const gapPct = calculatePriceGap(declaredPrice, band.p50);
    const outlierAnalysis = isPriceOutlier(declaredPrice, band.p10, band.p90);

    // Calculate risk score
    let riskScore = 0;
    if (outlierAnalysis.isOutlier && outlierAnalysis.type === "UNDER") {
      if (outlierAnalysis.severity === "SEVERE") {
        riskScore = 0.95; // Very high risk
      } else {
        riskScore = 0.70; // High risk
      }
    } else if (outlierAnalysis.isOutlier && outlierAnalysis.type === "OVER") {
      riskScore = 0.30; // Moderate risk (overvaluation less critical)
    }

    return {
      declaredPrice,
      band,
      gapPct,
      isOutlier: outlierAnalysis.isOutlier,
      outlierType: outlierAnalysis.type,
      outlierSeverity: outlierAnalysis.severity,
      riskScore,
    };
  }

  /**
   * Batch calculate and store bands for high-risk HS codes
   */
  async refreshBandsForHighRiskCodes(hsCodes: string[]): Promise<number> {
    let refreshedCount = 0;

    for (const hsCode of hsCodes) {
      const hs6 = hsCode.substring(0, 6);

      // Get unique origin/incoterm combinations for this HS code
      const combinations = await prisma.declarationItem.findMany({
        where: {
          declaredHs: {
            startsWith: hs6,
          },
        },
        select: {
          countryOrigin: true,
          incoterm: true,
        },
        distinct: ["countryOrigin", "incoterm"],
      });

      for (const combo of combinations) {
        if (!combo.countryOrigin || !combo.incoterm) continue;

        const band = await this.calculateBands(hs6, combo.countryOrigin, combo.incoterm);
        if (band && band.qualityScore >= PRICE_BAND_CONFIG.QUALITY_THRESHOLD) {
          await this.storeBand(
            { hs6, origin: combo.countryOrigin, incoterm: combo.incoterm },
            band
          );
          refreshedCount++;
        }
      }
    }

    return refreshedCount;
  }

  /**
   * Get all active bands (for dashboard/analytics)
   */
  async getAllActiveBands(): Promise<PriceBandV1[]> {
    const now = new Date();

    const bands = await prisma.priceBand.findMany({
      where: {
        validFrom: { lte: now },
        validTo: { gte: now },
      },
      orderBy: [{ hs6: "asc" }, { origin: "asc" }],
    });

    return bands.map((band) => ({
      hs6: band.hs6,
      origin: band.origin,
      incoterm: band.incoterm,
      p10: band.p10,
      p50: band.p50,
      p90: band.p90,
      sample_count: band.sampleCount,
      valid_from: band.validFrom.toISOString(),
      valid_to: band.validTo.toISOString(),
      quality_score: band.qualityScore || undefined,
    }));
  }

  /**
   * Detect price band drift (for monitoring)
   */
  async detectBandDrift(
    hs6: string,
    origin: string,
    incoterm: string,
    driftThreshold: number = 0.20 // 20% change
  ): Promise<{ hasDrift: boolean; oldBand: PriceBandData | null; newBand: PriceBandData | null }> {
    const oldBand = await this.getBand({ hs6, origin, incoterm });
    const newBand = await this.calculateBands(hs6, origin, incoterm, 3); // Last 3 months

    if (!oldBand || !newBand) {
      return { hasDrift: false, oldBand, newBand };
    }

    const p50Change = Math.abs((newBand.p50 - oldBand.p50) / oldBand.p50);
    const hasDrift = p50Change > driftThreshold;

    return { hasDrift, oldBand, newBand };
  }
}

// Singleton instance
export const priceBandService = new PriceBandService();
