import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createDrugOrderSchema } from "@/lib/schemas";
import { calculateDrugstoreTotals } from "@/lib/drugstore-math";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = createDrugOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Données invalides." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const existing = await prisma.order.findUnique({
      where: { clientOrderId: input.clientOrderId },
    });
    if (existing) {
      return NextResponse.json({ order: existing, deduplicated: true });
    }

    const est = await prisma.establishment.findUnique({
      where: { id: input.establishmentId },
    });
    if (!est) {
      return NextResponse.json({ error: "Établissement introuvable." }, { status: 404 });
    }

    const totals = calculateDrugstoreTotals(
      input.items,
      input.discountPct,
      input.includeFiscalStamp,
      est.fiscalStampMillimes
    );

    const last = await prisma.order.findFirst({
      where: { establishmentId: input.establishmentId },
      orderBy: { orderNumber: "desc" },
      select: { orderNumber: true },
    });
    const orderNumber = (last?.orderNumber ?? 5000) + 1;

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          establishmentId: input.establishmentId,
          userId: input.userId ?? null,
          clientOrderId: input.clientOrderId,
          orderNumber,
          status: "PAID",
          subtotalHtMillimes: totals.subtotalHtMillimes,
          taxMillimes: totals.taxMillimes,
          discountMillimes: totals.discountMillimes,
          fiscalStampMillimes: totals.fiscalStampMillimes,
          totalMillimes: totals.totalToPayMillimes,
          items: {
            create: input.items.map((i) => ({
              productId: i.productId,
              productNameSnapshot: i.productNameSnapshot,
              barcodeSnapshot: i.barcodeSnapshot,
              quantity: i.quantity,
              unitPriceMillimes: i.unitPriceMillimes,
              taxRateBps: i.taxRateBps,
              lineTotalMillimes: i.unitPriceMillimes * i.quantity,
            })),
          },
          payments: {
            create: input.payments,
          },
        },
      });

      for (const item of input.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: { decrement: item.quantity } },
        });
      }

      return created;
    });

    return NextResponse.json({ order, deduplicated: false }, { status: 201 });
  } catch (err) {
    console.error("Erreur POST /api/orders drugstore:", err);
    return NextResponse.json({ error: "Erreur création vente." }, { status: 500 });
  }
}
