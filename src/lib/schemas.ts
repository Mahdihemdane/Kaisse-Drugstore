import { z } from "zod";

export const pinLoginSchema = z.object({
  pinCode: z.string().regex(/^\d{4}$/, "Code PIN à 4 chiffres requis."),
});

export const createDrugOrderSchema = z.object({
  clientOrderId: z.string().uuid(),
  establishmentId: z.string().min(1),
  userId: z.string().optional(),
  discountPct: z.number().min(0).max(100).default(0),
  includeFiscalStamp: z.boolean().default(false),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        productNameSnapshot: z.string().min(1),
        barcodeSnapshot: z.string().min(1),
        quantity: z.number().int().min(1).max(999),
        unitPriceMillimes: z.number().int().min(0),
        taxRateBps: z.number().int().min(0).max(10000),
      })
    )
    .min(1),
  payments: z
    .array(
      z.object({
        method: z.enum(["CASH", "CARD_TPE", "MIXED"]),
        amountMillimes: z.number().int().min(0),
        tenderedMillimes: z.number().int().min(0).default(0),
        changeMillimes: z.number().int().min(0).default(0),
      })
    )
    .min(1),
});

export type CreateDrugOrderInput = z.infer<typeof createDrugOrderSchema>;
