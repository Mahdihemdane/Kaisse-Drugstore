import { describe, expect, it } from "vitest";
import {
  calculateCashChange,
  calculateDrugstoreTotals,
  daysUntilExpiry,
  formatMoney,
} from "@/lib/drugstore-math";

describe("drugstore-math", () => {
  it("calcule TVA 7% + 19%, remise et timbre fiscal", () => {
    const res = calculateDrugstoreTotals(
      [
        { productId: "p1", quantity: 1, unitPriceMillimes: 12500, taxRateBps: 700 },
        { productId: "p2", quantity: 1, unitPriceMillimes: 44900, taxRateBps: 1900 },
      ],
      10,
      true,
      1000
    );
    expect(res.grossTtcMillimes).toBe(57400);
    expect(res.discountMillimes).toBe(5740);
    expect(res.fiscalStampMillimes).toBe(1000);
    expect(res.totalToPayMillimes).toBe(52660);
    expect(formatMoney(res.totalToPayMillimes)).toBe("52,660 DT");
  });

  it("détecte les jours restants avant péremption", () => {
    const ref = new Date("2026-12-01T00:00:00Z");
    expect(daysUntilExpiry("2026-12-11T00:00:00Z", ref)).toBe(10);
    expect(daysUntilExpiry(null, ref)).toBeNull();
  });

  it("calcule le rendu monnaie", () => {
    expect(calculateCashChange(15000, 20000).changeMillimes).toBe(5000);
  });
});
