/**
 * Calculs monétaires en millimes (TND), TVA multi-taux (7% / 19%),
 * détection d'expiration de lots (drugstore) et rendu de monnaie.
 */

export interface DrugCartLine {
  productId: string;
  quantity: number;
  unitPriceMillimes: number;
  taxRateBps: number;
}

export interface DrugOrderTotals {
  grossTtcMillimes: number;
  discountMillimes: number;
  subtotalHtMillimes: number;
  taxMillimes: number;
  fiscalStampMillimes: number;
  totalToPayMillimes: number;
}

export function formatMoney(
  millimes: number,
  currency = "TND",
  decimals = 3
): string {
  const divisor = Math.pow(10, decimals);
  const amount = (millimes / divisor).toFixed(decimals).replace(".", ",");
  const symbol = currency === "TND" ? "DT" : currency;
  return `${amount} ${symbol}`;
}

export function calculateDrugstoreTotals(
  lines: DrugCartLine[],
  discountPct = 0,
  includeFiscalStamp = false,
  fiscalStampMillimes = 1000
): DrugOrderTotals {
  const grossTtcMillimes = lines.reduce(
    (sum, l) => sum + Math.max(0, l.quantity) * l.unitPriceMillimes,
    0
  );
  const clampedPct = Math.min(100, Math.max(0, discountPct));
  const discountMillimes = Math.round((grossTtcMillimes * clampedPct) / 100);
  const netTtc = Math.max(0, grossTtcMillimes - discountMillimes);
  const ratio = grossTtcMillimes > 0 ? netTtc / grossTtcMillimes : 1;

  let subtotalHtMillimes = 0;
  let taxMillimes = 0;
  for (const line of lines) {
    const lineNet = Math.round(
      Math.max(0, line.quantity) * line.unitPriceMillimes * ratio
    );
    const ht = Math.round((lineNet * 10000) / (10000 + line.taxRateBps));
    subtotalHtMillimes += ht;
    taxMillimes += lineNet - ht;
  }

  const stamp = includeFiscalStamp && netTtc > 0 ? fiscalStampMillimes : 0;
  return {
    grossTtcMillimes,
    discountMillimes,
    subtotalHtMillimes,
    taxMillimes,
    fiscalStampMillimes: stamp,
    totalToPayMillimes: netTtc + stamp,
  };
}

/**
 * Retourne le nombre de jours restants avant expiration (négatif si expiré).
 */
export function daysUntilExpiry(
  expiryDate: Date | string | null | undefined,
  referenceDate = new Date()
): number | null {
  if (!expiryDate) return null;
  const target = new Date(expiryDate);
  const diffMs = target.getTime() - referenceDate.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function calculateCashChange(
  dueMillimes: number,
  tenderedMillimes: number
): { isEnough: boolean; changeMillimes: number; missingMillimes: number } {
  const diff = tenderedMillimes - dueMillimes;
  return diff >= 0
    ? { isEnough: true, changeMillimes: diff, missingMillimes: 0 }
    : { isEnough: false, changeMillimes: 0, missingMillimes: Math.abs(diff) };
}
