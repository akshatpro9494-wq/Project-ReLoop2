import type { PickupRequest } from '../types/domain';

/**
 * Documented conservative material-specific CO2e savings factors (kg CO2e per kg recycled)
 * derived from published WRAP / DEFRA / EPA WARM virgin-displacement factors.
 * Categories without a documented factor return null rather than fabricating numbers.
 */
export const MATERIAL_CO2E_FACTORS_KG_PER_KG: Record<string, { factor: number; source: string }> = {
  paper: { factor: 0.9, source: 'WRAP / EPA WARM conservative paper recycling displacement' },
  cardboard: { factor: 1.1, source: 'EPA WARM corrugated cardboard recovery estimate' },
  plastic: { factor: 1.5, source: 'DEFRA mixed rigid plastics (PET/HDPE) displacement factor' },
  metal: { factor: 4.0, source: 'DEFRA mixed ferrous/non-ferrous scrap recovery average' },
  aluminum: { factor: 8.5, source: 'IAI / DEFRA secondary aluminum smelting savings' },
  glass: { factor: 0.3, source: 'FEVE / DEFRA closed-loop glass cullet factor' },
  ewaste: { factor: 1.8, source: 'UNEP / WEEE conservative material recovery estimate' },
};

export interface EnvironmentalMetricsSummary {
  totalCollectedKg: number;
  verifiedRecycledKg: number;
  itemsDonatedCount: number;
  itemsRepairedCount: number;
  itemsReusedCount: number;
  completedCollectionsCount: number;
  recordedScrapEarningsPaise: number;
  estimatedCo2eSavedKg: number | null;
  materialBreakdown: { material: string; collectedKg: number; recycledKg: number }[];
  monthlyActivity: { month: string; collectedKg: number; recycledKg: number; collections: number }[];
  methodologyNote: string;
}

function normalizeMaterialKey(material: string): string {
  const lower = material.toLowerCase();
  if (lower.includes('alum')) return 'aluminum';
  if (lower.includes('paper') || lower.includes('news')) return 'paper';
  if (lower.includes('cardboard') || lower.includes('carton')) return 'cardboard';
  if (lower.includes('plastic') || lower.includes('pet') || lower.includes('hdpe')) return 'plastic';
  if (lower.includes('metal') || lower.includes('iron') || lower.includes('steel') || lower.includes('copper') || lower.includes('brass')) return 'metal';
  if (lower.includes('glass')) return 'glass';
  if (lower.includes('e-waste') || lower.includes('elect') || lower.includes('laptop') || lower.includes('phone') || lower.includes('battery')) return 'ewaste';
  return 'other';
}

export function calculateEnvironmentalMetrics(records: PickupRequest[]): EnvironmentalMetricsSummary {
  let totalCollectedKg = 0;
  let verifiedRecycledKg = 0;
  let itemsDonatedCount = 0;
  let itemsRepairedCount = 0;
  let itemsReusedCount = 0;
  let completedCollectionsCount = 0;
  let recordedScrapEarningsPaise = 0;
  let co2eAccumulator = 0;
  let hasAnyCo2eFactor = false;

  const materialMap = new Map<string, { collectedKg: number; recycledKg: number }>();
  const monthMap = new Map<string, { collectedKg: number; recycledKg: number; collections: number }>();

  for (const rec of records) {
    if (rec.status === 'cancelled' || rec.status === 'rejected' || rec.status === 'draft') {
      continue;
    }

    const hasCollectedWeight = [
      'items_collected',
      'weight_recorded',
      'final_price_proposed',
      'final_price_accepted',
      'awaiting_external_payment',
      'material_handed_over',
      'processing_in_progress',
      'repaired',
      'donated',
      'reused',
      'recycled',
      'completed',
    ].includes(rec.status);

    const measuredWeight = typeof rec.actualWeightKg === 'number' && rec.actualWeightKg > 0 ? rec.actualWeightKg : 0;
    const isCompleted = rec.status === 'completed' || ['repaired', 'donated', 'reused', 'recycled'].includes(rec.status);

    if (hasCollectedWeight && measuredWeight > 0) {
      totalCollectedKg += measuredWeight;
    }

    const matLabel = rec.materialCategory || 'Other';
    const currentMat = materialMap.get(matLabel) ?? { collectedKg: 0, recycledKg: 0 };
    if (hasCollectedWeight && measuredWeight > 0) {
      currentMat.collectedKg += measuredWeight;
    }

    const monthKey = (rec.createdAt || '').slice(0, 7) || '2026-12';
    const currentMonth = monthMap.get(monthKey) ?? { collectedKg: 0, recycledKg: 0, collections: 0 };
    if (hasCollectedWeight && measuredWeight > 0) {
      currentMonth.collectedKg += measuredWeight;
    }

    if (isCompleted) {
      completedCollectionsCount += 1;
      currentMonth.collections += 1;

      if (rec.outcome === 'donated' || rec.status === 'donated') {
        itemsDonatedCount += 1;
      } else if (rec.outcome === 'repaired' || rec.status === 'repaired') {
        itemsRepairedCount += 1;
      } else if (rec.outcome === 'reused' || rec.status === 'reused') {
        itemsReusedCount += 1;
      } else if (rec.outcome === 'recycled' || rec.status === 'recycled') {
        if (measuredWeight > 0) {
          verifiedRecycledKg += measuredWeight;
          currentMat.recycledKg += measuredWeight;
          currentMonth.recycledKg += measuredWeight;

          const factorKey = normalizeMaterialKey(rec.materialCategory);
          const factorDef = MATERIAL_CO2E_FACTORS_KG_PER_KG[factorKey];
          if (factorDef) {
            hasAnyCo2eFactor = true;
            co2eAccumulator += measuredWeight * factorDef.factor;
          }
        }
      }

      if (
        rec.paymentDirection === 'partner_pays' &&
        typeof rec.finalPricePaise === 'number' &&
        rec.finalPricePaise > 0
      ) {
        recordedScrapEarningsPaise += rec.finalPricePaise;
      }
    }

    materialMap.set(matLabel, currentMat);
    monthMap.set(monthKey, currentMonth);
  }

  const round2 = (n: number) => Math.round(n * 100) / 100;

  return {
    totalCollectedKg: round2(totalCollectedKg),
    verifiedRecycledKg: round2(verifiedRecycledKg),
    itemsDonatedCount,
    itemsRepairedCount,
    itemsReusedCount,
    completedCollectionsCount,
    recordedScrapEarningsPaise,
    estimatedCo2eSavedKg: hasAnyCo2eFactor ? round2(co2eAccumulator) : null,
    materialBreakdown: Array.from(materialMap.entries()).map(([material, vals]) => ({
      material,
      collectedKg: round2(vals.collectedKg),
      recycledKg: round2(vals.recycledKg),
    })),
    monthlyActivity: Array.from(monthMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, vals]) => ({
        month,
        collectedKg: round2(vals.collectedKg),
        recycledKg: round2(vals.recycledKg),
        collections: vals.collections,
      })),
    methodologyNote:
      'Collected weight and verified recycled weight are tracked separately without double-counting. Estimated CO2e savings apply only to documented recycled weights with published DEFRA/WRAP/EPA WARM displacement factors.',
  };
}
